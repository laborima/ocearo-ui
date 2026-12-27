import * as THREE from 'three';
import { seaNoise } from '../ocean/seaNoise';
import { windColor } from '../meteo/windField';
import { COLS, ROWS, STEP_LAT, STEP_LON, sampleForecast } from './globeForecast';
import { distance, logStep, offsetPosition, toEcef } from './globeMath';

const WIND_TOP = 25;            // m/s, top of the wind colours
const FINE = 6;                 // texture cells per cell of the grid
const STEPS = 16;               // points along a thread of wind

const overlay = { precision: 'highp', transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide };
// On the visible side of the Earth, from 0 at its edge
const FACING = `
    uniform vec3 uOrigin;       // of the mesh, Earth-centred, metres
    uniform vec3 uCamera;       // Earth-centred, metres
    float facing(vec3 p) {
        vec3 n = normalize(uOrigin + p);
        return smoothstep(0.0, 0.12, dot(n, normalize(uCamera - uOrigin - p)));
    }
`;

const washVertex = `
    ${FACING}
    varying vec2 vUv; varying float vFacing;
    void main() { vUv = uv; vFacing = facing(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const washFragment = `
    uniform sampler2D uField;   // wind speed (m/s), rain (mm/h)
    uniform sampler2D uMap;
    uniform sampler2D uNoise;
    uniform float uWind; uniform float uRain; uniform float uOpacity; uniform float uTime; uniform float uNight;
    varying vec2 vUv; varying float vFacing;
    void main() {
        vec2 f = texture2D(uField, vUv).rg;
        vec2 e = smoothstep(vec2(0.0), vec2(0.12), vUv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vUv);
        float edge = e.x * e.y * vFacing;
        vec3 c = texture2D(uMap, vec2(clamp(f.r / ${WIND_TOP.toFixed(1)}, 0.0, 1.0), 0.5)).rgb;
        float a = uWind * mix(0.2, 0.46, smoothstep(2.0, 14.0, f.r));
        // Rain in cells rather than in squares of the forecast grid
        float n = texture2D(uNoise, vUv * 5.0 + vec2(uTime * 0.002, 0.0)).r * 0.6 + texture2D(uNoise, vUv * 17.0 - vec2(0.0, uTime * 0.004)).r * 0.4;
        float mm = f.g * mix(0.6, 1.5, smoothstep(0.2, 0.75, n));
        float wet = smoothstep(0.08, 0.9, mm);
        vec3 rain = mix(vec3(0.45, 0.78, 1.0), vec3(0.10, 0.38, 0.95), smoothstep(0.3, 2.5, mm));
        rain = mix(rain, vec3(0.62, 0.20, 0.85), smoothstep(2.5, 8.0, mm));
        float ar = uRain * wet * mix(0.4, 0.85, smoothstep(0.3, 4.0, mm));
        c = mix(c, rain, ar / max(a + ar - a * ar, 1e-3));
        a = a + ar - a * ar;
        c = mix(c, vec3(dot(c, vec3(0.5, 0.4, 0.1)), 0.05, 0.03), uNight);
        gl_FragColor = vec4(c, a * edge * uOpacity);
        #include <colorspace_fragment>
    }`;

// Ribbons of a constant width on screen
const lineVertex = `
    ${FACING}
    attribute vec3 aAlong; attribute float aSide; attribute float aT; attribute float aPhase; attribute float aSpeed;
    uniform vec2 uPixel; uniform float uWidth;
    varying float vT; varying float vPhase; varying float vSpeed; varying float vFacing; varying float vSide;
    void main() {
        vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(position + aAlong, 1.0);
        vec2 d = (b.xy / b.w - a.xy / a.w) / uPixel;
        d = length(d) > 1e-6 ? normalize(d) : vec2(1.0, 0.0);
        a.xy += vec2(-d.y, d.x) * uPixel * aSide * uWidth * a.w;
        gl_Position = a;
        vT = aT; vPhase = aPhase; vSpeed = aSpeed; vSide = aSide; vFacing = facing(position);
    }`;
const lineFragment = `
    uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uPulse;
    varying float vT; varying float vPhase; varying float vSpeed; varying float vFacing; varying float vSide;
    void main() {
        // A gust runs along each thread, faster in stronger wind
        float x = fract(vT - uTime * (0.12 + vSpeed * 0.035) + vPhase);
        float run = smoothstep(0.25, 0.92, x) * (1.0 - smoothstep(0.95, 1.0, x));
        float ends = smoothstep(0.0, 0.2, vT) * (1.0 - smoothstep(0.8, 1.0, vT));
        float a = mix(1.0, (0.22 + 0.78 * run) * ends * smoothstep(0.5, 4.0, vSpeed), uPulse);
        a *= (1.0 - smoothstep(0.55, 1.0, abs(vSide))) * vFacing * uOpacity;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
    }`;

/** Ribbons along lines of { lat, lon, speed }, around `origin` (Earth-centred) */
const setRibbons = (geometry, lines, origin) => {
    const count = lines.reduce((n, l) => n + l.length, 0);
    const a = {
        position: new Float32Array(count * 6), aAlong: new Float32Array(count * 6),
        aSide: new Float32Array(count * 2), aT: new Float32Array(count * 2), aPhase: new Float32Array(count * 2), aSpeed: new Float32Array(count * 2),
    };
    const index = [];
    let k = 0;
    lines.forEach((line, l) => {
        const at = line.map((p) => toEcef(p.lat, p.lon));
        const phase = (l * 0.618034) % 1;
        line.forEach((p, i) => {
            const from = at[Math.max(0, i - 1)];
            const to = at[Math.min(line.length - 1, i + 1)];
            const size = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1;
            // Long enough for the direction to survive 32-bit positions
            const reach = Math.max(size, 50) / size;
            for (let side = 0; side < 2; side++, k++) {
                for (let c = 0; c < 3; c++) {
                    a.position[k * 3 + c] = at[i][c] - origin[c];
                    a.aAlong[k * 3 + c] = (to[c] - from[c]) * reach;
                }
                a.aSide[k] = side ? 1 : -1;
                a.aT[k] = i / Math.max(1, line.length - 1);
                a.aPhase[k] = phase;
                a.aSpeed[k] = p.speed ?? 0;
            }
            if (i) index.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1);
        });
    });
    Object.entries(a).forEach(([name, array]) => geometry.setAttribute(name, new THREE.BufferAttribute(array, array.length === count * 6 ? 3 : 1)));
    geometry.setIndex(index);
};

/**
 * What lies over the globe's maps: the forecast wind (a wash of colour and
 * threads running with it), the forecast rain, and the tracks of the recorded
 * voyages. Positions are Earth-centred metres; the owner places everything
 * each frame with `update`.
 */
export default class GlobeWeather {
    constructor({ root, order, night, pi }) {
        this.pi = pi;
        this.field = null;
        this.built = null;
        this.shown = { wind: 0, rain: 0, voyages: 0 };
        const common = { uOrigin: { value: new THREE.Vector3() }, uCamera: { value: new THREE.Vector3() }, uOpacity: { value: 0 }, uTime: { value: 0 } };
        const uniforms = (extra) => ({ ...Object.fromEntries(Object.entries(common).map(([k, u]) => [k, { value: u.value.clone?.() ?? u.value }])), ...extra });

        const colors = new Uint8Array(64 * 4);
        for (let i = 0; i < 64; i++) colors.set([...windColor(i / 63 * WIND_TOP).map(Math.round), 255], i * 4);
        this.map = new THREE.DataTexture(colors, 64, 1);
        this.map.colorSpace = THREE.SRGBColorSpace;
        this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
        this.map.needsUpdate = true;

        const w = (COLS - 1) * FINE + 1;
        const h = (ROWS - 1) * FINE + 1;
        this.texture = new THREE.DataTexture(new Uint16Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.HalfFloatType);
        this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;

        this.wash = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
            uniforms: uniforms({ uField: { value: this.texture }, uMap: { value: this.map }, uNoise: { value: seaNoise() }, uWind: { value: 0 }, uRain: { value: 0 }, uNight: { value: night ? 1 : 0 } }),
            vertexShader: washVertex, fragmentShader: washFragment, ...overlay,
        }));
        const ribbons = (color, width, pulse) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
            uniforms: uniforms({ uColor: { value: new THREE.Color(color) }, uPixel: { value: new THREE.Vector2() }, uWidth: { value: width }, uPulse: { value: pulse } }),
            vertexShader: lineVertex, fragmentShader: lineFragment, ...overlay,
        }));
        this.threads = ribbons(night ? '#ffb09c' : '#ffffff', 2.2, 1);
        this.voyages = ribbons(night ? '#ff8a5c' : '#ffb43c', 2.6, 0);
        this.parts = [this.wash, this.threads, this.voyages];
        this.parts.forEach((m, i) => {
            m.matrixAutoUpdate = false;
            m.matrixWorldAutoUpdate = false;
            m.frustumCulled = false;
            m.visible = false;
            m.renderOrder = order + i * 0.1;
            root.add(m);
        });
    }

    /** @param {object|null} field  see globeForecast */
    setForecast(field, hour) {
        this.field = field;
        this.hour = Math.min(hour, (field?.hours ?? 1) - 1);
        this.built = null;
        if (!field) return;
        const { width, height, data } = this.texture.image;
        const half = THREE.DataUtils.toHalfFloat;
        const at = (table, lat, lon) => sampleForecast(field, table[this.hour], lat, lon) ?? 0;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const lat = field.south + y / FINE * STEP_LAT;
                const lon = field.west + Math.min(x / FINE, COLS - 1 - 1e-6) * STEP_LON;
                const k = (y * width + x) * 4;
                data[k] = half(Math.hypot(at(field.u, lat, lon), at(field.v, lat, lon)));
                data[k + 1] = half(Math.max(0, at(field.rain, lat, lon)));
            }
        }
        this.texture.needsUpdate = true;

        const key = `${field.south},${field.west}`;
        if (this.washKey === key) return;
        this.washKey = key;
        const nx = 48;
        const ny = 36;
        const origin = toEcef(field.south + field.spanLat / 2, field.west + field.spanLon / 2);
        const position = [];
        const uv = [];
        const index = [];
        for (let j = 0; j <= ny; j++) {
            for (let i = 0; i <= nx; i++) {
                const p = toEcef(field.south + j / ny * field.spanLat, field.west + i / nx * field.spanLon);
                position.push(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]);
                uv.push(i / nx, j / ny);
                if (i && j) { const k = j * (nx + 1) + i; index.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1); }
            }
        }
        const g = this.wash.geometry;
        g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(index);
        this.wash.userData.origin = origin;
    }

    /** @param {Array<Array<{lat, lon}>>} tracks */
    setVoyages(tracks) {
        const lines = tracks.filter((t) => t.length > 1);
        this.voyages.userData.origin = null;
        if (!lines.length) return;
        const origin = toEcef(lines[0][0].lat, lines[0][0].lon);
        setRibbons(this.voyages.geometry, lines, origin);
        this.voyages.userData.origin = origin;
    }

    /** Threads of wind over what is in view, longer the higher the view */
    buildThreads(focus, range) {
        const { field } = this;
        const half = Math.min(range * 1.15, field.spanLat * 0.5 * 111000);
        const [nx, ny] = this.pi ? [12, 8] : [18, 12];
        const lines = [];
        for (let j = 0; j < ny; j++) {
            for (let i = 0; i < nx; i++) {
                // Scattered, the same way each time
                const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
                const q = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 43758.5453) % 1;
                let p = offsetPosition(focus, ((i + r) / nx * 2 - 1) * half * 1.5, ((j + q) / ny * 2 - 1) * half);
                const line = [];
                for (let s = 0; s < STEPS; s++) {
                    const u = sampleForecast(field, field.u[this.hour], p.lat, p.lon);
                    const v = sampleForecast(field, field.v[this.hour], p.lat, p.lon);
                    if (u === null || v === null) break;
                    const speed = Math.hypot(u, v);
                    line.push({ ...p, speed });
                    const step = half * 0.022 * (0.4 + Math.min(1, speed / 12)) / Math.max(speed, 0.1);
                    p = offsetPosition(p, u * step, v * step);
                }
                if (line.length > 3) lines.push(line);
            }
        }
        const origin = toEcef(focus.lat, focus.lon);
        this.threads.userData.origin = lines.length ? origin : null;
        if (lines.length) setRibbons(this.threads.geometry, lines, origin);
        this.built = { focus: { ...focus }, range, at: performance.now() };
    }

    /**
     * @param {object} p  worldFromEcef, camera (Earth-centred position), focus,
     *   range, opacity, layers {wind, rain, voyages}, width, height (px), time (s), delta
     * @returns {boolean} still moving
     */
    update({ worldFromEcef, camera, focus, range, opacity, layers, width, height, time, delta }) {
        const s = this.shown;
        for (const key in s) {
            const goal = layers[key] ? 1 : 0;
            s[key] += Math.max(-delta * 3, Math.min(delta * 3, goal - s[key]));
        }
        const { built } = this;
        if (this.field && s.wind > 0 && (!built || (performance.now() - built.at > 250
            && (Math.abs(Math.log(range / built.range)) > 0.35 || distance(focus, built.focus) > built.range * 0.3)))) {
            this.buildThreads(focus, range);
            this.fresh = 0;
        }
        this.fresh = Math.min(1, (this.fresh ?? 0) + delta * 3);
        const strength = [this.field ? Math.max(s.wind, s.rain) : 0, this.field ? s.wind * this.fresh * 0.75 * (1 - logStep(range, 2500000, 6000000)) : 0, s.voyages];
        this.parts.forEach((m, i) => {
            const { origin } = m.userData;
            m.visible = Boolean(origin) && strength[i] * opacity > 0.01;
            if (!m.visible) return;
            m.matrixWorld.copy(worldFromEcef).multiply(_t.makeTranslation(...origin));
            const u = m.material.uniforms;
            u.uOrigin.value.set(...origin);
            u.uCamera.value.set(...camera);
            u.uOpacity.value = opacity * (i ? strength[i] : 1);
            u.uTime.value = time;
            if (i) u.uPixel.value.set(2 / width, 2 / height);
        });
        this.wash.material.uniforms.uWind.value = s.wind;
        this.wash.material.uniforms.uRain.value = s.rain;
        return this.threads.visible || s.wind % 1 > 0 || s.rain % 1 > 0 || s.voyages % 1 > 0;
    }

    dispose() {
        this.map.dispose();
        this.texture.dispose();
        this.parts.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
    }
}

const _t = new THREE.Matrix4();

/** Boat's wind along the forecast, for the bar */
export const windAt = (field, { lat, lon }) => field.u.map((u, h) => Math.hypot(sampleForecast(field, u, lat, lon) ?? 0, sampleForecast(field, field.v[h], lat, lon) ?? 0));
