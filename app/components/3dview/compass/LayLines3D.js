import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import Line from '../Line';
import useTheme from '../../theme/useTheme';
import useLaylines from '../../hooks/useLaylines';
import useOwnTrack from '../fsd/useOwnTrack';
import useHudClearance from '../hud/useHudClearance';
import useWrites from '../useTextDetail';
import configService from '../../settings/ConfigService';
import { convertDistanceUnit, getDistanceUnitLabel } from '../../utils/UnitConversions';
import { tackingRoutes } from './tacking';

// Without a waypoint, the length of the two headings: this share of the
// distance to the camera, so they reach across the view at any zoom
const REACH = 0.9;
const MIN_REACH = 40;
// Where on it its name is, near enough to be in view abeam
const NAME_AT = 0.38;

const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return null;
    const m = Math.round(seconds / 60);
    return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
};
const degrees = (rad) => `${String(Math.round(rad * 180 / Math.PI + 720) % 360).padStart(3, '0')}°`;

const Label = ({ position, color, rank, children }) => {
    const ref = useRef(null);
    useHudClearance(ref);
    if (!useWrites('laylines')) return null;
    return (
        <Html position={position} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <div ref={ref} data-rank={rank} className="ml-2 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-caption font-semibold tabular-nums"
                style={{ color: '#fff', background: 'rgba(10, 16, 22, 0.78)', borderLeft: `3px solid ${color}` }}>
                {children}
            </div>
        </Html>
    );
};

/** A line readable on any sea: its colour over a dark edge */
const Leg = ({ from, to, color, width = 3, opacity = 1, dashed = false }) => (
    <>
        <Line points={[from, to]} color="#0a1016" lineWidth={width + 2.5} transparent opacity={opacity * 0.45} depthWrite={false} renderOrder={5} />
        <Line points={[from, to]} color={color} lineWidth={width} transparent opacity={opacity} depthWrite={false} renderOrder={6}
            dashed={dashed} dashSize={4} gapSize={3} />
    </>
);

/** Both tacks' best headings from the bow, reaching across the view */
const FromTheBow = ({ headings }) => {
    const group = useRef();
    useFrame(({ camera }) => { group.current?.scale.setScalar(Math.max(MIN_REACH, camera.position.length() * REACH)); });
    return (
        <group ref={group}>
            {headings.map(({ key, heading, color, text }) => {
                const end = [Math.sin(heading), 0, -Math.cos(heading)];
                return (
                    <React.Fragment key={key}>
                        <Leg from={[0, 0, 0]} to={end} color={color} />
                        <Label position={end.map((x) => x * NAME_AT)} color={color} rank={12}>{text}</Label>
                    </React.Fragment>
                );
            })}
        </group>
    );
};

/**
 * Laylines, from the polar's best angles upwind or downwind. To a waypoint
 * that cannot be laid directly: the two routes, one turn each, the one on the
 * present tack drawn full with the distance and time to the turn, and the
 * other dashed. Without a waypoint: the best heading of each tack.
 */
const LayLines3D = ({ y = 0.15 }) => {
    const { t } = useTranslation();
    const { scene } = useTheme();
    const { heading } = useOwnTrack();
    const laylines = useLaylines();
    const scale = configService.get('aisLengthScalingFactor') || 0.7;

    if (!laylines) return null;
    const { waypoint, port, starboard, upwind, onTack, speed, forecastWind, estimated } = laylines;
    const color = { port: scene.laylinePort, starboard: scene.laylineStarboard };
    const routes = waypoint ? tackingRoutes(waypoint, port.heading, starboard.heading) : null;
    const note = `${forecastWind ? ` · ${t('laylines.forecastWind')}` : ''}${estimated ? ` · ${t('boat.estimated')}` : ''}`;
    const at = (p) => [p.x * scale, 0, -p.y * scale];

    return (
        <group rotation={[0, heading, 0]} position={[0, y, 0]}>
            {routes ? routes.map(({ first, corner, legs }) => {
                const mine = first === onTack;
                const second = first === 'port' ? 'starboard' : 'port';
                const time = formatTime(speed > 0.2 ? legs[0] / speed : NaN);
                return (
                    <React.Fragment key={first}>
                        <Leg from={[0, 0, 0]} to={at(corner)} color={color[first]} width={mine ? 4 : 2.5} opacity={mine ? 1 : 0.55} dashed={!mine} />
                        <Leg from={at(corner)} to={at(waypoint)} color={color[second]} width={mine ? 4 : 2.5} opacity={mine ? 1 : 0.55} dashed={!mine} />
                        <Label position={at(corner)} color={color[second]} rank={mine ? 11 : 13}>
                            {upwind ? t('laylines.tack') : t('laylines.gybe')} · {convertDistanceUnit(legs[0])} {getDistanceUnitLabel()}{time && ` · ${time}`}{note}
                        </Label>
                    </React.Fragment>
                );
            }) : !waypoint && (
                <FromTheBow headings={['port', 'starboard'].map((key) => ({
                    key, heading: laylines[key].heading, color: color[key], text: `${t(`laylines.${key}`)} ${degrees(laylines[key].heading)}${note}`,
                }))} />
            )}
        </group>
    );
};

export default LayLines3D;
