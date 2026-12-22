import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import Line from '../Line';
import useTheme from '../../theme/useTheme';
import configService from '../../settings/ConfigService';
import { useSignalKPaths } from '../../hooks/useSignalK';
import useOwnTrack from '../fsd/useOwnTrack';
import { cachedImage } from '../../utils/offlineCache';
import { bathymetryTileTemplate } from '../../utils/OcearoCoreUtils';
import { useTranslation } from 'react-i18next';
import CurrentVolume from './CurrentVolume';
import { crowd, sampleGrid, soundingSpots } from './gridSample';
import useGroundMotion from '../fsd/useGroundMotion';
import useHudClearance from '../hud/useHudClearance';
import { getRenderProfile } from '../../utils/RenderProfile';
import { loadRegionalSeabed, regionalHeightAt } from './regionalBathymetry';

/**
 * 3D seabed for the bathymetry mode: the bottom as a deformed grid under the
 * (translucent) chart, the way a survey is drawn. Relief at true scale,
 * grid lines every 50 m (bold every 250 m) anchored to the ground, colour by
 * depth, an isobath every metre down to 20 m (bold at 2, 5, 10, 20, 30 and
 * 50 m), soundings closer together near the boat (depth now, tide included)
 * and a sounder line from the keel to the bottom. The boat sails over it. Water shallower
 * than our draft plus a margin is hatched orange; drying banks are green and
 * land sand, as on a paper chart.
 *
 * Heights: Terrarium elevation tiles (AWS open data, Mapzen encoding:
 * h = R·256 + G + B/256 − 32768 m), which carry GEBCO / ETOPO bathymetry at
 * sea up to zoom 10 (~150 m per pixel: a smoothed seabed, not a survey). Depths
 * are relative to mean sea level, not chart datum; the tide is added on top.
 *
 * Where the boat's server has SHOM models (ocearo-core downloads them when
 * online: 5 – 20 m surveys of the French coast), their tiles take over:
 * same encoding, referenced to chart datum, transparent where not covered.
 */

export const BATHY_ZOOM = 10;
export const TERRARIUM = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png';
// Terrarium carries bathymetry up to zoom 10 only (sea is 0 above): ~150 m
// per pixel at 45°N, smoothed by bilinear sampling
const ZOOM = BATHY_ZOOM;
// SHOM tiles from ocearo-core: ~13 m per pixel at 45°N, 3×3 tiles ≈ 10 km
export const SHOM_ZOOM = 13;
const TILES = 3;            // 3×3 tiles: ~80 km square around the boat
const GRID = 160;           // mesh resolution
const GRID_SHOM = 240;      // finer where the survey allows it (~25 m between vertices)
// True proportions against the boat (drawn at the same scale): 3 m of water
// under an 11 m mast must look like it. The scene zoom (−/+ under the battery)
// deepens or flattens everything together.
const EXAGGERATION_SURVEY = 1;
const EXAGGERATION_GLOBAL = 1;
const HALF = 3000;          // metres each side of the boat
// Highest tides at the French Atlantic ports reach ~6.5 m above chart datum:
// exposed ground lower than that dries at low water (estran)
const DRYING_LIMIT_CD = 6.5;
const SAFETY_MARGIN = 1.0;  // metres under the keel
const DEFAULT_DRAFT = 2.0;
// Ground above the water now (banks uncovered by the tide, land), capped: a
// relief, not cliffs over the chart
const EXAGGERATION_ABOVE = 1;
const ABOVE_CAP = 4;        // metres
// Water level steps: the mesh is rebuilt when the level moves by this much
const LEVEL_STEP = 0.1;
const SOUNDER_LEVEL_STEP = 0.5;
// Sounder and chart disagree beyond this: show both depths
const GAP_SHOWN = 0.3;
// The boat floats: where a chart puts ground under it (the global relief,
// ~150 m per pixel, makes land of a marina basin), the bottom is lowered to
// the sounder's depth around the boat, fading out over this radius
const FLOAT_RADIUS_GLOBAL = 350;
const FLOAT_RADIUS_SURVEY = 60;
// SHOM models arrive while the app runs (ocearo-core downloads them when
// online): ask again this often while none covers the boat
const SURVEY_RETRY_MS = 60000;

const PATHS = ['navigation.position', 'design.draft', 'environment.tide.heightNow', 'environment.tide.heightHigh',
    'environment.tide.heightLow', 'environment.depth.belowSurface', 'environment.depth.belowKeel',
    'environment.depth.belowTransducer', 'environment.depth.surfaceToTransducer'];

const tileXY = (lat, lon, z) => {
    const n = 2 ** z;
    const x = (lon + 180) / 360 * n;
    const r = lat * Math.PI / 180;
    const y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
    return { x, y };
};
const tileToLatLon = (x, y, z) => {
    const n = 2 ** z;
    const lon = x / n * 360 - 180;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    return { lat, lon };
};

/**
 * A boat floats: wraps a sampler ({h, drying} per lat/lon, h = elevation above
 * the water now) so the ground at the boat sits at least `depth` metres below
 * the surface, lowered smoothly over `radius` metres around it. Returns the
 * sampler unchanged when the chart already gives that much water.
 */
