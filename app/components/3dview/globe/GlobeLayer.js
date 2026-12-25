'use client';
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import useTheme from '../../theme/useTheme';
import configService from '../../settings/ConfigService';
import { useSignalKPaths } from '../../hooks/useSignalK';
import { getRenderProfile } from '../../utils/RenderProfile';
import { sunPosition } from '../../utils/SunUtils';
import { vesselNow } from '../../utils/VesselClock';
import { useAIS } from '../ais/AISContext';
import useOwnTrack from '../fsd/useOwnTrack';
import { getGlobeState, onGlobeRequest, requestRecenter, setGlobeForecast, setGlobeState } from '../hud/viewStore';
import GlobeTiles from './GlobeTiles';
import GlobeWeather, { windAt } from './GlobeWeather';
import { fetchForecast, ownWindField } from './globeForecast';
import { getForecastHour, getSeries, setSeries, subscribeForecast } from '../meteo/forecastStore';
import { getSamples, listVoyages } from '../../replay/voyageStore';
import { useGlobeActive, useGlobeLayers } from '../hud/GlobeHud';
import { BUNDLED_MAX_ZOOM, CHART_MAX_ZOOM, CHART_MIN_ZOOM, SATELLITE_MAX_ZOOM, SATELLITE_MIN_ZOOM, chartLoader, loadSatellite } from './globeSources';
import {
    EARTH_RADIUS, ENTER_RANGE, FULL_RANGE, GLOBE_RANGE, MAX_RANGE, cameraPose, clamp, distance, enuBasis,
    greatCircle, logStep, mixPosition, offsetPosition, toEcef, viewAngles, wrapLon,
} from './globeMath';

// Below this the globe hands the camera back to the boat's orbit controls;
// under ENTER_RANGE, so the two never fight at the border
const EXIT_RANGE = ENTER_RANGE * 0.94;
// Away from the boat there is only the map to see: do not go under this
const AWAY_MIN_RANGE = 1500;
const FLIGHT_S = 2.6;
const RETRY_MS = 3 * 60 * 1000;
// Once the boat view has loaded
const PRELOAD_MS = 5000;

/** Small screen, often on a mobile network: fewer and lighter downloads */
const isPhone = () => typeof window !== 'undefined' && Math.min(window.screen.width, window.screen.height) < 500;
// Home camera of the boat view ([0, 5, 20] scene units)
const HOME_RANGE = Math.hypot(5, 20);
const HOME_TILT = Math.atan2(20, 5);
const MAX_AIS = 200;
// Points kept of a recorded voyage: its shape, not every sample
const VOYAGE_POINTS = 400;
const MIN_VOYAGE_M = 300;
// Drawing order: after everything of the boat scene
const ORDER = { sky: 40, stars: 41, air: 42, satellite: 43, chart: 45, weather: 46, marks: 47 };

const POSITION_PATHS = ['navigation.position', 'navigation.course.nextPoint', 'navigation.courseGreatCircle.nextPoint.position', 'environment.wind.speedTrue', 'environment.wind.directionTrue'];

const _ecefView = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _basis = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

/** Scene matrix of the Earth-centred frame: the boat at the origin, heading up */
const sceneFromEcef = (out, boat, heading, scale, y) => {
    const { east, north, up } = enuBasis(boat.lat, boat.lon);
    const p = toEcef(boat.lat, boat.lon);
    // Rows: scene x = east, y = up, z = south
    _m.set(
        east[0], east[1], east[2], 0,
        up[0], up[1], up[2], 0,
        -north[0], -north[1], -north[2], 0,
        0, 0, 0, 1,
    );
    out.makeTranslation(0, y, 0)
        .multiply(_basis.makeRotationY(heading))
        .multiply(_m)
        .multiply(_basis.makeScale(scale, scale, scale))
        .multiply(_basis.makeTranslation(-p[0], -p[1], -p[2]));
    return out;
};

