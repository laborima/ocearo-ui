import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seaNoise } from '../ocean/seaNoise';
import { FIELD_GLSL } from './fieldVolume';
import { getRenderProfile } from '../../utils/RenderProfile';

// The pattern repeats every WRAP metres at every scale used below: positions
// are kept under it, or 32-bit floats would make the threads tremble
const WRAP = 307200;
const MASTHEAD = 20;    // m
const OPEN = 34;        // m
const RADIUS = 14000;   // scene units: the view from high up, where the sea gives way to the chart

const vertexShader = `
    uniform float uScale;
    varying vec2 vR;        // metres east, north of the boat
    varying vec3 vWorld;
    void main() {
        vR = position.xy / uScale;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`;

/**
 * One sheet of moving air or water. Silky threads follow the flow; each has a
 * bright head and a long tail, so the direction reads even on a still image.
 * They are drawn at the scale that suits their size on screen (two scales
 * blended): as far apart near the horizon as underfoot. Broad gusts
 * travel through them, denser and brighter, as cat's-paws do on the water.
 */
const fragmentShader = `
    uniform sampler2D uNoise;
    uniform sampler2D uMap;
    uniform vec2 uDir;          // where the flow goes: east, north
    uniform vec2 uShift;        // the pattern under the boat, metres along and across
    uniform vec2 uBoat;         // the boat in the field, metres
    uniform float uMaxSpeed;
    uniform float uOpacity;
    uniform float uThread;      // metres between threads at 40 m
    uniform float uLee;         // 1: the boat shelters the air behind it
    uniform vec2 uWake;         // where the sheltered air lies: east, north
    uniform float uOpen;        // m around the boat left to the air of the sails
    uniform float uKeep;        // what stays of the sheet there
    uniform float uTint;        // share of the scale's colour in the threads
    uniform float uHigh;        // 0 on deck, 1 from where the chart shows
    uniform float uReach;       // how far it is drawn, scene units
    uniform float uPaws;        // 1: on deck, cat's-paws on the water in place of threads
    uniform float uMass;        // body of the sheet, between the threads
    uniform vec3 uLight;
    varying vec2 vR;
    varying vec3 vWorld;
    ${FIELD_GLSL}

    float threads(vec2 q, float s, float strength, float px) {
        // Slow meanders, the same for neighbouring threads
        // (waves whose lengths divide WRAP, so the pattern closes on itself)
        const float K = 6.2831853;
        q.y += s * (15.0 * sin(K * (q.x / (1200.0 * s) + q.y / (800.0 * s)))
            + 6.0 * sin(K * (q.x / (480.0 * s) - q.y / (600.0 * s)) + 1.7)
            + 1.6 * sin(K * (q.x / (150.0 * s) + q.y / (240.0 * s)) + 4.1));
        float across = q.y / (uThread * s);
        float id = floor(across);
        float x = fract(across) - 0.5;
        // Every thread has its own place, length and strength
        vec3 r = fract(sin(vec3(id * 12.9898, id * 78.233, id * 39.425)) * vec3(43758.5453, 24634.6345, 56445.2345));
        float period = 160.0 * s;
        float along = fract(q.x / period + r.x);
        float tail = smoothstep(0.0, 0.75, along) * (1.0 - smoothstep(0.93, 1.0, along));
        // Thin at the tail, full at the head
        float w = px / (uThread * s);
        float half_ = mix(0.004, 0.035, tail) * (0.5 + r.y) * (1.0 + 1.1 * uHigh);
        float off = abs(x - (r.z - 0.5) * 0.6);
        // A fine core in a soft halo
        float body = (1.0 - smoothstep(half_, half_ + max(w * 1.2, 0.02), off)) + 0.22 * (1.0 - smoothstep(0.0, 0.2, off));
        // Too close together to be told apart: their average
        body = mix(body, 0.12, smoothstep(0.35, 0.9, w));
        return body * tail * step(r.y, 0.45 + 0.55 * strength);
    }

    void main() {
        vec2 q = vec2(dot(vR, uDir), dot(vR, vec2(-uDir.y, uDir.x))) + uShift;
        float px = fwidth(dot(vR, vec2(-uDir.y, uDir.x)));
        vec2 g = vR + uBoat;
        float speed = length(flowAt(g));
        float strength = clamp(speed / uMaxSpeed, 0.0, 1.0);
        float d = distance(cameraPosition, vWorld);

        float gust = texture2D(uNoise, q / vec2(4800.0, 1920.0)).r * 0.6 + texture2D(uNoise, q / vec2(1200.0, 480.0)).r * 0.4;
        gust = smoothstep(0.40, 0.60, gust);

        // Some twenty pixels between threads, however flat they are seen; far
        // fewer on the water, a chart being under them
        float lod = clamp(log2(max(px * mix(20.0, 52.0, uPaws) / uThread, 1.0)), 0.0, 8.0);
        float s = exp2(floor(lod));
        // Taken before the scale steps, whose jumps would draw dashes
        float t = mix(threads(q, s, strength, px), threads(q, s * 2.0, strength, px), smoothstep(0.2, 0.8, fract(lod)));

        vec3 tone = texture2D(uMap, vec2(strength, 0.5)).rgb;
        vec3 c = mix(uLight, tone, uTint);
        float far = smoothstep(60.0, 1500.0, d);
        float a = t * (0.1 + 0.9 * gust) + uMass * (0.12 + 1.25 * gust) * (0.35 + 0.65 * far);
        c = mix(tone, c, clamp(t * 1.6, 0.0, 1.0));
        // From high up the wind is what one looks for: stronger
        a = mix(a, t * (0.45 + 0.75 * gust) + uMass * (0.8 + 0.8 * gust), uHigh);
        a *= smoothstep(0.0, 0.18, strength) * mix(0.55 + 0.45 * strength, 1.0, uHigh);

        // On the water, seen from the boat: patches of ruffled water running
        // down the wind, as a helmsman reads it, their grain drawn out along it
        if (uPaws > 0.5 && uHigh < 1.0) {
            float broad = texture2D(uNoise, q / vec2(2400.0, 960.0)).r * 0.62 + texture2D(uNoise, q / vec2(600.0, 200.0)).r * 0.38;
            float paw = smoothstep(0.47, 0.68, broad);
            float grain = texture2D(uNoise, q / vec2(400.0, 40.0)).r * 0.6 + texture2D(uNoise, q / vec2(150.0, 16.0)).r * 0.4;
            grain = smoothstep(0.38, 0.68, grain);
            // Smooth where it is finer than the screen
            grain = mix(grain, 0.4, smoothstep(0.25, 1.2, px));
            float ruffled = paw * (0.06 + 0.3 * grain) * (0.45 + 0.55 * strength);
            // Low over the water the patches pile up at the horizon
            ruffled *= 1.0 - 0.6 * smoothstep(150.0, 1500.0, d);
            c = mix(mix(tone, uLight, 0.75), c, uHigh);
            a = mix(ruffled, a, uHigh);
        }

        // The calm behind the sails
        float along = dot(vR, uWake);
        float width = 4.0 + max(along, 0.0) * 0.07;
        float across = dot(vR, vec2(-uWake.y, uWake.x)) / width;
        float lee = exp(-across * across) * smoothstep(-3.0, 5.0, along) * (1.0 - smoothstep(35.0, 120.0, along));
        a *= 1.0 - 0.85 * uLee * lee;
        a *= mix(1.0, max(uKeep, smoothstep(uOpen * 0.5, uOpen, length(vR))), step(0.5, uOpen) * (1.0 - uHigh));

        a *= uOpacity * fieldMask(g) * smoothstep(6.0, 22.0, d) * (1.0 - smoothstep(uReach * 0.6, uReach, length(vWorld.xz)));
        if (a < 0.004) discard;
        gl_FragColor = vec4(c, min(a, 1.0));
        #include <colorspace_fragment>
    }
`;