export const floatingSample = (sampler, lat, lon, depth, radius) => {
    const here = sampler(lat, lon);
    const needed = -depth;
    if (!here || here.h <= needed) return sampler;
    const lower = needed - here.h;
    const mPerDegLat = 111320;
    const mPerDegLon = 111320 * Math.cos(lat * Math.PI / 180);
    return (pLat, pLon) => {
        const s = sampler(pLat, pLon);
        if (!s) return s;
        const d = Math.hypot((pLat - lat) * mPerDegLat, (pLon - lon) * mPerDegLon) / radius;
        if (d >= 1) return s;
        const w = 1 - d * d * (3 - 2 * d); // smoothstep fade
        return { h: s.h + lower * w, drying: w > 0.5 ? false : s.drying };
    };
};

// Network or the offline cache
const loadImage = (url) => cachedImage(url);

const cache = new Map();

/**
 * Heights (m) on a TILES×256 square of pixels around a tile, with its
 * geographic bounds. Pixels no tile covers (missing tile, transparent pixel)
 * are NaN; null when nothing at all was loaded.
 */
const loadHeights = async (lat, lon, template = TERRARIUM, z = ZOOM) => {
    const c = tileXY(lat, lon, z);
    const x0 = Math.floor(c.x) - 1;
    const y0 = Math.floor(c.y) - 1;
    const key = `${template}|${z}/${x0},${y0}`;
    if (cache.has(key)) return cache.get(key);
    const size = TILES * 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const loaded = await Promise.all(Array.from({ length: TILES * TILES }, async (_, k) => {
        const tx = x0 + (k % TILES);
        const ty = y0 + Math.floor(k / TILES);
        const url = template.replace('{z}', z).replace('{x}', tx).replace('{y}', ty);
        try {
            const img = await loadImage(url);
            ctx.drawImage(img, (k % TILES) * 256, Math.floor(k / TILES) * 256);
            return true;
        } catch {
            return false; // not covered (SHOM) or unreachable: left transparent
        }
    }));
    if (!loaded.some(Boolean)) return null;
    const px = ctx.getImageData(0, 0, size, size).data;
    const heights = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
        heights[i] = px[i * 4 + 3] < 255 ? NaN : px[i * 4] * 256 + px[i * 4 + 1] + px[i * 4 + 2] / 256 - 32768;
    }
    const nw = tileToLatLon(x0, y0, z);
    const se = tileToLatLon(x0 + TILES, y0 + TILES, z);
    const result = { heights, size, nw, se, z };
    cache.set(key, result);
    return result;
};

/** Terrarium around the boat, and the SHOM survey from ocearo-core where there is one */
const loadSeabed = async (lat, lon, onFirst) => {
    const shomTemplate = bathymetryTileTemplate();
    const [global, shom] = await Promise.all([
        // Shown as soon as it is there: a survey takes longer to look for
        loadHeights(lat, lon).then((g) => { if (g && shomTemplate) onFirst?.({ global: g, shom: null }); return g; }),
        shomTemplate ? loadHeights(lat, lon, shomTemplate, SHOM_ZOOM).catch(() => null) : null,
    ]);
    if (!global && !shom) throw new Error('No bathymetry');
    return { global, shom };
};

// A new water level is used for the mesh once it has held this long (ms)
const LEVEL_SETTLE_MS = 20000;

/** Height (m) at a lat/lon, smoothed between the pixels; NaN where not covered */
const heightAt = (data, lat, lon) => {
    const { heights, size, nw, se, z } = data;
    const fx = (lon - nw.lon) / (se.lon - nw.lon) * (size - 1);
    // Mercator rows: interpolate in tile space for accuracy
    const tNw = tileXY(nw.lat, nw.lon, z);
    const tSe = tileXY(se.lat, se.lon, z);
    const ty = tileXY(lat, lon, z).y;
    const fy = (ty - tNw.y) / (tSe.y - tNw.y) * (size - 1);
    return sampleGrid(heights, size, size, fx, fy);
};

// Ground-anchored metres (east, north from a fixed reference) for the grid
// lines, so they stay put on the seabed while the mesh follows the boat
const vertexShader = `
    attribute float aDepth;
    attribute float aDrying;
    attribute vec2 aGround;
    varying float vDepth;
    varying float vDrying;
    varying vec2 vGround;
    varying vec3 vWorld;
    varying vec3 vSlope;
    void main() {
        vDepth = aDepth;
        vSlope = normal;
        vDrying = aDrying;
        vGround = aGround;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`;