/** Matrix of a flat mark on the ground (x right, y ahead), `size` metres wide */
const markMatrix = (out, { lat, lon }, course, size, lift) => {
    const { east, north, up } = enuBasis(lat, lon);
    const p = toEcef(lat, lon, EARTH_RADIUS + lift);
    const s = Math.sin(course) * size;
    const c = Math.cos(course) * size;
    return out.set(
        east[0] * c - north[0] * s, east[0] * s + north[0] * c, up[0] * size, p[0],
        east[1] * c - north[1] * s, east[1] * s + north[1] * c, up[1] * size, p[1],
        east[2] * c - north[2] * s, east[2] * s + north[2] * c, up[2] * size, p[2],
        0, 0, 0, 1,
    );
};

const overlay = (order, extra) => ({ transparent: true, depthTest: false, depthWrite: false, fog: false, precision: 'highp', ...extra, userData: { order } });

/** Arrow head pointing ahead (+y), unit size */
const arrowGeometry = () => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.62);
    shape.lineTo(0.42, -0.5);
    shape.lineTo(0, -0.26);
    shape.lineTo(-0.42, -0.5);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
};

const skyVertex = 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const skyFragment = `
    uniform vec3 uSky; uniform vec3 uSpaceColor; uniform float uOpacity; uniform float uSpace;
    varying vec2 vP;
    void main() {
        vec3 c = mix(uSky, uSpaceColor * (1.0 - 0.35 * length(vP) * 0.7), uSpace);
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
    }`;
// At infinity: only the camera's rotation applies
const starVertex = `
    attribute float aSize; varying float vA;
    void main() {
        vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
        gl_Position = vec4(p.xy, p.w, p.w);
        gl_PointSize = aSize; vA = aSize;
    }`;
const starFragment = `
    uniform float uOpacity; uniform vec3 uColor; varying float vA;
    void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(uColor, smoothstep(1.0, 0.2, r) * uOpacity * clamp(vA * 0.28, 0.2, 1.0));
        #include <colorspace_fragment>
    }`;
// Glow of the air around the disc: how close each view ray passes to the ground
const airVertex = 'varying vec3 vMV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vMV = mv.xyz; gl_Position = projectionMatrix * mv; }';
const airFragment = `
    uniform vec3 uHaze; uniform float uOpacity; uniform vec3 uCenterV; uniform float uR; uniform vec3 uSunV;
    varying vec3 vMV;
    void main() {
        vec3 d = normalize(vMV);
        vec3 closest = d * dot(uCenterV, d);
        vec3 out_ = closest - uCenterV;
        float h = length(out_) / uR - 1.0;
        float day = smoothstep(-0.35, 0.35, dot(normalize(out_), uSunV));
        float glow = exp(-max(h, 0.0) * 34.0) * mix(0.18, 0.95, day);
        gl_FragColor = vec4(uHaze, glow * uOpacity * smoothstep(0.15, 0.08, h));
        #include <colorspace_fragment>
    }`;

const buildStars = (count) => {
    // Fixed seed: the same sky at every start
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
        const z = rnd() * 2 - 1;
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        pos.set([r * Math.cos(a), r * Math.sin(a), z], i * 3);
        size[i] = 1.2 + 2.6 * rnd() ** 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    return g;
};

