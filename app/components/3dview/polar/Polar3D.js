import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import useCourseAdvice from '../../hooks/useCourseAdvice';
import useWrites from '../useTextDetail';
import useHudClearance from '../hud/useHudClearance';
import * as THREE from 'three';
import { useTranslation } from 'react-i18next';
import useTheme from '../../theme/useTheme';
import configService from '../../settings/ConfigService';
import { useSignalKPaths } from '../../hooks/useSignalK';
import { KN_PER_MS, polarSpeedSi } from '../../utils/Polar';
import { useBoat } from '../../boat/boatStore';
import { convertDistanceUnit, getDistanceUnitLabel } from '../../utils/UnitConversions';
import { vesselNow } from '../../utils/VesselClock';
import useGroundMotion from '../fsd/useGroundMotion';
import { getViewState, requestCamera, requestRecenter } from '../hud/viewStore';
import usePolarPerformance from '../../hooks/usePolarPerformance';
import Line from '../Line';
import { HOLD_MS, HORIZON_S, MINUTES, STOPPED, fanSize, idealCourse, makeFan, pointAhead, progress, staleReason } from './timeFan';

const DEG = Math.PI / 180;
const RINGS = 40;          // steps in time of the mesh
const FADE_S = 0.7;        // the old curves leave, the new ones come
// High enough to see the diagram whole around the boat
const LOOKOUT = { position: [0, 62, 58], target: [0, 0, 2] };

const PATHS = [
    'environment.wind.speedTrue', 'environment.wind.angleTrueWater', 'environment.wind.directionTrue',
    'navigation.headingTrue', 'navigation.courseOverGroundTrue', 'navigation.speedOverGround',
];

const vertexShader = `
    attribute float aMinutes;
    attribute float aSpeed;     // share of the fastest course's speed
    attribute float aNoGo;
    varying float vMinutes;
    varying float vSpeed;
    varying float vNoGo;
    varying vec2 vGround;       // metres from the fan's origin
    uniform float uScale;
    void main() {
        vMinutes = aMinutes;
        vSpeed = aSpeed;
        vNoGo = aNoGo;
        vGround = position.xy / uScale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;
const fragmentShader = `
    uniform vec3 uSlow;
    uniform vec3 uFair;
    uniform vec3 uFast;
    uniform vec3 uLine;
    uniform vec3 uEdge;
    uniform float uOpacity;
    uniform vec2 uCourse;
    varying float vMinutes;
    varying float vSpeed;
    varying float vNoGo;
    varying vec2 vGround;
    float line(float value, float spacing, float px) {
        float w = fwidth(value);
        float d = abs(fract(value / spacing + 0.5) - 0.5) * spacing;
        return (1.0 - smoothstep(w * (px - 0.5), w * (px + 0.5), d)) * (1.0 - smoothstep(0.12, 0.35, w / spacing));
    }
    void main() {
        // The colour of each course says how fast it is
        vec3 tone = mix(uSlow, uFair, smoothstep(0.45, 0.78, vSpeed));
        tone = mix(tone, uFast, smoothstep(0.78, 0.97, vSpeed));
        // Each five minutes fills towards its curve
        float fill = 0.16 + 0.26 * pow(fract(vMinutes / 5.0 - 1e-4), 1.6);
        // Into the wind: hatched, nothing to gain there
        float hatch = smoothstep(0.35, 0.65, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 11.0) - 0.5) * 2.0);
        fill *= mix(1.0, 0.35 + 0.5 * hatch, vNoGo);
        float five = line(vMinutes, 5.0, 1.3);
        float edge = line(vMinutes, 5.0, 3.0) * 0.5;
        // Where the present course leads
        float across = abs(dot(vGround, vec2(uCourse.y, -uCourse.x)));
        float px = across / max(fwidth(across), 1e-5);
        float ahead = step(0.0, dot(vGround, uCourse));
        float way = (1.0 - smoothstep(0.7, 1.7, px)) * ahead;
        edge = max(edge, (1.0 - smoothstep(2.2, 3.4, px)) * ahead * 0.5);
        float bright = max(five * mix(0.95, 0.45, vNoGo), way);

        vec4 c = vec4(tone, fill);
        c = mix(c, vec4(uEdge, max(c.a, 0.55)), edge);
        c = mix(c, vec4(uLine, 0.95), bright);
        // Clear around the boat, whose compass is there
        c.a *= smoothstep(0.2, 1.4, vMinutes) * (1.0 - smoothstep(20.02, 20.15, vMinutes));
        gl_FragColor = vec4(c.rgb, c.a * uOpacity);
        #include <colorspace_fragment>
    }