const fragmentShader = `
    uniform float uDanger;
    uniform float uGrid;
    uniform vec3 uShallow;
    uniform vec3 uMid;
    uniform vec3 uDeep;
    uniform vec3 uLand;
    uniform vec3 uDrying;
    uniform vec3 uLine;
    uniform vec3 uDangerColor;
    uniform vec3 uFade;
    uniform float uFadeNear;
    uniform float uFadeFar;
    varying float vDepth;
    varying float vDrying;
    varying vec2 vGround;
    varying vec3 vWorld;
    varying vec3 vSlope;    // smooth normal of the mesh: x east, y north, z up
    uniform float uTime;
    uniform vec2 uAround;   // shallowest and deepest water around the boat (m)

    float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1147)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
    }
    // A line every 'step' metres of depth, gone where they would touch
    float isolines(float d, float step, float width) {
        float w = max(fwidth(d), 1e-5);
        float g = abs(fract(d / step - 0.5) - 0.5) * step;
        return (1.0 - smoothstep(w * (width - 0.8), w * (width + 0.4), g)) * (1.0 - smoothstep(0.08, 0.3, w / step));
    }
    float contour(float d, float level, float width) {
        float w = fwidth(d);
        return 1.0 - smoothstep(0.0, w * width, abs(d - level));
    }
    float gridLines(vec2 p, float spacing, float width) {
        vec2 g = abs(fract(p / spacing - 0.5) - 0.5) * spacing;
        vec2 f = fwidth(p);
        vec2 l = 1.0 - smoothstep(vec2(0.0), f * width, g);
        // Lines closer than a few pixels merge into a bright band at the
        // horizon: each direction fades out as its lines get that close
        l *= 1.0 - smoothstep(vec2(0.04), vec2(0.16), f / spacing);
        return max(l.x, l.y);
    }

    void main() {
        vec3 c;
        if (vDepth <= 0.0) {
            c = vDrying > 0.5 ? uDrying : uLand;
        } else {
            // Darker with depth, as light fades under water, in steps at the
            // isobaths of a chart: the shape of the bottom reads at a glance
            float s = vDepth < 2.0 ? vDepth / 2.0 : vDepth < 5.0 ? 1.0 + (vDepth - 2.0) / 3.0 : vDepth < 10.0 ? 2.0 + (vDepth - 5.0) / 5.0
                : vDepth < 20.0 ? 3.0 + (vDepth - 10.0) / 10.0 : vDepth < 50.0 ? 4.0 + (vDepth - 20.0) / 30.0 : 5.0 + min((vDepth - 50.0) / 150.0, 1.0);
            float ramp = (mix(floor(s) + 0.5, s, 0.45)) / 6.0;
            // A third of the colour from the water around: a bottom between
            // twelve and seventeen metres shows its shape too. The figures, the
            // main isobaths and the orange hatching stay absolute
            float around = clamp((vDepth - uAround.x) / max(uAround.y - uAround.x, 2.0), 0.0, 1.0);
            ramp = clamp(ramp + (around - 0.5) * 0.3, 0.0, 1.0);
            c = ramp < 0.36 ? mix(uShallow, uMid, ramp / 0.36) : mix(uMid, uDeep, (ramp - 0.36) / 0.64);
        }
        // Relief: hill shading from the north-west, as on a shaded survey. The
        // slopes are true in the mesh, and steeper in the light only: a bank of
        // two metres over a hundred would not show otherwise
        vec3 n = normalize(vec3(vSlope.xy * 22.0, vSlope.z));
        float light = clamp(dot(n, normalize(vec3(-0.6, 0.5, 0.75))), 0.0, 1.0);
        c *= 0.42 + 0.78 * light;
        c = mix(c, uShallow, 0.16 * smoothstep(0.82, 1.0, light) * step(0.0, vDepth));
        float dist = length(vWorld.xz);
    #ifdef BED_TEXTURE
        // Sand under the boat: a texture that shows the ground going by, not a
        // measured relief. Gone before it could be taken for one
        float near = 1.0 - smoothstep(70.0, 320.0, dist);
        if (near > 0.0) {
            float patches = noise(vGround / 23.0) * 0.6 + noise(vGround / 7.0) * 0.4;
            float ripple = sin((vGround.x * 0.8 + vGround.y * 0.6) * 2.6 + noise(vGround / 5.0) * 7.0);
            float fine = 1.0 - smoothstep(0.35, 1.1, fwidth(vGround.x) + fwidth(vGround.y));
            c *= 1.0 + near * ((patches - 0.5) * 0.24 + ripple * 0.045 * fine * smoothstep(0.35, 0.7, patches));
            // Daylight focused by the waves, down to some fifteen metres
            if (vDepth > 0.0) {
                vec2 q = vGround / 5.5;
                q += 0.6 * vec2(sin(q.y * 1.3 + uTime * 0.5), cos(q.x * 1.1 - uTime * 0.4));
                float net = abs(sin(q.x + sin(q.y * 1.7 + uTime * 0.6))) * abs(sin(q.y * 0.9 + sin(q.x * 1.4 - uTime * 0.5)));
                c += uShallow * pow(1.0 - net, 7.0) * 0.2 * near * fine * exp(-vDepth / 9.0);
            }
        }
    #endif
        // Too shallow for us: orange hatching (not a fill, which reads as land)
        if (vDepth > 0.0 && vDepth < uDanger) {
            float hatch = step(0.55, fract((vGround.x + vGround.y) / 14.0));
            c = mix(c, uDangerColor, 0.25 + 0.45 * hatch);
        }
        // The survey grid, fading out with distance before it shimmers; under
        // the isobaths, which tell the shape
        float gridFade = 1.0 - smoothstep(900.0, 1700.0, dist);
        float minor = gridLines(vGround, 50.0, 1.3) * 0.14 * uGrid;
        float major = gridLines(vGround, 250.0, 1.6) * 0.42 * uGrid;
        c = mix(c, uLine, max(minor, major) * gridFade * (vDepth > 0.0 ? 1.0 : 0.4));
        // An isobath every metre where it matters, every five beyond
        if (vDepth > 0.0) {
            float thin = vDepth < 20.5 ? isolines(vDepth, 1.0, 1.0) : isolines(vDepth, 5.0, 1.0);
            c = mix(c, uLine, thin * 0.5 * (1.0 - smoothstep(700.0, 1500.0, dist)));
        }
        // The main isobaths, the drying line bold
        float lines = max(max(contour(vDepth, 2.0, 1.5), contour(vDepth, 5.0, 1.5)), max(contour(vDepth, 10.0, 1.5), contour(vDepth, 20.0, 1.5)));
        lines = max(lines, max(contour(vDepth, 30.0, 1.2), contour(vDepth, 50.0, 1.2)) * 0.7);
        lines = max(lines, contour(vDepth, 0.0, 2.5));
        lines = max(lines, contour(vDepth, uDanger, 2.0) * 0.9);
        c = mix(c, uLine, clamp(lines, 0.0, 1.0) * 0.8);
        c = mix(c, uFade, smoothstep(uFadeNear, uFadeFar, dist));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
    }
`;

