/**
 * WeatherContext - Centralized weather data management
 * 
 * This context provides:
 * - Weather forecast data from SignalK Weather API
 * - Current weather observations
 * - Fallback data for widgets when sensor data is unavailable
 */

import React, { createContext, useState, useEffect, useContext, useCallback, useRef, useMemo } from 'react';
import signalKService from '../services/SignalKService';
import { useSignalKPath, useSignalKPaths } from '../hooks/useSignalK';
import { finite, knotsToMs, degToRad } from '../utils/UnitConversions';
import { forecastAt } from '../utils/forecast';
import { vesselNow } from '../utils/VesselClock';

const WeatherContext = createContext();

/**
 * Weather data refresh interval (30 minutes)
 */
const WEATHER_REFRESH_INTERVAL = 30 * 60 * 1000;

/**
 * Initial delay before first weather fetch (5 seconds)
 * Allows time for position data to be available
 */
const INITIAL_FETCH_DELAY = 5000;

/**
 * Max rate at which sensor readings are republished to consumers
 */
const SENSOR_PUBLISH_INTERVAL = 2000;

export const WeatherContextProvider = ({ children }) => {
    // Subscribe to position separately — only used for forecast fetch trigger
    const position = useSignalKPath('navigation.position');

    // Subscribe to weather sensor paths
    const weatherSensorPaths = useMemo(() => [
        'environment.outside.temperature',
        'environment.outside.relativeHumidity',
        'environment.outside.pressure',
        'environment.wind.speedTrue',
        'environment.wind.directionTrue',
        'environment.wind.gust'
    ], []);

    const liveSensorValues = useSignalKPaths(weatherSensorPaths);

    // Wind can update several times per second; republishing the context on
    // each tick re-rendered every consumer (including the 3D ocean). Weather
    // readers are fine with a 2 s cadence.
    const [sensorValues, setSensorValues] = useState(liveSensorValues);
    const latestSensorsRef = useRef(liveSensorValues);
    const sensorTimerRef = useRef(null);
    useEffect(() => {
        latestSensorsRef.current = liveSensorValues;
        if (sensorTimerRef.current) return;
        sensorTimerRef.current = setTimeout(() => {
            sensorTimerRef.current = null;
            setSensorValues(latestSensorsRef.current);
        }, SENSOR_PUBLISH_INTERVAL);
    }, [liveSensorValues]);
    useEffect(() => () => clearTimeout(sensorTimerRef.current), []);
    
    // Weather forecast state
    const [forecasts, setForecasts] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [weatherApiAvailable, setWeatherApiAvailable] = useState(null);
    const [lastFetchTime, setLastFetchTime] = useState(null);
    
    // Refs for cleanup and stable position access
    const fetchTimeoutRef = useRef(null);
    const refreshIntervalRef = useRef(null);
    const positionRef = useRef(position);
    useEffect(() => { positionRef.current = position; }, [position]);
    const hasFetchedRef = useRef(false);
    const hasPosition = Number.isFinite(position?.latitude) && Number.isFinite(position?.longitude);

    /**
     * Fetch weather forecast from SignalK Weather API
     */
    const fetchWeatherForecast = useCallback(async () => {
        const pos = positionRef.current;

        if (!Number.isFinite(pos?.latitude) || !Number.isFinite(pos?.longitude)) {
            return;
        }
        hasFetchedRef.current = true;

        setIsLoading(true);
        setError(null);

        try {
            let isAvailable = signalKService.isWeatherApiAvailable();
            if (isAvailable === null) {
                isAvailable = await signalKService.checkWeatherApiAvailability();
            }
            setWeatherApiAvailable(isAvailable);

            if (!isAvailable) {
                setError('Weather API not available on SignalK server');
                return;
            }

            const rawForecast = await signalKService.getWeatherForecast(
                pos.latitude,
                pos.longitude
            );

            const parsedForecasts = signalKService.parseWeatherForecast(rawForecast);
            setForecasts(parsedForecasts);
            setLastFetchTime(new Date());
        } catch (err) {
            if (err.message && err.message.includes('400')) {
                console.warn('WeatherContext: Weather forecast not supported by this server');
                setWeatherApiAvailable(false);
            } else {
                console.warn('WeatherContext: Failed to fetch forecast:', err.message);
            }
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Get weather data for a specific time offset (hours from now)
     * @param {number} hoursFromNow - Hours from current time
     * @returns {Object|null} Forecast data for that time
     */
    const getForecastForTime = useCallback((hoursFromNow) => {
        if (!forecasts || forecasts.length === 0) {
            return null;
        }
        const index = Math.min(Math.floor(hoursFromNow), forecasts.length - 1);
        return forecasts[index] || null;
    }, [forecasts]);

    /**
     * Get current weather data with per-field merge (sensor first, then forecast fallback).
     * Returns values in SignalK raw units (Kelvin, ratio, Pa, m/s, radians).
     * @returns {Object} Current weather data
     */
    const getCurrentWeather = useCallback(() => {
        const currentForecast = forecastAt(forecasts, vesselNow());

        // Per-field merge: sensor value first, then forecast fallback
        // Forecast values need conversion back to SignalK units
        const temperature = sensorValues['environment.outside.temperature']
            ?? (currentForecast?.temperature != null ? currentForecast.temperature + 273.15 : null);
        const humidity = sensorValues['environment.outside.relativeHumidity']
            ?? (currentForecast?.humidity ?? null);
        const pressure = sensorValues['environment.outside.pressure']
            ?? (currentForecast?.pressure ?? null);
        const windSpeed = finite(sensorValues['environment.wind.speedTrue'])
            ?? finite(knotsToMs(currentForecast?.wind?.speed));
        const windDirection = finite(sensorValues['environment.wind.directionTrue'])
            ?? finite(degToRad(currentForecast?.wind?.direction));

        const hasAny = temperature !== null || humidity !== null || pressure !== null || windSpeed !== null;
        const hasSensor = Object.values(sensorValues).some(v => finite(v) !== null);

        // Cloud cover normalized to 0-1 (sources report either ratio or percent)
        const rawClouds = currentForecast?.clouds;
        const cloudCover = rawClouds != null ? (rawClouds > 1 ? rawClouds / 100 : rawClouds) : null;

        return {
            source: hasAny ? (hasSensor ? 'sensors' : 'forecast') : null,
            temperature,
            humidity,
            pressure,
            windSpeed,
            windDirection,
            cloudCover,
            rain: currentForecast?.rain ?? null, // mm
            description: currentForecast?.description || null
        };
    }, [sensorValues, forecasts]);

    /**
     * Get wind data with per-field fallback to forecast
     * @returns {Object} Wind data in SignalK units (m/s, radians)
     */
    const getWindData = useCallback(() => {
        const currentForecast = forecastAt(forecasts, vesselNow());

        const speed = finite(sensorValues['environment.wind.speedTrue'])
            ?? finite(knotsToMs(currentForecast?.wind?.speed));
        const direction = finite(sensorValues['environment.wind.directionTrue'])
            ?? finite(degToRad(currentForecast?.wind?.direction));
        const gust = finite(sensorValues['environment.wind.gust'])
            ?? finite(knotsToMs(currentForecast?.wind?.gust));

        const hasSensor = finite(sensorValues['environment.wind.speedTrue']) !== null
            || finite(sensorValues['environment.wind.directionTrue']) !== null;

        return {
            source: (speed !== null || direction !== null) ? (hasSensor ? 'sensors' : 'forecast') : null,
            speed,
            direction,
            gust
        };
    }, [sensorValues, forecasts]);

    // Initialize weather data fetch — stable callback, no re-trigger on sensor changes
    useEffect(() => {
        fetchTimeoutRef.current = setTimeout(() => {
            fetchWeatherForecast();
        }, INITIAL_FETCH_DELAY);

        refreshIntervalRef.current = setInterval(() => {
            fetchWeatherForecast();
        }, WEATHER_REFRESH_INTERVAL);

        return () => {
            if (fetchTimeoutRef.current) {
                clearTimeout(fetchTimeoutRef.current);
            }
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
            }
        };
    }, [fetchWeatherForecast]);

    // GPS fixes often take longer than INITIAL_FETCH_DELAY after boot: fetch as
    // soon as a position appears instead of waiting for the 30 min refresh
    useEffect(() => {
        if (hasPosition && !hasFetchedRef.current) fetchWeatherForecast();
    }, [hasPosition, fetchWeatherForecast]);

    const contextValue = useMemo(() => ({
        forecasts,
        isLoading,
        error,
        weatherApiAvailable,
        lastFetchTime,
        fetchWeatherForecast,
        getForecastForTime,
        getCurrentWeather,
        getWindData
    }), [forecasts, isLoading, error, weatherApiAvailable, lastFetchTime,
         fetchWeatherForecast, getForecastForTime, getCurrentWeather, getWindData]);

    return (
        <WeatherContext.Provider value={contextValue}>
            {children}
        </WeatherContext.Provider>
    );
};

/**
 * Hook to access weather context
 * @returns {Object} Weather context value
 */
export const useWeather = () => {
    const context = useContext(WeatherContext);
    if (!context) {
        throw new Error('useWeather must be used within a WeatherContextProvider');
    }
    return context;
};

export default WeatherContext;
