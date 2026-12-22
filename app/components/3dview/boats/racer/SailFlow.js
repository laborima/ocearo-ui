import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import useTheme from '../../../theme/useTheme';
import { getRenderProfile } from '../../../utils/RenderProfile';
import { sectionPoints, seedPoints, solveFlow, traceLine } from './flowSolver';

// Heights drawn, as shares of the mainsail's luff
const HEIGHTS = [0.18, 0.48, 0.78];
const HEIGHTS_PI = [0.2, 0.6];
const POINTS = { up: 18, down: 52, step: 0.4 };
const POINTS_PI = { up: 10, down: 30, step: 0.7 };
/** The wind has to shift by this much before it is worked out again */
const SETTLED = 1.5 * Math.PI / 180;
const MORPH_S = 0.7;
// Of the real speed: air crosses the boat in two seconds, too fast to follow
const PACE = 0.45;
const CALM = 0.8;           // m/s, no flow to show
const FADE = [90, 190];     // scene units from the camera

const vertexShader = `
    attribute vec3 aFrom;       // place in the former drawing
    attribute vec3 aAhead;      // next point of the thread, and in the former one
    attribute vec3 aAheadFrom;
    attribute vec4 aAir;        // speed (1: free wind), speed lost, time, way along the thread 0..1
    attribute vec2 aSide;       // -1 / +1 across the ribbon, the thread's own number
    uniform float uMix;
    uniform float uTime;
    uniform vec2 uView;         // pixels
    uniform float uWidth;       // metres
    varying float vSpeed;
    varying float vTime;
    varying float vAlong;
    varying float vLoss;
    varying vec2 vSide;
    varying float vNear;
    // Eddies of the wake
    vec3 shake(vec3 p, float loss) {
        float a = loss * loss * 1.0;
        return p + a * vec3(sin(p.z * 1.7 - uTime * 3.1 + aSide.y * 5.0), 0.7 * sin(p.x * 1.3 + p.z * 1.1 - uTime * 2.3 + aSide.y * 9.0), cos(p.x * 1.9 - uTime * 2.7 + aSide.y * 7.0));
    }
    void main() {
        vec4 here = modelViewMatrix * vec4(shake(mix(aFrom, position, uMix), aAir.y), 1.0);
        vec4 next = modelViewMatrix * vec4(shake(mix(aAheadFrom, aAhead, uMix), aAir.y), 1.0);
        vec2 dir = next.xy * here.z - here.xy * next.z;   // on screen, up to a positive factor
        dir = length(dir) > 1e-6 ? normalize(dir) : vec2(1.0, 0.0);
        // Never thinner than a pixel and a half
        float px = -here.z / (projectionMatrix[1][1] * uView.y * 0.5);
        here.xy += vec2(-dir.y, dir.x) * aSide.x * max(uWidth * length(modelMatrix[0].xyz) * 0.5, px * 1.6);
        vSpeed = aAir.x;
        vLoss = aAir.y;
        vTime = aAir.z;
        vAlong = aAir.w;
        vSide = aSide;
        // Gone before they brush the camera
        vNear = smoothstep(5.0, 16.0, -here.z);
        gl_Position = projectionMatrix * here;
    }
`;
const fragmentShader = `
    uniform vec3 uSlow;
    uniform vec3 uFree;
    uniform vec3 uFast;
    uniform float uTime;
    uniform float uPace;        // m/s
    uniform float uOpacity;
    varying float vSpeed;
    varying float vTime;
    varying float vAlong;
    varying float vLoss;
    varying vec2 vSide;
    varying float vNear;
    void main() {
        vec3 c = mix(uFree, uFast, smoothstep(1.08, 1.4, vSpeed));
        c = mix(c, uSlow, 0.85 * (1.0 - smoothstep(0.5, 0.92, vSpeed)));
        // Puffs carried by the air: far apart where it runs, packed where it drags
        float puff = fract((vTime - uTime * uPace) / 9.0 + vSide.y * 7.31);
        float body = smoothstep(0.0, 0.85, puff) * (1.0 - smoothstep(0.93, 1.0, puff));
        float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide.x));
        float ends = smoothstep(0.0, 0.14, vAlong) * (1.0 - smoothstep(0.6, 1.0, vAlong));
        float a = (0.07 + 0.93 * body) * edge * ends * uOpacity * (1.0 - 0.6 * vLoss) * vNear;
        if (a < 0.01) discard;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
    }
`;

/** Horizontal cut of a sail at a height (m), null above or below it */
const cutAt = (geometry, y) => {
    const at = geometry.userData.pointAt;
    let v = 0.5;
    let lo = 0;
    let hi = 1;
    if (y < at(0, 0.5).y || y > at(1, 0.5).y) return null;
    for (let i = 0; i < 14; i++) {
        v = (lo + hi) / 2;
        if (at(v, 0.5).y < y) lo = v; else hi = v;
    }
    return sectionPoints((u) => { const p = at(v, u); return { x: p.x, y: p.z }; });
};

/** The threads of every height, points of a ribbon each */
const drawThreads = (awa, main, fore, heights, points) => {
    const threads = [];
    const foot = main.userData.pointAt(0, 0).y;
    const head = main.userData.pointAt(1, 0).y;
    heights.forEach((share) => {
        const y = foot + (head - foot) * share;
        const cuts = [main, fore].map((g) => cutAt(g, y));
        const flow = solveFlow(awa, cuts.filter(Boolean));
        seedPoints(flow).forEach((seed) => threads.push({ y, line: traceLine(flow, seed, points) }));
    });
    return threads;
};