// Palette by theme: paper chart by day, FSD navy and cyan at night
const PALETTES = {
    light: { grid: 0.6, water: '#8fd3ff', waterOpacity: 0.18, shallow: '#b5e0f2', mid: '#5fa8d8', deep: '#1c4f86', land: '#e2d6b8', drying: '#c7d3a6', line: '#0f3557', danger: '#e8873a', fade: '#e8eef3', text: '#0f2f4f', halo: '#ffffff' },
    dark: { grid: 0.32, water: '#7cc8f2', waterOpacity: 0.12, shallow: '#58a9c4', mid: '#1f6491', deep: '#0a2138', land: '#4a4434', drying: '#34472e', line: '#8fdcff', danger: '#f0a060', fade: '#16191e', text: '#e6f4ff', halo: '#101216' },
    night: { grid: 0.32, water: '#c0503c', waterOpacity: 0.1, shallow: '#9a3a2a', mid: '#5e2016', deep: '#24100c', land: '#3a1a10', drying: '#3a2410', line: '#ff8a72', danger: '#ffad80', fade: '#120807', text: '#ffb3a3', halo: '#0f0706' },
};

/** Metres east / north between two positions (local tangent plane) */
const enu = (lat0, lon0, lat, lon) => ({
    east: (lon - lon0) * 111320 * Math.cos(lat0 * Math.PI / 180),
    north: (lat - lat0) * 111320,
});

/**
 * Soundings as one textured sprite batch: every label is drawn once into a
 * canvas atlas and the quads face the camera in the vertex shader. One draw
 * call however many soundings (Troika text per label would be dozens).
 */
const SOUNDING_CELL = [96, 40];
const soundingVertex = `
    attribute vec3 aCenter;
    attribute vec2 aCell;
    attribute vec2 aRank;    // spacing of its lattice (scene units), 1 where it is too shallow
    uniform vec2 uAtlas;
    uniform float uSize;
    uniform float uClear;   // clip space x of the values' right edge
    varying vec2 vUv;
    varying float vFade;
    void main() {
        vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
        float d = -mv.z;
        // Constant size on screen (like the HUD text), none right under the camera
        float size = d * uSize;
        mv.xy += position.xy * vec2(size * 2.4, size);
        vUv = (aCell + vec2(position.x + 0.5, 0.5 - position.y)) / uAtlas;
        // Seen at a low angle the far ones pile up into a line of digits at the
        // horizon: they fade with the angle they are seen at
        float grazing = (cameraPosition.y - (modelMatrix * vec4(aCenter, 1.0)).y) / d;
        vFade = (1.0 - smoothstep(1100.0, 1700.0, length(aCenter.xz))) * smoothstep(25.0, 60.0, d) * smoothstep(0.05, 0.11, grazing);
        // Far fewer than the screen could hold: a hint of the depth, the
        // isobaths say the rest
        vFade *= smoothstep(0.15, 0.22, aRank.x / d * mix(0.5, 1.0, clamp(grazing * 1.4, 0.0, 1.0)));
        vFade *= mix(0.6, 1.0, aRank.y);
        gl_Position = projectionMatrix * mv;
        // None under the column of values, at the left of the view
        vec4 at = projectionMatrix * modelViewMatrix * vec4(aCenter, 1.0);
        vec2 seen = at.xy / at.w;
        vFade *= smoothstep(uClear, uClear + 0.05, seen.x);
        // nor under the cards of the two bottom corners
        vFade *= max(smoothstep(-0.6, -0.5, seen.y), 1.0 - smoothstep(0.52, 0.6, abs(seen.x)));
    }
`;
// px of the HUD's values, at the left of the pane
const VALUES_WIDTH = 135;
const soundingFragment = `
    uniform sampler2D uMap;
    varying vec2 vUv;
    varying float vFade;
    void main() {
        vec4 t = texture2D(uMap, vUv);
        if (t.a * vFade < 0.05) discard;
        gl_FragColor = vec4(t.rgb, t.a * vFade);
        #include <colorspace_fragment>
    }
`;

