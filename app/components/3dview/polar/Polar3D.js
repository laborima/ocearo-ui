import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import useHudClearance from '../hud/useHudClearance';
import * as THREE from 'three';
import { useTranslation } from 'react-i18next';
import useTheme from '../../theme/useTheme';
import configService from '../../settings/ConfigService';
import { useSignalKPaths } from '../../hooks/useSignalK';
import { optimalUpwind, polarSpeedSi } from '../../utils/Polar';
import { convertDistanceUnit, getDistanceUnitLabel } from '../../utils/UnitConversions';
import { vesselNow } from '../../utils/VesselClock';
import useGroundMotion from '../fsd/useGroundMotion';
import { getViewState, requestCamera, requestRecenter } from '../hud/viewStore';
import { HOLD_MS, HORIZON_S, MINUTES, STOPPED, makeFan, pointAhead, progress, staleReason } from './timeFan';

const KN_PER_MS = 1.943844;
const DEG = Math.PI / 180;
const RINGS = 40;          // steps in time of the mesh
const FADE_S = 0.7;        // the old curves leave, the new ones come
// From the cockpit, ten minutes away is a hair under the horizon: the view
// climbs to where the four curves are apart and the boat still readable
const LOOKOUT = { position: [0, 215, 215], target: [0, 0, -225] };

const PATHS = [
    'environment.wind.speedTrue', 'environment.wind.angleTrueWater', 'environment.wind.directionTrue',
    'navigation.headingTrue', 'navigation.courseOverGroundTrue', 'navigation.speedOverGround',
];

const vertexShader = `
    attribute float aMinutes;
    attribute float aSide;      // angle off the present course, rad
    varying float vMinutes;
    varying float vSide;
    varying vec2 vGround;       // metres from the fan's origin
    uniform float uScale;
    void main() {
        vMinutes = aMinutes;
        vSide = aSide;
        vGround = position.xy / uScale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;
const fragmentShader = `
    uniform vec3 uLine;
    uniform vec3 uFill;
    uniform float uOpacity;
    uniform vec2 uBoat;         // metres from the fan's origin
    uniform vec2 uCourse;
    uniform float uSpeed;
    varying float vMinutes;
    varying float vSide;
    varying vec2 vGround;
    float line(float value, float spacing, float px) {
        float w = fwidth(value);
        float d = abs(fract(value / spacing + 0.5) - 0.5) * spacing;
        return (1.0 - smoothstep(w * (px - 0.5), w * (px + 0.5), d)) * (1.0 - smoothstep(0.12, 0.35, w / spacing));
    }
    void main() {
        // Bright around the present course, a trace on the others
        float side = 1.0 - smoothstep(0.25, 1.5, abs(vSide));
        float five = line(vMinutes, 5.0, 1.25);
        float one = line(vMinutes, 1.0, 0.6);
        // Each five minutes fills towards its curve
        float fill = fract(vMinutes / 5.0 - 1e-4);
        // The way to go: a line from the boat along the present course
        float across = abs(dot(vGround, vec2(uCourse.y, -uCourse.x)));
        float way = (1.0 - smoothstep(0.6, 1.6, across / max(fwidth(across), 1e-4))) * step(abs(vSide), 1.0);
        float a = five * mix(0.28, 0.95, side) + one * 0.3 * side + fill * fill * 0.2 * side + way * 0.5;
        // What is behind the boat has been sailed
        a *= smoothstep(-40.0, 25.0, dot(vGround - uBoat, uCourse) + 60.0 * (1.0 - side));
        a *= smoothstep(0.0, 0.12, vMinutes) * (1.0 - smoothstep(19.99, 20.05, vMinutes));
        vec3 c = mix(uFill, uLine, clamp(five + one * 0.6 + way, 0.0, 1.0));
        gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * uOpacity);
        #include <colorspace_fragment>
    }
