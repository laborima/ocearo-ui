'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { useSignalKPaths } from './useSignalK';
import { getForecastHour, getSeries, subscribeForecast, subscribeSeries } from '../3dview/meteo/forecastStore';
import { windOnBoard } from '../utils/ApparentWind';

const PATHS = ['navigation.headingTrue', 'navigation.courseOverGroundTrue', 'navigation.speedThroughWater', 'navigation.speedOverGround'];
const NOW = () => 0;
const NONE = {};
const none = () => NONE;

/**
 * Wind on the sails at the hour of the forecast slider, on the present heading
 * and at the present speed. Null on "now", or without a forecast.
 *
 * @returns {null|{ tws, twa, aws, awa }}  see windOnBoard
 */
const useForecastSailWind = () => {
    const hour = useSyncExternalStore(subscribeForecast, getForecastHour, NOW);
    const { wind } = useSyncExternalStore(subscribeSeries, getSeries, none);
    const v = useSignalKPaths(PATHS);
    const heading = v['navigation.headingTrue'] ?? v['navigation.courseOverGroundTrue'];
    const speed = v['navigation.speedThroughWater'] ?? v['navigation.speedOverGround'] ?? 0;
    const tws = wind?.values[hour];
    const twd = wind?.from?.[hour];
    return useMemo(() => (hour > 0 && [tws, twd, heading].every(Number.isFinite) ? windOnBoard(tws, twd, heading, speed) : null),
        [hour, tws, twd, heading, speed]);
};

export default useForecastSailWind;