const Soundings = ({ items, palette }) => {
    const { geometry, material } = useMemo(() => {
        if (!items.length) return {};
        const [cw, ch] = SOUNDING_CELL;
        const cols = 16;
        const rows = Math.ceil(items.length / cols);
        const canvas = document.createElement('canvas');
        canvas.width = cw * cols;
        canvas.height = ch * rows;
        const ctx = canvas.getContext('2d');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const quad = new THREE.PlaneGeometry(1, 1);
        const geo = new THREE.InstancedBufferGeometry();
        geo.index = quad.index;
        geo.setAttribute('position', quad.attributes.position);
        const centers = new Float32Array(items.length * 3);
        const cells = new Float32Array(items.length * 2);
        const ranks = new Float32Array(items.length * 2);
        items.forEach((it, k) => {
            const cx = (k % cols) * cw;
            const cy = Math.floor(k / cols) * ch;
            ctx.font = `${it.danger ? 700 : 600} 28px Inter, Roboto, Arial, sans-serif`;
            ctx.lineWidth = it.danger ? 7 : 4;
            ctx.strokeStyle = palette.halo;
            ctx.strokeText(it.text, cx + cw / 2, cy + ch / 2 + 1);
            ctx.fillStyle = it.danger ? palette.danger : palette.text;
            ctx.fillText(it.text, cx + cw / 2, cy + ch / 2 + 1);
            centers.set(it.position, k * 3);
            cells.set([k % cols, Math.floor(k / cols)], k * 2);
            ranks.set([it.spacing, it.danger ? 1 : 0], k * 2);
        });
        geo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(centers, 3));
        geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
        geo.setAttribute('aRank', new THREE.InstancedBufferAttribute(ranks, 2));
        geo.instanceCount = items.length;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.flipY = false;
        texture.anisotropy = 4;
        const mat = new THREE.ShaderMaterial({
            uniforms: { uMap: { value: texture }, uAtlas: { value: new THREE.Vector2(cols, rows) }, uSize: { value: 0.025 }, uClear: { value: -2 } },
            vertexShader: soundingVertex,
            fragmentShader: soundingFragment,
            transparent: true,
            depthWrite: false,
        });
        quad.dispose();
        return { geometry: geo, material: mat };
    }, [items, palette]);
    useEffect(() => () => { geometry?.dispose(); material?.uniforms.uMap.value.dispose(); material?.dispose(); }, [geometry, material]);
    useFrame(({ size }) => { if (material) material.uniforms.uClear.value = -1 + 2 * VALUES_WIDTH / size.width; }); // eslint-disable-line react-hooks/immutability
    if (!geometry) return null;
    return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
};

/** Beside the ring on the bottom, hidden while it would sit on the HUD */
const SounderLabel = ({ children }) => {
    const ref = useRef(null);
    useHudClearance(ref);
    return (
        <div ref={ref} data-rank="15" className="ml-4 -translate-y-1/2 whitespace-nowrap px-1.5 py-px rounded-md text-caption font-semibold tabular-nums text-hud-main hud-gauge">
            {children}
        </div>
    );
};

const formatDepth = (d) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));

/**
 * Where the water surface is, in the reference of each dataset: chart datum
 * for the SHOM survey, mean sea level for the global relief.
 *
 * The tide (tables or Signal K) comes first. Without it, the sounder gives the
 * level at the boat: water depth measured + elevation of the bottom on the
 * chart. With both, the sounder only checks the chart: their gap is shown.
 *
 * @returns {{ cd: number, msl: number, source: 'tide'|'sounder'|'datum' }}
 */
export const waterLevel = ({ tideNow, tideHigh, tideLow, measured, surveyHere, globalHere }) => {
    const round = (x, step = LEVEL_STEP) => Math.round(x / step) * step;
    if (Number.isFinite(tideNow)) {
        // Mean sea level ≈ mid-tide of today's high and low
        const msl = Number.isFinite(tideHigh) && Number.isFinite(tideLow) ? tideNow - (tideHigh + tideLow) / 2 : 0;
        return { cd: round(tideNow), msl: round(msl), source: 'tide' };
    }
    if (Number.isFinite(measured) && (Number.isFinite(surveyHere) || Number.isFinite(globalHere))) {
        const cd = Number.isFinite(surveyHere) ? measured + surveyHere : 0;
        const msl = Number.isFinite(globalHere) ? measured + globalHere : 0;
        // Coarse steps: the estimate moves with every swell and survey cell
        return { cd: round(cd, SOUNDER_LEVEL_STEP), msl: round(msl, SOUNDER_LEVEL_STEP), source: 'sounder' };
    }
    // Nothing known: chart datum, the cautious case (least water)
    return { cd: 0, msl: 0, source: 'datum' };
};