`;

/** Fan mesh, x east and y north from its origin, scene units */
const fanGeometry = (fan, scale) => {
    const cols = fan.spokes.length;
    const position = new Float32Array(cols * (RINGS + 1) * 3);
    const minutes = new Float32Array(cols * (RINGS + 1));
    const share = new Float32Array(cols * (RINGS + 1));
    const noGo = new Float32Array(cols * (RINGS + 1));
    const index = [];
    // A hair past the last curve, which would be cut in half
    const top = HORIZON_S * 1.01;
    for (let r = 0; r <= RINGS; r++) {
        const t = r / RINGS * top;
        fan.spokes.forEach(({ course, speed, noGo: against }, i) => {
            const k = r * cols + i;
            position[k * 3] = Math.sin(course) * speed * t * scale;
            position[k * 3 + 1] = Math.cos(course) * speed * t * scale;
            minutes[k] = t / 60;
            share[k] = speed / fan.fastest;
            noGo[k] = against ? 1 : 0;
            if (r && i) index.push(k - cols - 1, k - cols, k - 1, k - 1, k - cols, k);
        });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('aMinutes', new THREE.BufferAttribute(minutes, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(share, 1));
    g.setAttribute('aNoGo', new THREE.BufferAttribute(noGo, 1));
    g.setIndex(index);
    return g;
};

/**
 * The boat's polar laid around it: how far each course would take it in 5,
 * 10, 15 and 20 minutes, coloured from the slowest to the fastest, and the
 * course to steer. Sized to be read whole at any zoom (see fanSize), it joins
 * the chart's own scale when the view is wide enough.
 *
 * It is anchored where it was drawn: the boat sails into it, reaching the
 * first curve after five minutes, and with the boat stopped nothing moves. It
 * is drawn again on that curve, or when the course, the wind or the speed has
 * really changed.
 */
const PolarProjection = ({ y = 0.1, climb = false }) => {
    const { scene, id: themeId } = useTheme();
    const { t, i18n } = useTranslation();
    const v = useSignalKPaths(PATHS);
    const { heading, hasFix, step } = useGroundMotion();
    const scale = configService.get('aisLengthScalingFactor') || 0.7;
    const [fan, setFan] = useState(null);
    const [clock, setClock] = useState(0);
    const { boat: profile, polar } = useBoat();
    // Another polar, or none: the drawn one is not this boat's any more
    const [drawnFrom, setDrawnFrom] = useState(polar);
    if (drawnFrom !== polar) { setDrawnFrom(polar); setFan(null); }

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
        live.current = polar && hasFix && Number.isFinite(tws) && tws > 0.3 && Number.isFinite(twd)
            ? { tws, twd, sog, course: sog >= STOPPED ? v['navigation.courseOverGroundTrue'] ?? hdg : hdg } : null;
    }, [v, heading, hasFix, polar]);

    const group = useRef();
    const rays = useRef();
    const ideal = idealCourse(usePolarPerformance());
    const timesWritten = useWrites('timesAhead');
    const boat = useRef({ east: 0, north: 0 });
    const held = useRef({ reason: null, since: 0, tick: 0 });
    const fade = useRef({ value: 0, next: null });
    useEffect(() => { fade.current.next = null; }, [polar]);

    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uSlow: { value: new THREE.Color() }, uFair: { value: new THREE.Color() }, uFast: { value: new THREE.Color() },
            uLine: { value: new THREE.Color() }, uEdge: { value: new THREE.Color('#081018') },
            uOpacity: { value: 0 }, uScale: { value: scale }, uCourse: { value: new THREE.Vector2(0, 1) },
        },
        vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }), [scale]);
    useEffect(() => () => material.dispose(), [material]);
    useEffect(() => {
        const u = material.uniforms;
        u.uSlow.value.set(scene.wakeBad);
        u.uFair.value.set(scene.wakeFair);
        u.uFast.value.set(scene.wakeGood);
        u.uLine.value.set(themeId === 'night' ? '#ffc4b4' : '#ffffff');
    }, [material, scene, themeId]);
    const geometry = useMemo(() => (fan ? fanGeometry(fan, scale) : null), [fan, scale]);
    useEffect(() => () => geometry?.dispose(), [geometry]);

    useFrame(({ camera }, delta) => {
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
            if (reason && (reason === 'first' || reason === 'reached' || reason === 'moved' || now - h.since > HOLD_MS)) {
                const beat = (polar?.upwind(s.tws * KN_PER_MS)?.twa ?? 42) * DEG;
                f.next = makeFan(s, (a) => polarSpeedSi(polar, s.tws, a) ?? 0, beat);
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
        const reach = fan.fastest * HORIZON_S * scale;
        const size = fanSize(reach, camera.position.length());
        group.current.scale.set(size, size, 1);
        group.current.position.set(-e * scale * size, -n * scale * size, 0);
        rays.current?.scale.setScalar(reach * size);
        const u = material.uniforms;
        u.uOpacity.value = f.value;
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
                min, position: [p.east * scale, p.north * scale, 0.5],
                left: Math.round(left / 60),
                last: min === MINUTES[MINUTES.length - 1],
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
                    {timesWritten && <TimeLabels items={labels} t={t} left={(ideal?.turn ?? -1) > 0} />}
                </group>
            </group>
            <group ref={rays}>{ideal && <IdealCourse {...ideal} estimated={!!profile?.polar?.estimated} color={scene.target} t={t} />}</group>
        </group>
    );
};

const degrees = (rad) => `${String(Math.round(rad / DEG + 720) % 360).padStart(3, '0')}°`;
/** Within this the boat is on it */
const ON_COURSE = 3 * DEG;

/** Pixels kept between the label and the side of the view */
const LABEL_MARGIN = 8;
const labelPoint = new THREE.Vector3();

/** The course to steer: a ray from the boat past the last curve, and the turn to make */
const IdealCourse = ({ heading, turn, kind, estimated, color, t }) => {
    const ref = useRef(null);
    useHudClearance(ref);
    const end = [Math.sin(heading) * 1.1, 0.002, -Math.cos(heading) * 1.1];
    const from = [end[0] * 0.18, 0.002, end[2] * 0.18];
    const there = Math.abs(turn) < ON_COURSE;
    // The full view says it twice; otherwise the advice panel is enough where there is one
    const advice = useCourseAdvice();
    const everything = useWrites('timesAhead');
    const written = useWrites('idealCourse') && (everything || !advice);
    // The ray may end past the side of a narrow view: the label, centred on it, stays whole
    const place = useCallback((anchor, camera, size) => {
        labelPoint.setFromMatrixPosition(anchor.matrixWorld).project(camera);
        const x = (labelPoint.x + 1) * size.width / 2;
        const side = (ref.current?.offsetWidth ?? 0) / 2 + LABEL_MARGIN;
        return [size.width > side * 2 ? Math.min(Math.max(x, side), size.width - side) : x, (1 - labelPoint.y) * size.height / 2];
    }, []);
    return (
        <>
            <Line points={[from, end]} color="#081018" lineWidth={7} transparent opacity={0.5} depthWrite={false} renderOrder={6} />
            <Line points={[from, end]} color={color} lineWidth={4} transparent depthWrite={false} renderOrder={7} />
            {written && <Html position={end} calculatePosition={place} zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
                <div ref={ref} data-rank="10" className="-translate-x-1/2 -translate-y-full whitespace-nowrap px-2.5 py-1 rounded-md text-center tabular-nums"
                    style={{ color: '#111418', background: color }}>
                    <div className="text-label font-bold leading-tight">{t('timeFan.ideal')} {degrees(heading)}</div>
                    <div className="text-caption leading-tight">
                        {there ? t('timeFan.onCourse') : t(turn > 0 ? 'timeFan.toStarboard' : 'timeFan.toPort', { deg: Math.round(Math.abs(turn) / DEG) })} · {t(`timeFan.${kind}`)}{estimated && ` · ${t('boat.estimated')}`}
                    </div>
                </div>
            </Html>}
        </>
    );
};

/** A label on the way ahead; the nearest wins where two would overlap */
const TimeLabel = ({ it, rank, t, left }) => {
    const ref = useRef(null);
    useHudClearance(ref);
    return (
        <div ref={ref} data-rank={rank}
            className={`${left ? '-translate-x-full -ml-3' : 'ml-3'} -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-caption tabular-nums`} style={{ color: '#fff', background: 'rgba(10, 16, 22, 0.72)' }}>
            <span className="font-semibold">{t('timeFan.minutes', { count: it.left })}</span>
            <span className="opacity-80"> · {it.distance}{it.last && it.at && ` · ${it.at}`}</span>
        </div>
    );
};

/** On the side of the course away from the best one */
const TimeLabels = ({ items, t, left }) => items.map((it, i) => (
    <Html key={it.min} position={it.position} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <TimeLabel it={it} rank={20 + i} t={t} left={left} />
    </Html>
));

export default PolarProjection;