`;

/** Fan mesh, x east and y north from its origin, scene units */
const fanGeometry = (fan, scale) => {
    const cols = fan.spokes.length;
    const position = new Float32Array(cols * (RINGS + 1) * 3);
    const minutes = new Float32Array(cols * (RINGS + 1));
    const side = new Float32Array(cols * (RINGS + 1));
    const index = [];
    // A hair past the last curve, which would be cut in half
    const top = HORIZON_S * 1.01;
    for (let r = 0; r <= RINGS; r++) {
        const t = r / RINGS * top;
        fan.spokes.forEach(({ course, speed }, i) => {
            const k = r * cols + i;
            position[k * 3] = Math.sin(course) * speed * t * scale;
            position[k * 3 + 1] = Math.cos(course) * speed * t * scale;
            minutes[k] = t / 60;
            side[k] = Math.atan2(Math.sin(course - fan.course), Math.cos(course - fan.course));
            if (r && i) index.push(k - cols - 1, k - cols, k - 1, k - 1, k - cols, k);
        });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('aMinutes', new THREE.BufferAttribute(minutes, 1));
    g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
    g.setIndex(index);
    return g;
};

/**
 * Where the boat will be in 5, 10, 15 and 20 minutes, on the present course
 * and on every other one it could steer (its polar, sized to the speed it is
 * really making). The curves are laid on the sea at true scale and stay
 * there: the boat sails into them, and with the boat stopped nothing moves.
 * They are drawn again on reaching the first one (the others then fall on the
 * same ground), or when the course, the wind or the speed has really changed.
 */
const PolarProjection = ({ y = 0.1, climb = false }) => {
    const { scene, accent } = useTheme();
    const { t, i18n } = useTranslation();
    const v = useSignalKPaths(PATHS);
    const { heading, hasFix, step } = useGroundMotion();
    const scale = configService.get('aisLengthScalingFactor') || 0.7;
    const [fan, setFan] = useState(null);
    const [clock, setClock] = useState(0);

    // Switched on by the crew, the layer climbs to its lookout and comes back
    // down with it, unless they have put the view somewhere else
    useEffect(() => {
        const mine = climb && !getViewState().moved;
        if (mine) requestCamera(LOOKOUT);
        return () => { if (mine) requestRecenter(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const live = useRef(null);
    useEffect(() => {
        const tws = v['environment.wind.speedTrue'];
        const hdg = v['navigation.headingTrue'] ?? heading;
        const sog = v['navigation.speedOverGround'] ?? 0;
        const twd = v['environment.wind.directionTrue'] ?? (Number.isFinite(v['environment.wind.angleTrueWater']) ? hdg + v['environment.wind.angleTrueWater'] : undefined);
        live.current = hasFix && Number.isFinite(tws) && tws > 0.3 && Number.isFinite(twd)
            ? { tws, twd, sog, course: sog >= STOPPED ? v['navigation.courseOverGroundTrue'] ?? hdg : hdg } : null;
    }, [v, heading, hasFix]);

    const group = useRef();
    const boat = useRef({ east: 0, north: 0 });
    const held = useRef({ reason: null, since: 0, tick: 0 });
    const fade = useRef({ value: 0, next: null });

    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uLine: { value: new THREE.Color() }, uFill: { value: new THREE.Color() }, uOpacity: { value: 0 }, uScale: { value: scale },
            uBoat: { value: new THREE.Vector2() }, uCourse: { value: new THREE.Vector2(0, 1) }, uSpeed: { value: 0 },
        },
        vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }), [scale]);
    useEffect(() => () => material.dispose(), [material]);
    useEffect(() => {
        material.uniforms.uLine.value.set(accent);
        material.uniforms.uFill.value.set(scene.route);
    }, [material, accent, scene]);
    const geometry = useMemo(() => (fan ? fanGeometry(fan, scale) : null), [fan, scale]);
    useEffect(() => () => geometry?.dispose(), [geometry]);

    useFrame((_, delta) => {
        const p = step(delta);
        boat.current = { east: p.east, north: p.north };
        const h = held.current;
        const f = fade.current;

        h.tick += delta;
        if (h.tick > 0.5 && live.current) {
            h.tick = 0;
            const s = { ...live.current, east: p.east, north: p.north, time: vesselNow().getTime() };
            const reason = staleReason(f.next ?? fan, s);
            const now = performance.now();
            if (reason !== h.reason) { h.reason = reason; h.since = now; }
            if (reason && (reason === 'first' || reason === 'reached' || now - h.since > HOLD_MS)) {
                const beat = (optimalUpwind(s.tws * KN_PER_MS)?.twa ?? 42) * DEG;
                f.next = makeFan(s, (a) => polarSpeedSi(s.tws, a) ?? 0, beat);
                h.reason = null;
            }
        }
        if (f.next) {
            f.value = Math.max(0, f.value - delta / FADE_S);
            if (f.value === 0 || !fan) { setFan(f.next); f.next = null; }
        } else if (fan) f.value = Math.min(1, f.value + delta / FADE_S);

        if (!group.current || !fan) return;
        const e = p.east - fan.east;
        const n = p.north - fan.north;
        group.current.position.set(-e * scale, -n * scale, 0);
        const u = material.uniforms;
        u.uOpacity.value = f.value;
        u.uBoat.value.set(e, n);
        u.uCourse.value.set(Math.sin(fan.course), Math.cos(fan.course));
    });

    // The countdown on the labels
    useEffect(() => {
        const id = setInterval(() => setClock((c) => c + 1), 5000);
        return () => clearInterval(id);
    }, []);
    const labels = useMemo(() => {
        if (!fan) return [];
        const done = progress(fan, boat.current); // eslint-disable-line react-hooks/refs
        return MINUTES.map((min) => {
            const p = pointAhead(fan, min * 60);
            const left = fan.speed > 0 ? Math.max(0, min * 60 - done / fan.speed) : 0;
            return {
                min, position: [p.east * scale, p.north * scale, 1],
                left: Math.round(left / 60),
                at: fan.moving ? new Date(vesselNow().getTime() + left * 1000).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }) : null,
                distance: `${Number(convertDistanceUnit(Math.max(0, fan.speed * min * 60 - done))).toFixed(1)} ${getDistanceUnitLabel()}`,
            };
        });
    }, [fan, clock, scale, i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!geometry) return null;
    return (
        // North-up layer turned into the boat frame; local x east, y north
        <group rotation={[0, heading, 0]} position={[0, y, 0]}>
            <group rotation={[-Math.PI / 2, 0, 0]}>
                <group ref={group}>
                    <mesh geometry={geometry} material={material} renderOrder={4} frustumCulled={false} />
                    <TimeLabels items={labels} t={t} />
                </group>
            </group>
        </group>
    );
};

/** A label on the way ahead; the nearest wins where two would overlap */
const TimeLabel = ({ it, rank, t }) => {
    const ref = useRef(null);
    useHudClearance(ref);
    return (
        <div ref={ref} data-rank={rank}
            className="ml-3 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-caption tabular-nums" style={{ color: '#fff', background: 'rgba(10, 16, 22, 0.72)' }}>
            <span className="font-semibold">{t('timeFan.minutes', { count: it.left })}</span>
            <span className="opacity-80">{it.at && ` · ${it.at}`} · {it.distance}</span>
        </div>
    );
};

const TimeLabels = ({ items, t }) => items.map((it, i) => (
    <Html key={it.min} position={it.position} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <TimeLabel it={it} rank={20 + i} t={t} />
    </Html>
));

export default PolarProjection;