// The seabed's sea level sits at the hull's waterline in the map modes
// `current`: the water column coloured by the current (the current layer)
const Seabed3D = ({ y = -0.1, current = false }) => {
    const v = useSignalKPaths(PATHS);
    const { t } = useTranslation();
    const { id: themeId } = useTheme();
    const position = v['navigation.position'];
    const { heading, offset } = useOwnTrack();
    const { step } = useGroundMotion();
    const [data, setData] = useState(null);
    const scale = configService.get('aisLengthScalingFactor') || 0.7;
    const draft = Number.isFinite(v['design.draft']?.maximum) ? v['design.draft'].maximum
        : Number(configService.get('boatDraft')) || DEFAULT_DRAFT;
    // Water depth under the boat from the sounder (surface, keel + draft, or
    // transducer + its depth when the offset is known)
    const belowSurface = v['environment.depth.belowSurface'];
    const belowKeel = v['environment.depth.belowKeel'];
    const belowTransducer = v['environment.depth.belowTransducer'];
    const surfaceToTransducer = v['environment.depth.surfaceToTransducer'];
    const measured = Number.isFinite(belowSurface) ? belowSurface
        : Number.isFinite(belowKeel) ? belowKeel + draft
            : Number.isFinite(belowTransducer) ? belowTransducer + (Number.isFinite(surfaceToTransducer) ? surfaceToTransducer : 0)
                : null;
    const palette = PALETTES[themeId] || PALETTES.light;

    const lat = position?.latitude;
    const lon = position?.longitude;
    // Reload when the boat leaves the middle tile
    const tileKey = Number.isFinite(lat) ? (() => { const t = tileXY(lat, lon, ZOOM); return `${Math.floor(t.x)},${Math.floor(t.y)}`; })() : null;

    useEffect(() => {
        if (!tileKey) return undefined;
        let cancelled = false;
        let retry = null;
        const load = () => loadSeabed(lat, lon, (d) => { if (!cancelled) setData((prev) => prev ?? d); }).then((d) => {
            if (cancelled) return;
            setData(d);
            if (!d.shom && bathymetryTileTemplate()) retry = setTimeout(load, SURVEY_RETRY_MS);
        }).catch(() => {
            if (!cancelled) retry = setTimeout(load, SURVEY_RETRY_MS);
        });
        load();
        return () => { cancelled = true; clearTimeout(retry); };
    }, [tileKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // A finer grid for the area (EMODnet in Europe, NOAA elsewhere), between
    // the SHOM survey and the global relief; reloaded every ~4 km
    const [regional, setRegional] = useState(null);
    const regionKey = Number.isFinite(lat) ? `${Math.round(lat / 0.04)},${Math.round(lon / 0.04)}` : null;
    useEffect(() => {
        if (!regionKey) return undefined;
        let cancelled = false;
        let retry = null;
        const load = () => loadRegionalSeabed(lat, lon).then((r) => {
            if (cancelled) return;
            if (r) setRegional(r);
            else retry = setTimeout(load, SURVEY_RETRY_MS);
        });
        load();
        return () => { cancelled = true; clearTimeout(retry); };
    }, [regionKey]); // eslint-disable-line react-hooks/exhaustive-deps
    /** Regional height (m) above its own datum, NaN where it has none */
    const regionalAt = (pLat, pLon) => (regional ? regionalHeightAt(regional, pLat, pLon) : NaN);
    // A grid finer than ~60 m deserves the survey's mesh and floating radius
    const fineRegional = regional && regional.resolution < 60;

    // Chart elevation of the bottom under the boat, per dataset (survey: chart
    // datum, global: mean sea level), refreshed every ~20 m
    const latKey = Number.isFinite(lat) ? Math.round(lat * 5000) : null;
    const lonKey = Number.isFinite(lon) ? Math.round(lon * 5000) : null;
    const bottomHere = useMemo(() => {
        if ((!data && !regional) || latKey === null) return {};
        const survey = data?.shom ? heightAt(data?.shom, lat, lon) : NaN;
        const reg = regionalAt(lat, lon);
        return {
            // The regional grid stands in for the dataset of its own datum
            survey: Number.isFinite(survey) ? survey : regional?.datum === 'cd' ? reg : NaN,
            global: regional?.datum === 'msl' && Number.isFinite(reg) ? reg : data?.global ? heightAt(data?.global, lat, lon) : NaN,
        };
    }, [data, regional, latKey, lonKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // The sounder only sets the level when there is no tide
    const level = waterLevel({
        tideNow: v['environment.tide.heightNow'], tideHigh: v['environment.tide.heightHigh'], tideLow: v['environment.tide.heightLow'],
        measured, surveyHere: bottomHere.survey, globalHere: bottomHere.global,
    });
    // The sounder's level (rounded to 0.5 m) flips between two steps with every
    // wave near a boundary: each flip rebuilt the seabed (some 100 000 height
    // look-ups). A new level is used for the mesh once it has held 20 s; the
    // first one at once.
    const [shownLevel, setShownLevel] = useState({ cd: NaN, msl: NaN });
    useEffect(() => {
        const same = (a, b) => (Number.isFinite(a) ? Math.abs(a - b) < 1e-6 : !Number.isFinite(b));
        if (same(shownLevel.cd, level.cd) && same(shownLevel.msl, level.msl)) return undefined;
        const next = { cd: level.cd, msl: level.msl };
        const first = !Number.isFinite(shownLevel.cd) && !Number.isFinite(shownLevel.msl);
        const timer = setTimeout(() => setShownLevel(next), first ? 0 : LEVEL_SETTLE_MS);
        return () => clearTimeout(timer);
    }, [level.cd, level.msl, shownLevel]);
    const levelCd = Number.isFinite(shownLevel.cd) || !Number.isFinite(level.cd) ? shownLevel.cd : level.cd;
    const levelMsl = Number.isFinite(shownLevel.msl) || !Number.isFinite(level.msl) ? shownLevel.msl : level.msl;

    /** Elevation (m) now, i.e. above the water surface (tide included), and whether it dries */
    const chartSample = useMemo(() => {
        if (!data && !regional) return null;
        return (pLat, pLon) => {
            const survey = data?.shom ? heightAt(data?.shom, pLat, pLon) : NaN;
            if (Number.isFinite(survey)) return { h: survey - levelCd, drying: survey < DRYING_LIMIT_CD };
            const reg = regionalAt(pLat, pLon);
            if (Number.isFinite(reg)) {
                return regional.datum === 'cd' ? { h: reg - levelCd, drying: reg < DRYING_LIMIT_CD }
                    : { h: reg - levelMsl, drying: reg < DRYING_LIMIT_CD - 3.5 };
            }
            const global = data?.global ? heightAt(data?.global, pLat, pLon) : NaN;
            if (Number.isFinite(global)) return { h: global - levelMsl, drying: global < DRYING_LIMIT_CD - 3.5 };
            return null;
        };
    }, [data, regional, levelCd, levelMsl]); // eslint-disable-line react-hooks/exhaustive-deps

    // Same, with the ground under the boat lowered to the water it floats in
    const neededKey = Math.round((Number.isFinite(measured) ? measured : draft + SAFETY_MARGIN) * 2) / 2;
    const sample = useMemo(() => {
        if (!chartSample || !Number.isFinite(lat)) return chartSample;
        const surveyHere = (data?.shom && Number.isFinite(heightAt(data?.shom, lat, lon))) || (fineRegional && Number.isFinite(regionalAt(lat, lon)));
        return floatingSample(chartSample, lat, lon, neededKey, surveyHere ? FLOAT_RADIUS_SURVEY : FLOAT_RADIUS_GLOBAL);
    }, [chartSample, neededKey, latKey, lonKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // Mesh around the boat: ±HALF metres, north-up local (x east, y north)
    const built = useMemo(() => {
        if (!sample || !Number.isFinite(lat)) return null;
        const grid = data?.shom || fineRegional ? GRID_SHOM : GRID;
        const exaggeration = data?.shom ? EXAGGERATION_SURVEY : EXAGGERATION_GLOBAL;
        const g = new THREE.PlaneGeometry(HALF * 2 * scale, HALF * 2 * scale, grid, grid);
        const p = g.attributes.position;
        const depth = new Float32Array(p.count);
        const drying = new Float32Array(p.count);
        const ground = new Float32Array(p.count * 2);
        const mPerDegLat = 111320;
        const mPerDegLon = 111320 * Math.cos(lat * Math.PI / 180);
        // Grid reference: a fixed point (whole tenth of a degree) near the boat
        const ref = enu(Math.round(lat * 10) / 10, Math.round(lon * 10) / 10, lat, lon);
        for (let i = 0; i < p.count; i++) {
            const east = crowd(p.getX(i) / (HALF * scale)) * HALF;
            const north = crowd(p.getY(i) / (HALF * scale)) * HALF;
            p.setXY(i, east * scale, north * scale);
            const s = sample(lat + north / mPerDegLat, lon + east / mPerDegLon);
            const h = s ? s.h : 0;
            depth[i] = -h;
            drying[i] = s?.drying ? 1 : 0;
            ground[i * 2] = ref.east + east;
            ground[i * 2 + 1] = ref.north + north;
            // Below the water the seabed sinks (exaggerated); banks the tide
            // has uncovered and the land rise through the water sheet, gently
            p.setZ(i, h < 0 ? h * exaggeration * scale : (0.15 + Math.min(h, ABOVE_CAP) * EXAGGERATION_ABOVE) * scale);
        }
        // Shallow and deep ends of the water within ~1.5 km, without the extremes
        const near = [];
        for (let i = 0; i < p.count; i += 7) if (depth[i] > 0 && Math.hypot(p.getX(i), p.getY(i)) < 1500 * scale) near.push(depth[i]);
        near.sort((a, b) => a - b);
        const around = near.length ? [near[Math.floor(near.length * 0.04)], near[Math.floor(near.length * 0.96)]] : [0, 50];
        g.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
        g.setAttribute('aDrying', new THREE.BufferAttribute(drying, 1));
        g.setAttribute('aGround', new THREE.BufferAttribute(ground, 2));
        g.computeVertexNormals();

        // Soundings on a ground-anchored lattice, in the mesh's frame
        // (x east, y north, z up before the group's rotation)
        const items = [];
        soundingSpots(ref.east, ref.north).forEach(({ east, north, step }) => {
            const s = sample(lat + north / mPerDegLat, lon + east / mPerDegLon);
            if (!s || s.h >= -0.1) return;
            const d = -s.h;
            items.push({
                text: formatDepth(d),
                danger: d < draft + SAFETY_MARGIN,
                spacing: step * scale,
                // Group frame (y up, north towards -z), just above the bottom
                position: [east * scale, s.h * exaggeration * scale + 2, -north * scale],
            });
        });
        return { geometry: g, items, exaggeration, around, at: { east: offset.x, north: offset.y } };
        // Rebuilt when the tile data changes or the boat has moved ~200 m
    }, [sample, scale, draft, lat && Math.round(lat * 500), lon && Math.round(lon * 500)]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => built?.geometry.dispose(), [built]);

    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uDanger: { value: DEFAULT_DRAFT + SAFETY_MARGIN },
            uGrid: { value: 1 },
            uShallow: { value: new THREE.Color() },
            uMid: { value: new THREE.Color() },
            uDeep: { value: new THREE.Color() },
            uLand: { value: new THREE.Color() },
            uDrying: { value: new THREE.Color() },
            uLine: { value: new THREE.Color() },
            uDangerColor: { value: new THREE.Color() },
            uFade: { value: new THREE.Color() },
            uFadeNear: { value: 1500 },
            uFadeFar: { value: 2100 },
            uTime: { value: 0 },
            uAround: { value: new THREE.Vector2(0, 50) },
        },
        // One fill of the screen with noise is too much for a Pi
        defines: getRenderProfile().id === 'pi' ? {} : { BED_TEXTURE: 1 },
        vertexShader,
        fragmentShader,
    }), []);
    useEffect(() => {
        const u = material.uniforms;
        u.uDanger.value = draft + SAFETY_MARGIN; // eslint-disable-line react-hooks/immutability
        u.uGrid.value = palette.grid;
        u.uShallow.value.set(palette.shallow);
        u.uMid.value.set(palette.mid);
        u.uDeep.value.set(palette.deep);
        u.uLand.value.set(palette.land);
        u.uDrying.value.set(palette.drying);
        u.uLine.value.set(palette.line);
        u.uDangerColor.value.set(palette.danger);
        u.uFade.value.set(palette.fade);
    }, [material, draft, palette]);
    useEffect(() => () => material.dispose(), [material]);

    // The water surface: a barely tinted sheet at the hull's waterline,
    // fading out with the seabed
    const waterMaterial = useMemo(() => new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0.16 } },
        vertexShader: `
            varying float vDist;
            void main() {
                vDist = length(position.xy);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying float vDist;
            void main() {
                gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(1500.0, 2100.0, vDist)));
                #include <colorspace_fragment>
            }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
    }), []);
    useEffect(() => {
        const u = waterMaterial.uniforms;
        u.uColor.value.set(palette.water);
        u.uOpacity.value = palette.waterOpacity; // eslint-disable-line react-hooks/immutability
    }, [waterMaterial, palette]);
    useEffect(() => () => waterMaterial.dispose(), [waterMaterial]);

    // The seabed stays where it is and the boat sails over it, from where it
    // was when the mesh was drawn
    const drift = useRef({ x: 0, z: 0 });
    const ground = useRef(null);
    useFrame(({ clock }, delta) => {
        const p = step(delta);
        if (!built) return;
        drift.current.x = (built.at.east - p.east) * scale;
        drift.current.z = (p.north - built.at.north) * scale;
        material.uniforms.uAround.value.set(...built.around); // eslint-disable-line react-hooks/immutability
        ground.current?.position.set(drift.current.x, 0, drift.current.z);
        material.uniforms.uTime.value = clock.elapsedTime % 3600; // eslint-disable-line react-hooks/immutability
    });

    if (!Number.isFinite(lat)) return null;
    // Until the soundings arrive (or without any): the water, not a void
    if (!built) {
        return (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} renderOrder={-2}>
                <circleGeometry args={[HALF * scale * 0.95, 64]} />
                <meshBasicMaterial color={palette.mid} transparent opacity={0.55} depthWrite={false} />
            </mesh>
        );
    }
    // The sounder line goes to the measured bottom; when the chart (at this
    // water level) disagrees, the label gives both depths. No ring at the
    // chart's bottom: cut by the relief, it looked like a loading spinner
    const here = sample?.(lat, lon);
    const chartDepth = here ? -here.h : null;
    const bottom = here && here.h < 0 ? here.h * built.exaggeration * scale : null;
    const gap = Number.isFinite(measured) && Number.isFinite(chartDepth) && level.source === 'tide' ? measured - chartDepth : null;
    const measuredBottom = Number.isFinite(measured) ? -measured * built.exaggeration * scale : null;
    const sounderBottom = measuredBottom ?? bottom;
    const showGap = gap !== null && Math.abs(gap) >= GAP_SHOWN;
    const depthLabel = Number.isFinite(measured) ? measured : chartDepth;
    const keel = -draft * scale;
    return (
        <group rotation={[0, heading, 0]} position={[0, y, 0]}>
            <group ref={ground}>
                <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={built.geometry} material={material} renderOrder={-2} />
                <Soundings items={built.items} palette={palette} />
            </group>
            {current && <CurrentVolume geometry={built.geometry} drift={drift} />}
            {/* Sea level now (tide, or the sounder without tide) */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={waterMaterial} renderOrder={1}>
                <circleGeometry args={[HALF * scale, 96]} />
            </mesh>
            {/* Sounder: from the keel straight down to the bottom it measures */}
            {sounderBottom !== null && sounderBottom < keel && (
                <group>
                    <Line points={[[0, keel, 0], [0, sounderBottom, 0]]} color={palette.line} lineWidth={2} dashed dashSize={1.2} gapSize={0.8} />
                    <mesh position={[0, sounderBottom, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <ringGeometry args={[1.2, 1.8, 32]} />
                        <meshBasicMaterial color={palette.line} transparent opacity={0.8} side={THREE.DoubleSide} />
                    </mesh>
                    {Number.isFinite(depthLabel) && (
                        <Html position={[0, sounderBottom, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
                            <SounderLabel>
                                {formatDepth(depthLabel)} m
                                {showGap && (
                                    <span className="ml-1.5 font-normal text-hud-muted">
                                        {t('bathymetry.chartDepth', { depth: formatDepth(chartDepth) })}
                                        {' '}({gap > 0 ? '+' : '−'}{Math.abs(gap).toFixed(1)})
                                    </span>
                                )}
                                {level.source === 'sounder' && (
                                    <span className="ml-1.5 font-normal text-hud-muted">{t('bathymetry.levelFromSounder')}</span>
                                )}
                            </SounderLabel>
                        </Html>
                    )}
                </group>
            )}
        </group>
    );
};

export default Seabed3D;