/** Everything drawn by the globe, built once per theme */
const createGlobe = ({ dark, scene, themeId, pi, phone, invalidate }) => {
    const root = new THREE.Group();
    root.visible = false;
    const night = themeId === 'night';
    const haze = new THREE.Color(night ? '#7a2015' : '#7db8f0');
    const shared = { uSpace: { value: 0 }, uRed: { value: night ? 1 : 0 }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uHaze: { value: haze } };

    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: { uSky: { value: new THREE.Color(scene.skyHorizon) }, uSpaceColor: { value: new THREE.Color(night ? '#0a0302' : '#05080e') }, uOpacity: { value: 0 }, uSpace: shared.uSpace },
        vertexShader: skyVertex, fragmentShader: skyFragment, ...overlay(),
    }));
    const stars = new THREE.Points(buildStars(pi ? 500 : 1400), new THREE.ShaderMaterial({
        uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color(night ? '#ff7a63' : '#dfe9f5') } },
        vertexShader: starVertex, fragmentShader: starFragment, ...overlay(),
    }));
    const air = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.16, 48, 32), new THREE.ShaderMaterial({
        uniforms: { uHaze: { value: haze }, uOpacity: { value: 0 }, uCenterV: { value: new THREE.Vector3() }, uR: { value: 1 }, uSunV: { value: new THREE.Vector3() } },
        vertexShader: airVertex, fragmentShader: airFragment, ...overlay(undefined, { side: THREE.BackSide, blending: THREE.AdditiveBlending }),
    }));

    const layer = (load, zooms, order, opacity, gain) => {
        const tiles = new GlobeTiles({
            load, ...zooms, renderOrder: order, onLoad: invalidate,
            detail: pi ? 2 : phone ? 1.7 : 1.3, keep: pi || phone ? 90 : 220, parallel: pi ? 4 : 8,
            uniforms: { ...shared, uOpacity: opacity, uGain: { value: gain } },
        });
        // The layer covers what is under it but keeps its own depth order: the
        // depth buffer starts afresh before its first tile
        const reset = new THREE.Mesh(new THREE.PlaneGeometry(1e-6, 1e-6), new THREE.MeshBasicMaterial(overlay()));
        reset.material.colorWrite = false;
        reset.renderOrder = order - 0.5;
        reset.frustumCulled = false;
        reset.onBeforeRender = (gl) => { gl.state.buffers.depth.setMask(true); gl.clearDepth(); };
        root.add(reset, tiles.root);
        tiles.reset = reset;
        return tiles;
    };
    const satelliteOpacity = { value: 0 };
    const chartOpacity = { value: 0 };
    const satellite = layer(loadSatellite, { minZoom: SATELLITE_MIN_ZOOM, maxZoom: SATELLITE_MAX_ZOOM }, ORDER.satellite, satelliteOpacity, 1.5);
    const chart = layer(chartLoader(dark, phone ? 2 : 0), { minZoom: CHART_MIN_ZOOM, maxZoom: CHART_MAX_ZOOM }, ORDER.chart, chartOpacity, dark ? 1.1 : 1);

    const arrow = arrowGeometry();
    const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, side: THREE.DoubleSide, ...overlay() });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1, 40), flat(scene.route, 0.25));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), flat(scene.route));
    const own = new THREE.Mesh(arrow, flat('#ffffff'));
    const goal = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 32), flat(scene.target));
    const fleet = new THREE.InstancedMesh(arrow, flat('#ffffff'), MAX_AIS);
    fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const route = new THREE.Mesh(new THREE.BufferGeometry(), flat(scene.route, 0.9));

    const place = (object, order) => {
        object.matrixAutoUpdate = false;
        object.matrixWorldAutoUpdate = false;
        object.frustumCulled = false;
        object.renderOrder = order;
        root.add(object);
    };
    place(sky, ORDER.sky);
    place(stars, ORDER.stars);
    place(air, ORDER.air);
    place(route, ORDER.marks);
    place(fleet, ORDER.marks + 1);
    place(goal, ORDER.marks + 1);
    place(halo, ORDER.marks + 2);
    place(ring, ORDER.marks + 2);
    place(own, ORDER.marks + 3);

    const weather = new GlobeWeather({ root, order: ORDER.weather, night, pi });

    const dispose = () => {
        weather.dispose();
        satellite.dispose();
        chart.dispose();
        root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
        fleet.dispose();
    };
    return { root, shared, sky, stars, air, satellite, chart, satelliteOpacity, chartOpacity, halo, ring, own, goal, fleet, route, weather, dispose };
};

/** Flat ribbon along positions, `width` metres wide, relative to the first one */
const ribbonGeometry = (geometry, line, width) => {
    const origin = toEcef(line[0].lat, line[0].lon);
    const pos = new Float32Array(line.length * 6);
    const index = [];
    line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(line.length - 1, i + 1)];
        const { east, north } = enuBasis(p.lat, p.lon);
        const de = wrapLon(b.lon - a.lon) * Math.cos(p.lat * Math.PI / 180);
        const dn = b.lat - a.lat;
        const l = Math.hypot(de, dn) || 1;
        const c = toEcef(p.lat, p.lon);
        for (let side = 0; side < 2; side++) {
            const w = (side ? 0.5 : -0.5) * width;
            for (let k = 0; k < 3; k++) pos[i * 6 + side * 3 + k] = c[k] - origin[k] + (east[k] * dn - north[k] * de) / l * w;
        }
        if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setIndex(index);
    return origin;
};

