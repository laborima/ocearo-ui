'use client';
import { useMemo } from 'react';
import { useSignalKPaths } from './useSignalK';
import usePolarPerformance from './usePolarPerformance';
import { wrapPi, optimalUpwind, optimalDownwind } from '../utils/Polar';
import { coursePaths, courseValue } from '../utils/coursePaths';
import useForecastWind from './useForecastWind';

const KN_PER_MS = 1.943844;

const PATHS = [
    ...coursePaths('bearingTrue', 'distance'),
];

/**
 * Best headings of both tacks from the polar, upwind or downwind, and the
 * next waypoint when there is one (see tackingRoutes).
 *
 * Frame: East/North metres, our boat at the origin.
 *
 * @returns {null|{
 *   waypoint: null|{x, y}, upwind: boolean,
 *   port: {heading}, starboard: {heading},
 *   onTack: 'port'|'starboard', speed: number,   // polar speed on them, m/s
 *   forecastWind: boolean,                       // no wind measured on board
 * }}
 */
const useLaylines = () => {
    const v = useSignalKPaths(PATHS);
    const perf = usePolarPerformance();
    const forecast = useForecastWind();

    return useMemo(() => {
        const bearing = courseValue(v, 'bearingTrue');
        const distance = courseValue(v, 'distance');
        const { heading } = perf;
        // A dead anemometer reads 0 kn: lay the lines on the forecast wind
        // then, and say so, rather than drawing nothing
        const measured = Number.isFinite(perf.tws) && perf.tws > 0 && Number.isFinite(perf.twd);
        const forecastWind = !measured && forecast !== null;
        const twd = measured ? perf.twd : forecast?.twd;
        const tws = measured ? perf.tws : forecast?.tws;
        const twa = measured ? perf.twa : (Number.isFinite(heading) && Number.isFinite(twd) ? wrapPi(twd - heading) : undefined);
        if (![twd, tws].every(Number.isFinite) || tws <= 0) return null;

        const waypoint = [bearing, distance].every(Number.isFinite)
            ? { x: distance * Math.sin(bearing), y: distance * Math.cos(bearing) } : null;
        // Waypoint upwind when it lies within 90° of where the wind comes from;
        // without one, the boat's own point of sail
        const windAngle = waypoint ? wrapPi(twd - bearing) : twa ?? 0;
        const upwind = Math.abs(windAngle) < Math.PI / 2;
        const optimal = upwind ? optimalUpwind(tws * KN_PER_MS) : optimalDownwind(tws * KN_PER_MS);
        const angle = optimal.twa * Math.PI / 180;

        // Starboard tack: wind on the starboard side, TWA > 0, heading = TWD - angle
        const starboard = { heading: wrapPi(twd - angle) };
        const port = { heading: wrapPi(twd + angle) };

        const onTack = (twa ?? 0) >= 0 ? 'starboard' : 'port';
        return { waypoint, upwind, port, starboard, onTack, speed: optimal.speed / KN_PER_MS, forecastWind };
    }, [v, perf, forecast]);
};

export default useLaylines;