/**
 * Sheets of flow around the boat, in a north-up frame (x east, y north, z up,
 * scene units), its origin on the boat.
 *
 * @param {object} p
 * @param {THREE.Texture} p.fieldTexture, p.map - flow field and colour map
 * @param {number} p.half, p.range, p.maxSpeed - extent (m) and range of the field, top of the colours (m/s)
 * @param {() => {u:number, v:number, east:number, north:number}} p.sample - flow at the boat (m/s) and its place in the field
 * @param {(delta:number) => {east:number, north:number}} p.step - own movement (useGroundMotion)
 * @param {Array<{z:number, opacity:number, rate:number, thread:number, mass:number, paws?:boolean}>} p.sheets - z in metres
 * @param {number} [p.wake] - where the calm behind the sails lies (rad from north), down the flow by default
 * @param {number} p.haste - times the real speed, for slow flows
 */
const FlowVeil = ({ fieldTexture, map, half, range, maxSpeed, sample, step, sheets, scale, light, tint = 0.5, haste = 1, lee = false, wake = null, opacity = 1, renderOrder = 3 }) => {
    const materials = useMemo(() => sheets.map(() => new THREE.ShaderMaterial({
        uniforms: {
            uNoise: { value: seaNoise() }, uMap: { value: null }, uScale: { value: 1 },
            uDir: { value: new THREE.Vector2(0, 1) }, uShift: { value: new THREE.Vector2() }, uBoat: { value: new THREE.Vector2() },
            uMaxSpeed: { value: 1 }, uOpacity: { value: 0 }, uThread: { value: 10 }, uLee: { value: 0 }, uWake: { value: new THREE.Vector2(0, 1) }, uOpen: { value: 0 }, uKeep: { value: 0 }, uPaws: { value: 0 }, uTint: { value: 0.5 }, uMass: { value: 0 }, uHigh: { value: 0 }, uReach: { value: 2500 },
            uLight: { value: new THREE.Color() }, uField: { value: null }, uFieldHalf: { value: 1 }, uFieldRange: { value: 1 },
        },
        vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    })), [sheets]);
    useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
    const geometry = useMemo(() => new THREE.CircleGeometry(RADIUS, getRenderProfile().id === 'pi' ? 32 : 64), []);
    useEffect(() => () => geometry.dispose(), [geometry]);

    useEffect(() => {
        materials.forEach((m, i) => {
            const u = m.uniforms;
            u.uMap.value = map;
            u.uField.value = fieldTexture;
            u.uFieldHalf.value = half;
            u.uFieldRange.value = range;
            u.uMaxSpeed.value = maxSpeed;
            u.uScale.value = scale;
            u.uThread.value = sheets[i].thread;
            u.uMass.value = sheets[i].mass;
            u.uPaws.value = sheets[i].paws ? 1 : 0;
            u.uTint.value = tint;
            u.uLee.value = lee ? 1 : 0;
            u.uOpen.value = lee && sheets[i].z < MASTHEAD ? OPEN : 0;
            // The one on the water only dims
            u.uKeep.value = sheets[i].paws ? 0.6 : 0;
            u.uLight.value.set(light);
        });
    }, [materials, sheets, map, fieldTexture, half, range, maxSpeed, scale, light, tint, lee]);

    // The pattern is carried along step by step and turns about the boat: a
    // wind shift swings the threads instead of tearing them
    const state = useRef({ last: null, dir: null, shift: null, shown: 0 });
    useFrame(({ camera }, delta) => {
        const s = state.current;
        const dt = Math.min(delta, 0.1);
        const flow = sample();
        const speed = Math.hypot(flow.u, flow.v);
        if (speed > 1e-3) {
            const goal = Math.atan2(flow.u, flow.v);
            if (s.dir === null) s.dir = goal;
            s.dir += Math.atan2(Math.sin(goal - s.dir), Math.cos(goal - s.dir)) * (1 - Math.exp(-dt * 1.5));
        }
        const p = step(delta);
        const moved = s.last ? { e: p.east - s.last.east, n: p.north - s.last.north } : { e: 0, n: 0 };
        s.last = { east: p.east, north: p.north };
        if (Math.hypot(moved.e, moved.n) > 100) { moved.e = 0; moved.n = 0; }
        const de = Math.sin(s.dir ?? 0);
        const dn = Math.cos(s.dir ?? 0);
        // Seen from high above, true speed would look frozen
        const zoom = 1 + camera.position.length() / scale / 220;
        if (s.shift?.length !== sheets.length) s.shift = sheets.map((_, i) => [i * 731, i * 1217]);
        const eye = camera.position.length();
        const high = THREE.MathUtils.smoothstep(Math.log(eye), Math.log(180), Math.log(1400));
        const reach = Math.min(RADIUS, Math.max(2500, eye * 4));
        s.shown = Math.min(1, s.shown + dt / 0.8);
        materials.forEach((m, i) => {
            const k = s.shift[i];
            k[0] = (k[0] + moved.e * de + moved.n * dn - speed * haste * sheets[i].rate * zoom * dt) % WRAP;
            k[1] = (k[1] - moved.e * dn + moved.n * de) % WRAP;
            m.uniforms.uShift.value.set(k[0], k[1]);
            m.uniforms.uDir.value.set(de, dn);
            // What the sails shed drifts with the wind while the boat sails
            // on: it lies down the apparent wind
            const w = Number.isFinite(wake) ? wake : s.dir ?? 0;
            m.uniforms.uWake.value.set(Math.sin(w), Math.cos(w));
            m.uniforms.uBoat.value.set(flow.east, flow.north);
            m.uniforms.uHigh.value = high;
            m.uniforms.uReach.value = reach;
            m.uniforms.uOpacity.value = opacity * sheets[i].opacity * s.shown;
        });
    });

    return sheets.map((sheet, i) => (
        <mesh key={sheet.z} geometry={geometry} material={materials[i]} position={[0, 0, sheet.z * scale]} renderOrder={renderOrder + i} frustumCulled={false} />
    ));
};

export default FlowVeil;