/**
 * Zooming out of the boat view: the sea dissolves into the chart, the chart
 * into the Earth, which can then be turned by dragging and zoomed into
 * anywhere. Coming back down over the boat returns to the boat view.
 *
 * The globe is drawn in the boat's own frame and at the scene's scale, so the
 * coast, the boat and the traffic stay exactly where they are all the way up.
 *
 * @param {{ localRef: object, y: number, far: number }} props  localRef: the boat
 *   scene's group, hidden (not drawn) once the map covers it; far: the far
 *   plane of the boat view, given back to it
 */
const GlobeLayer = ({ localRef, y = -3.2, far = 6000 }) => {
    const { scene: palette, id: themeId } = useTheme();
    const { heading } = useOwnTrack();
    const values = useSignalKPaths(POSITION_PATHS);
    const { targetsRef } = useAIS();
    const three = useThree();
    const { gl, camera, invalidate } = three;
    const [phone] = useState(isPhone);
    const position = values['navigation.position'];
    const next = values['navigation.course.nextPoint']?.position ?? values['navigation.courseGreatCircle.nextPoint.position'];
    const scale = configService.get('aisLengthScalingFactor') || 0.7;

    const live = useRef({});
    useEffect(() => {
        live.current = {
            boat: Number.isFinite(position?.latitude) && Number.isFinite(position?.longitude) ? { lat: position.latitude, lon: position.longitude } : live.current.boat,
            next: Number.isFinite(next?.latitude) ? { lat: next.latitude, lon: next.longitude } : null,
            heading,
            tws: values['environment.wind.speedTrue'], twd: values['environment.wind.directionTrue'],
        };
    }, [position, next, heading, values]);

    const globe = useMemo(() => createGlobe({ dark: themeId !== 'day', scene: palette, themeId, pi: getRenderProfile().id === 'pi', phone, invalidate }), [themeId, palette, phone, invalidate]);
    useEffect(() => () => globe.dispose(), [globe]);
    useEffect(() => {
        const id = setTimeout(() => globe.satellite.preload(), PRELOAD_MS);
        return () => clearTimeout(id);
    }, [globe]);

    // ── Forecast and voyages, asked for once the globe is on ────────────────
    const active = useGlobeActive();
    const layers = useGlobeLayers();
    const hour = useSyncExternalStore(subscribeForecast, getForecastHour, () => 0);
    const [forecast, setForecast] = useState(null);
    const [tracks, setTracks] = useState(null);
    const wanted = active && (layers.wind || layers.rain);
    useEffect(() => {
        if (!wanted || !live.current.boat) return undefined;
        let cancelled = false;
        let retry = null;
        const load = () => fetchForecast(live.current.boat).then((f) => {
            if (cancelled) return;
            setForecast(f);
            setGlobeForecast(true);
        })
            .catch(() => {
                if (cancelled) return;
                setGlobeForecast(false);
                // The last forecast stays; without one, the wind measured on
                // board rather than an empty map
                const { boat, tws, twd } = live.current;
                setForecast((f) => (f && !f.own ? f : Number.isFinite(tws) && Number.isFinite(twd) ? ownWindField(boat, tws, twd) : null));
                // The regular refresh may have failed too: one retry, not one more
                clearTimeout(retry);
                retry = setTimeout(load, RETRY_MS);
            });
        load();
        const id = setInterval(load, 10 * 60 * 1000);
        return () => { cancelled = true; clearInterval(id); clearTimeout(retry); };
    }, [wanted]);
    useEffect(() => {
        if (!active || !layers.voyages) return undefined;
        let cancelled = false;
        (async () => {
            const lines = [];
            for (const voyage of await listVoyages()) {
                if (voyage.distanceM < MIN_VOYAGE_M) continue;
                const samples = await getSamples(voyage.start, voyage.end);
                const step = Math.max(1, Math.ceil(samples.length / VOYAGE_POINTS));
                lines.push(samples.filter((s, i) => (i % step === 0 || i === samples.length - 1) && Number.isFinite(s.lat) && Number.isFinite(s.lon)));
            }
            if (!cancelled) setTracks(lines);
        })().catch(() => { /* nothing recorded on this display */ });
        return () => { cancelled = true; };
    }, [active, layers.voyages]);
    useEffect(() => { globe.weather.setForecast(forecast, hour); invalidate(); }, [globe, forecast, hour, invalidate]);
    useEffect(() => { globe.weather.setVoyages(tracks ?? []); invalidate(); }, [globe, tracks, invalidate]);
    // The wind at the boat in the forecast bar, unless the boat's own wind
    // layer, finer, already gives it
    useEffect(() => {
        if (!active || !forecast || forecast.own || !live.current.boat || getSeries().wind) return undefined;
        const values = windAt(forecast, live.current.boat);
        const mine = { start: forecast.start, values, top: Math.max(...values) };
        setSeries('wind', mine);
        // The boat's own layer may have been switched on meanwhile
        return () => { if (getSeries().wind === mine) setSeries('wind', null); };
    }, [active, forecast]);

    // The view while the globe has the camera; `range` in metres to the focus
    const view = useRef({ active: false, focus: null, range: 0, goal: 0, tilt: 0, azimuth: 0, spin: null, flight: null, routeKey: '', sunAt: 0 });

    // ── Gestures, only while the globe is on ────────────────────────────────
    useEffect(() => {
        const el = gl.domElement;
        const pointers = new Map();
        let pinch = 0;
        let last = 0;
        const v = view.current;

        const onDown = (e) => {
            if (!v.active) return;
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            el.setPointerCapture?.(e.pointerId);
            v.spin = null;
            v.flight = null;
            v.goal = v.range;
            last = performance.now();
            pinch = 0;
        };
        const onMove = (e) => {
            const p = pointers.get(e.pointerId);
            if (!v.active || !p) return;
            const dx = (e.clientX - p.x) / Math.max(1, pointers.size);
            const dy = (e.clientY - p.y) / Math.max(1, pointers.size);
            p.x = e.clientX;
            p.y = e.clientY;
            // The ground follows the finger
            const { azimuth } = viewAngles(v.range, v.tilt, v.azimuth);
            const metres = 2 * v.range * Math.tan(camera.fov * Math.PI / 360) / el.clientHeight;
            const right = -dx * metres;
            const ahead = dy * metres;
            const east = right * Math.cos(azimuth) + ahead * Math.sin(azimuth);
            const north = -right * Math.sin(azimuth) + ahead * Math.cos(azimuth);
            v.focus = offsetPosition(v.focus, east, north);
            const now = performance.now();
            const dt = Math.max(0.008, (now - last) / 1000);
            last = now;
            v.spin = pointers.size === 1 ? { east: east / dt, north: north / dt, at: now } : null;
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (pinch) v.goal = clamp(v.goal * pinch / Math.max(d, 1), EXIT_RANGE * 0.8, MAX_RANGE);
                pinch = d;
            }
            invalidate();
        };
        const onUp = (e) => {
            pointers.delete(e.pointerId);
            pinch = 0;
            // Held still before letting go: no throw
            if (v.spin && performance.now() - v.spin.at > 80) v.spin = null;
        };
        const onWheel = (e) => {
            if (!v.active) return;
            e.preventDefault();
            v.flight = null;
            const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
            v.goal = clamp(v.goal * Math.exp(clamp(delta, -300, 300) * 0.0018), EXIT_RANGE * 0.8, MAX_RANGE);
            invalidate();
        };
        el.addEventListener('pointerdown', onDown);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointercancel', onUp);
            el.removeEventListener('wheel', onWheel);
        };
    }, [gl, camera, invalidate]);

    // Starts from wherever the crew left the orbit camera
    const enter = useRef(null);
    useEffect(() => {
        enter.current = (controls) => {
            const v = view.current;
            const { boat } = live.current;
            if (!boat || v.active) return false;
            const target = controls?.target ?? _v.set(0, 0, 0);
            const off = camera.position.clone().sub(target);
            const range = Math.max(off.length() / scale, 1);
            const h = live.current.heading;
            // Scene to north-up: undo the heading's rotation about y
            const toNorth = (p) => ({ e: p.x * Math.cos(h) - p.z * Math.sin(h), n: -(p.x * Math.sin(h) + p.z * Math.cos(h)) });
            const back = toNorth(off);
            const shift = toNorth(target);
            v.active = true;
            v.focus = offsetPosition(boat, shift.e / scale, shift.n / scale);
            v.range = range;
            v.goal = range;
            v.tilt = Math.acos(clamp(off.y / off.length(), -1, 1));
            v.azimuth = Math.atan2(-back.e, -back.n);
            v.spin = null;
            if (controls) controls.enabled = false;
            return true;
        };
    }, [camera, scale]);

    // Buttons of the HUD
    useEffect(() => onGlobeRequest(({ type, factor }) => {
        const v = view.current;
        const { boat } = live.current;
        if (!boat) return;
        const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const fly = (to, focus) => {
            v.flight = { t: 0, duration: still ? 0.01 : FLIGHT_S, from: v.range, to, start: v.focus, focus };
            v.spin = null;
        };
        if (type === 'globe') {
            if (!v.active && !enter.current(three.get().controls)) return;
            fly(GLOBE_RANGE, v.focus);
        } else if (type === 'boat' && v.active) {
            // Down to the boat's home view, seen from astern
            v.azimuth = live.current.heading;
            v.tilt = HOME_TILT;
            fly(HOME_RANGE / scale, boat);
        } else if (type === 'zoom' && v.active) {
            v.flight = null;
            v.goal = clamp(v.goal * factor, EXIT_RANGE * 0.8, MAX_RANGE);
        }
        invalidate();
    }), [invalidate, three, scale]);

    // Leaving the view (other mode, other scale) gives everything back
    useEffect(() => () => setGlobeState({ active: false, range: 0, satellite: false }), []);

    const worldFromEcef = useMemo(() => new THREE.Matrix4(), []);
    const ecefFromWorld = useMemo(() => new THREE.Matrix4(), []);

    useFrame((state, delta) => {
        const v = view.current;
        const { boat, heading: h } = live.current;
        const { controls } = state;
        const dt = Math.min(delta, 0.1);
        if (!boat) return;
        // Another theme, another globe: its route and its sun are still to draw
        if (v.globe !== globe) Object.assign(v, { globe, routeKey: '', sunAt: 0 });

        if (!v.active) {
            const target = controls?.target;
            const d = target ? camera.position.distanceTo(target) : camera.position.length();
            if (d / scale < ENTER_RANGE || !enter.current?.(controls)) return;
        }

        // ── Motion ───────────────────────────────────────────────────────
        let moving = false;
        if (v.flight) {
            const f = v.flight;
            f.t = Math.min(1, f.t + dt / f.duration);
            const k = f.t * f.t * (3 - 2 * f.t);
            v.range = Math.exp(Math.log(f.from) + (Math.log(f.to) - Math.log(f.from)) * k);
            // Turn to the boat while still high, then go straight down
            v.focus = mixPosition(f.start, f.focus, clamp(k * 2, 0, 1) ** 2 * (3 - 2 * clamp(k * 2, 0, 1)));
            v.goal = v.range;
            if (f.t >= 1) v.flight = null;
            moving = true;
        } else {
            if (v.spin && performance.now() - v.spin.at > 16) {
                v.focus = offsetPosition(v.focus, v.spin.east * dt, v.spin.north * dt);
                const slow = Math.exp(-dt * 3.2);
                v.spin.east *= slow;
                v.spin.north *= slow;
                if (Math.hypot(v.spin.east, v.spin.north) < v.range * 0.002) v.spin = null;
                moving = true;
            }
            const away = distance(v.focus, boat);
            const near = away < Math.max(v.range * 0.6, 3000);
            // Zooming in over the boat draws the view onto it
            if (near && v.goal < v.range * 0.999 && v.range < 400000) v.focus = mixPosition(v.focus, boat, 1 - Math.exp(-dt * 5));
            if (!near) v.goal = Math.max(v.goal, AWAY_MIN_RANGE);
            const before = v.range;
            v.range *= Math.exp(Math.log(v.goal / v.range) * (1 - Math.exp(-dt * 9)));
            moving = moving || Math.abs(before / v.range - 1) > 1e-4;
        }

        const near = distance(v.focus, boat) < Math.max(v.range * 0.6, 3000);
        const { tilt, azimuth } = viewAngles(v.range, v.tilt, v.azimuth);
        sceneFromEcef(worldFromEcef, boat, h, scale, y);

        // ── Back to the boat view ────────────────────────────────────────
        if (v.range < EXIT_RANGE && near && v.goal <= v.range * 1.001 && !v.flight) {
            v.active = false;
            globe.root.visible = false;
            if (localRef.current) localRef.current.visible = true;
            const pose = cameraPose(boat, v.range, tilt, azimuth);
            camera.position.set(...pose.position).applyMatrix4(worldFromEcef);
            // Around the boat, not the water under it
            camera.position.y -= y;
            camera.far = far;
            camera.updateProjectionMatrix();
            if (controls) {
                controls.enabled = true;
                controls.target.set(0, 0, 0);
                controls.update();
            }
            setGlobeState({ active: false, range: 0, satellite: false });
            // Landed at the boat: settle on the exact home view
            if (v.range * scale < HOME_RANGE * 1.5) requestRecenter();
            return;
        }

        // ── Camera ───────────────────────────────────────────────────────
        const pose = cameraPose(v.focus, v.range, tilt, azimuth);
        camera.position.set(...pose.position).applyMatrix4(worldFromEcef);
        _basis.makeBasis(new THREE.Vector3(...pose.right), new THREE.Vector3(...pose.top), new THREE.Vector3(...pose.back));
        _basis.premultiply(_ecefView.copy(worldFromEcef).setPosition(0, 0, 0));
        camera.quaternion.copy(_q.setFromRotationMatrix(_basis.scale(_v.setScalar(1 / scale))));
        const height = Math.hypot(...pose.position) - EARTH_RADIUS;
        const horizon = Math.sqrt(2 * EARTH_RADIUS * height + height * height);
        camera.near = Math.max(5, v.range * scale * 0.05);
        camera.far = Math.max(6000, (horizon * 1.25 + v.range) * scale);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        // ── What shows at this height ────────────────────────────────────
        const shown = logStep(v.range, ENTER_RANGE, FULL_RANGE);
        const space = logStep(v.range, 250000, 3500000);
        const chart = 1 - logStep(v.range, 700000, 2600000);
        globe.root.visible = true;
        if (localRef.current) localRef.current.visible = shown < 1;
        globe.shared.uSpace.value = space;
        globe.sky.material.uniforms.uOpacity.value = shown;
        globe.stars.material.uniforms.uOpacity.value = space;
        globe.stars.visible = space > 0.01;
        globe.air.visible = space > 0.01;
        globe.air.material.uniforms.uOpacity.value = space;
        globe.satelliteOpacity.value = shown;
        globe.chartOpacity.value = shown * chart;
        globe.chart.root.visible = chart > 0.01;
        globe.chart.reset.visible = chart > 0.01;

        // The sun over the Earth, seen from 0°N 0°E
        if (state.clock.elapsedTime - v.sunAt > 30 || !v.sunAt) {
            v.sunAt = state.clock.elapsedTime || 0.001;
            const sun = sunPosition(0, 0, vesselNow());
            if (sun) {
                const el = sun.elevation * Math.PI / 180;
                const az = sun.azimuth * Math.PI / 180;
                globe.shared.uSun.value.set(Math.sin(el), Math.cos(el) * Math.sin(az), Math.cos(el) * Math.cos(az));
            }
        }

        // ── Tiles ────────────────────────────────────────────────────────
        ecefFromWorld.copy(worldFromEcef).invert();
        _ecefView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(worldFromEcef);
        const pxFactor = state.size.height * Math.min(state.viewport.dpr, 1.5) / (2 * Math.tan(camera.fov * Math.PI / 360));
        // Nothing to download for what is not seen: the satellite under the
        // opaque chart, and on a phone what a flight only goes past
        const passing = phone && v.flight;
        globe.satellite.fetchZoom = passing || shown * chart >= 1 ? BUNDLED_MAX_ZOOM : SATELLITE_MAX_ZOOM;
        globe.satellite.update(pose.position, _ecefView, pxFactor);
        globe.satellite.place(worldFromEcef);
        if (chart > 0.01) {
            globe.chart.paused = passing;
            globe.chart.update(pose.position, _ecefView, pxFactor);
            globe.chart.place(worldFromEcef);
        }
        globe.stars.matrixWorld.copy(worldFromEcef);
        globe.air.matrixWorld.copy(worldFromEcef);
        const airU = globe.air.material.uniforms;
        airU.uCenterV.value.set(0, 0, 0).applyMatrix4(worldFromEcef).applyMatrix4(camera.matrixWorldInverse);
        airU.uR.value = EARTH_RADIUS * scale;
        airU.uSunV.value.copy(globe.shared.uSun.value).transformDirection(worldFromEcef).transformDirection(camera.matrixWorldInverse);

        // ── Forecast and voyages ─────────────────────────────────────────
        if (globe.weather.update({
            worldFromEcef, camera: pose.position, focus: v.focus, range: v.range, opacity: shown, layers,
            width: state.size.width, height: state.size.height, time: state.clock.elapsedTime, delta: dt,
        })) moving = true;

        // ── Marks, constant on screen ────────────────────────────────────
        const metresPerPx = (p) => {
            const e = toEcef(p.lat, p.lon);
            const c = pose.position;
            return Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]) * 2 * Math.tan(camera.fov * Math.PI / 360) / state.size.height;
        };
        const over = (p) => {
            const e = toEcef(p.lat, p.lon);
            return e[0] * pose.position[0] + e[1] * pose.position[1] + e[2] * pose.position[2] > EARTH_RADIUS * EARTH_RADIUS;
        };
        const put = (mesh, p, course, px) => {
            mesh.visible = over(p);
            mesh.matrixWorld.multiplyMatrices(worldFromEcef, markMatrix(_m, p, course, px * metresPerPx(p), 0));
            mesh.material.opacity = (mesh.userData.opacity ??= mesh.material.opacity) * shown;
        };
        put(globe.halo, boat, 0, 20);
        put(globe.ring, boat, 0, 20);
        put(globe.own, boat, h, 24);

        const { next: goal } = live.current;
        globe.route.visible = Boolean(goal);
        globe.goal.visible = Boolean(goal);
        if (goal) {
            put(globe.goal, goal, 0, 11);
            // Redrawn when the zoom changes its width by more than a fifth
            const width = 3 * metresPerPx(v.focus);
            const key = `${Math.round(Math.log(width) * 5)}|${goal.lat},${goal.lon}|${boat.lat.toFixed(3)},${boat.lon.toFixed(3)}`;
            if (key !== v.routeKey) {
                v.routeKey = key;
                globe.route.userData.origin = ribbonGeometry(globe.route.geometry, greatCircle(boat, goal, 64), width);
            }
            globe.route.matrixWorld.multiplyMatrices(worldFromEcef, _m.makeTranslation(...globe.route.userData.origin));
            // Both ends hidden: the line would show through the Earth
            globe.route.visible = over(boat) && over(goal);
        }

        let n = 0;
        const fleetFade = 1 - logStep(v.range, 150000, 600000);
        if (fleetFade > 0) {
            for (const id in targetsRef.current) {
                const t = targetsRef.current[id];
                if (n >= MAX_AIS || !Number.isFinite(t.latitude)) continue;
                const p = { lat: t.latitude, lon: t.longitude };
                globe.fleet.setMatrixAt(n, markMatrix(_m, p, t.heading ?? t.cog ?? 0, 15 * metresPerPx(p), 0));
                globe.fleet.setColorAt(n, _color.set(t.risk === 'danger' ? palette.vesselDanger : palette.vesselClose));
                n++;
            }
            globe.fleet.instanceMatrix.needsUpdate = true;
            if (globe.fleet.instanceColor) globe.fleet.instanceColor.needsUpdate = true;
            globe.fleet.matrixWorld.copy(worldFromEcef);
            globe.fleet.material.opacity = fleetFade * shown;
        }
        globe.fleet.count = n;
        globe.fleet.visible = n > 0;

        // HUD: a couple of updates a second are enough, on real changes
        const g = getGlobeState();
        if (!g.active || Math.abs(Math.log(v.range / (g.range || 1))) > 0.03 || g.satellite !== chart < 0.5) {
            if (!g.active || state.clock.elapsedTime - (v.hudAt || 0) > 0.15) {
                v.hudAt = state.clock.elapsedTime;
                setGlobeState({ active: true, range: v.range, satellite: chart < 0.5 });
            }
        }
        if (moving) invalidate();
    });

    return <primitive object={globe.root} />;
};

const _color = new THREE.Color();

export default GlobeLayer;