/**
 * The apparent wind around the sails: threads of air following both faces,
 * bent, hurried to leeward, held up to windward, then the slow and broken air
 * left behind. In the boat's frame, it heels with the sails.
 *
 * @param {{ awa: number, speed: number, main: THREE.BufferGeometry, fore: THREE.BufferGeometry }} props
 *   awa (rad, + from starboard) and speed (m/s) of the apparent wind; sails from makeSailGeometry
 */
const SailFlow = ({ awa, speed, main, fore, trimKey }) => {
    const { scene, id: themeId } = useTheme();
    const [pi] = React.useState(() => getRenderProfile().id === 'pi');
    // Small shifts are not worth a new drawing
    const settled = useRef(awa);
    if (Math.abs(Math.atan2(Math.sin(awa - settled.current), Math.cos(awa - settled.current))) > SETTLED) settled.current = awa; // eslint-disable-line react-hooks/refs
    const wind = settled.current; // eslint-disable-line react-hooks/refs
    const threads = useMemo(() => drawThreads(wind, main, fore, pi ? HEIGHTS_PI : HEIGHTS, pi ? POINTS_PI : POINTS),
        [wind, trimKey, pi]); // eslint-disable-line react-hooks/exhaustive-deps

    const mesh = useRef();
    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uMix: { value: 1 }, uTime: { value: 0 }, uPace: { value: 0 }, uOpacity: { value: 0 }, uWidth: { value: 0.09 }, uView: { value: new THREE.Vector2(1, 1) },
            uSlow: { value: new THREE.Color() }, uFree: { value: new THREE.Color() }, uFast: { value: new THREE.Color() },
        },
        vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }), []);
    useEffect(() => () => material.dispose(), [material]);
    useEffect(() => {
        const u = material.uniforms;
        // Amber, not red: red is kept for dangers
        u.uSlow.value.set(themeId === 'night' ? scene.wakeBad : scene.wakeFair);
        u.uFast.value.set(scene.wakeGood);
        u.uFree.value.set(themeId === 'night' ? '#e0604a' : '#ffffff');
    }, [material, scene, themeId]);

    // The new drawing melts out of the one on screen
    const shown = useRef(null);
    useEffect(() => {
        const n = threads[0]?.line.length ?? 0;
        const count = threads.length * n * 2;
        const to = new Float32Array(count * 3);
        const ahead = new Float32Array(count * 3);
        const air = new Float32Array(count * 4);
        const side = new Float32Array(count * 2);
        const index = [];
        threads.forEach(({ y, line }, k) => line.forEach((p, i) => {
            // Direction at the last point: the one before it
            const q = i < n - 1 ? line[i + 1] : { x: 2 * p.x - line[i - 1].x, y: 2 * p.y - line[i - 1].y };
            for (let s = 0; s < 2; s++) {
                const o = (k * n + i) * 2 + s;
                to.set([p.x, y, p.y], o * 3);
                ahead.set([q.x, y, q.y], o * 3);
                air.set([p.speed, p.loss, p.time, i / (n - 1)], o * 4);
                side.set([s * 2 - 1, (k * 0.618) % 1], o * 2);
            }
            if (i) { const o = (k * n + i) * 2; index.push(o - 2, o - 1, o, o, o - 1, o + 1); }
        }));
        const last = shown.current;
        const mix = material.uniforms.uMix.value;
        const former = (key, fromKey, next) => {
            const a = last?.getAttribute(key).array;
            if (a?.length !== next.length) return next.slice();
            const b = last.getAttribute(fromKey).array;
            return a.map((v, i) => b[i] + (v - b[i]) * mix);
        };
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(to, 3));
        g.setAttribute('aFrom', new THREE.BufferAttribute(former('position', 'aFrom', to), 3));
        g.setAttribute('aAhead', new THREE.BufferAttribute(ahead, 3));
        g.setAttribute('aAheadFrom', new THREE.BufferAttribute(former('aAhead', 'aAheadFrom', ahead), 3));
        g.setAttribute('aAir', new THREE.BufferAttribute(air, 4));
        g.setAttribute('aSide', new THREE.BufferAttribute(side, 2));
        g.setIndex(index);
        material.uniforms.uMix.value = 0; // eslint-disable-line react-hooks/immutability
        if (mesh.current) mesh.current.geometry = g;
        shown.current = g;
        last?.dispose();
    }, [threads, material]);
    useEffect(() => () => { shown.current?.dispose(); shown.current = null; }, []);

    useFrame(({ camera, size }, delta) => {
        const u = material.uniforms;
        const dt = Math.min(delta, 0.1);
        /* eslint-disable react-hooks/immutability */
        u.uTime.value += dt;
        u.uPace.value = 9 * PACE;
        u.uMix.value = Math.min(1, u.uMix.value + dt / MORPH_S);
        u.uView.value.set(size.width, size.height);
        const near = 1 - THREE.MathUtils.smoothstep(camera.position.length(), FADE[0], FADE[1]);
        const goal = near * THREE.MathUtils.smoothstep(speed, CALM, CALM * 3) * 0.75;
        u.uOpacity.value += (goal - u.uOpacity.value) * (1 - Math.exp(-dt * 4));
        /* eslint-enable react-hooks/immutability */
        if (mesh.current) mesh.current.visible = u.uOpacity.value > 0.01;
    });

    return <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={5} />;
};

export default SailFlow;
