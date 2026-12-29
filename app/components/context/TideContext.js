/**
 * TideContext - Centralized tide data management
 *
 * This context provides:
 * - Tide data from SignalK tides plugin (environment.tide.* paths)
 * - Fallback to local JSON files when the plugin is unavailable
 * - Current tide height between the two turns around now
 */

import React, { createContext, useState, useEffect, useContext, useCallback, useRef, useMemo } from 'react';
import signalKService from '../services/SignalKService';
import { useOcearoContext } from './OcearoContext';
import { useSignalKPath, useSignalKPaths } from '../hooks/useSignalK';
import { useVesselClock, vesselNow } from '../utils/VesselClock';
import { localTidesApply, tableMonths, tideFromTables } from '../utils/LocalTides';

const TideContext = createContext();

/**
 * Tide data refresh interval (10 minutes)
 */
const TIDE_REFRESH_INTERVAL = 10 * 60 * 1000;

/**
 * Initial delay before first tide fetch (3 seconds)
 */
const INITIAL_FETCH_DELAY = 3000;

/**
 * SignalK paths for tide data
 */
const TIDE_PATHS = [
    'environment.tide.heightNow',
    'environment.tide.heightHigh',
    'environment.tide.heightLow',
    'environment.tide.timeLow',
    'environment.tide.timeHigh',
    // French tidal coefficient: published under either name, by plugin
    'environment.tide.coefficient',
    'environment.tide.coeffNow'
];

/** Tables already read, by month: they never change */
const tables = new Map();

/** Tables of a month next to the app (tides/larochelle/MM_YYYY.json), {} without */
const loadMonth = async (month) => {
    if (!tables.has(month)) {
        // Relative: Signal K serves the app under /ocearo-ui/, not at the root
        const response = await fetch(`./tides/larochelle/${month}.json`);
        if (!response.ok) return {};
        tables.set(month, await response.json());
    }
    return tables.get(month);
};

/**
 * Tide from the local tables (fallback when the SignalK plugin is unavailable),
 * only used near La Rochelle (localTidesApply). Nothing is shown rather than an
 * old height when they do not say.
 *
 * @param {Function} updateSignalKData - Callback to inject tide values into the SignalK data store
 */
const fetchLocalTideData = async (updateSignalKData) => {
    // Vessel time, not system time: the tables are named after the month
    const now = vesselNow();
    let tide = null;
    try {
        const months = await Promise.all(tableMonths(now).map((month) => loadMonth(month).catch(() => ({}))));
        tide = tideFromTables(Object.assign({}, ...months), now);
    } catch (error) {
        console.warn('TideContext: Failed to read the local tide tables:', error.message);
    }
    updateSignalKData(Object.fromEntries(TIDE_PATHS.map((path) => [path, tide?.[path.split('.').pop()] ?? null])));
};

export const TideContextProvider = ({ children }) => {
    const { updateSignalKData } = useOcearoContext();

    // Keeps the shared vessel clock fed from navigation.datetime; the local
    // tide lookup below reads it through vesselNow().
    const { offsetMs: clockOffsetMs } = useVesselClock();

    const skValues = useSignalKPaths(TIDE_PATHS);

    const [tideApiAvailable, setTideApiAvailable] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [lastFetchTime, setLastFetchTime] = useState(null);
    const [source, setSource] = useState(null);

    const refreshIntervalRef = useRef(null);
    const fetchTimeoutRef = useRef(null);

    // Changes only when the boat enters or leaves the waters of the tables
    const position = useSignalKPath('navigation.position');
    const [inLocalWaters, setInLocalWaters] = useState(false);
    const localTides = localTidesApply(position, inLocalWaters);
    if (localTides !== inLocalWaters) setInLocalWaters(localTides);
    const localShownRef = useRef(false);

    /** Tide from the local tables, taken off the screen away from their port */
    const loadLocalTide = useCallback(async () => {
        if (inLocalWaters) {
            setSource('local');
            localShownRef.current = true;
            await fetchLocalTideData(updateSignalKData);
        } else {
            setSource(null);
            if (localShownRef.current) {
                updateSignalKData(Object.fromEntries(TIDE_PATHS.map((path) => [path, null])));
            }
            localShownRef.current = false;
        }
        setLastFetchTime(new Date());
    }, [inLocalWaters, updateSignalKData]);

    /**
     * Fetch tide data from SignalK REST API and inject into data store.
     * This ensures tide data is available immediately, not just via WebSocket.
     */
    const fetchTideData = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const isAvailable = await signalKService.checkTideApiAvailability();
            setTideApiAvailable(isAvailable);

            if (isAvailable) {
                setSource('signalk');
                localShownRef.current = false;
                // Fetch tide data via REST API and inject into SignalK data store
                const tideApiData = await signalKService.getTideData();
                if (tideApiData) {
                    const updates = {};
                    if (tideApiData.heightNow?.value !== undefined) {
                        updates['environment.tide.heightNow'] = tideApiData.heightNow.value;
                    }
                    if (tideApiData.heightHigh?.value !== undefined) {
                        updates['environment.tide.heightHigh'] = tideApiData.heightHigh.value;
                    }
                    if (tideApiData.heightLow?.value !== undefined) {
                        updates['environment.tide.heightLow'] = tideApiData.heightLow.value;
                    }
                    if (tideApiData.timeLow?.value !== undefined) {
                        updates['environment.tide.timeLow'] = tideApiData.timeLow.value;
                    }
                    if (tideApiData.timeHigh?.value !== undefined) {
                        updates['environment.tide.timeHigh'] = tideApiData.timeHigh.value;
                    }
                    if (tideApiData.coefficient?.value !== undefined) {
                        updates['environment.tide.coefficient'] = tideApiData.coefficient.value;
                    }
                    if (tideApiData.coeffNow?.value !== undefined) {
                        updates['environment.tide.coeffNow'] = tideApiData.coeffNow.value;
                    }
                    if (Object.keys(updates).length > 0) {
                        updateSignalKData(updates);
                    }
                }
                setLastFetchTime(new Date());
            } else {
                await loadLocalTide();
            }
        } catch (err) {
            console.warn('TideContext: Failed to fetch tide data:', err.message);
            setError(err.message);
            try {
                await loadLocalTide();
            } catch (fallbackErr) {
                console.warn('TideContext: Local fallback also failed:', fallbackErr.message);
            }
        } finally {
            setIsLoading(false);
        }
    }, [loadLocalTide, updateSignalKData]);

    // The GPS reference can land after the first fetch: on a cold Pi the
    // websocket connect plus the first navigation.datetime delta easily exceeds
    // INITIAL_FETCH_DELAY. Without this, a wrong system date would miss the
    // tide file for the whole refresh period — the exact blank widget the
    // vessel clock exists to prevent.
    const clockCorrectedRef = useRef(false);
    useEffect(() => {
        const corrected = clockOffsetMs !== 0;
        if (corrected && !clockCorrectedRef.current) {
            clockCorrectedRef.current = true;
            fetchTideData();
        } else if (!corrected) {
            clockCorrectedRef.current = false;
        }
    }, [clockOffsetMs, fetchTideData]);

    useEffect(() => {
        fetchTimeoutRef.current = setTimeout(() => {
            fetchTideData();
        }, INITIAL_FETCH_DELAY);

        refreshIntervalRef.current = setInterval(() => {
            fetchTideData();
        }, TIDE_REFRESH_INTERVAL);

        return () => {
            if (fetchTimeoutRef.current) {
                clearTimeout(fetchTimeoutRef.current);
            }
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
            }
        };
    }, [fetchTideData]);

    const tideData = useMemo(() => ({
        level: skValues['environment.tide.heightNow'],
        high: skValues['environment.tide.heightHigh'],
        low: skValues['environment.tide.heightLow'],
        timeLow: skValues['environment.tide.timeLow'],
        timeHigh: skValues['environment.tide.timeHigh'],
        coefficient: skValues['environment.tide.coefficient'] ?? skValues['environment.tide.coeffNow']
    }), [skValues]);

    const contextValue = useMemo(() => ({
        tideData,
        tideApiAvailable,
        source,
        isLoading,
        error,
        lastFetchTime,
        fetchTideData
    }), [tideData, tideApiAvailable, source, isLoading, error, lastFetchTime, fetchTideData]);

    return (
        <TideContext.Provider value={contextValue}>
            {children}
        </TideContext.Provider>
    );
};

/**
 * Hook to access tide context
 * @returns {Object} Tide context value
 */
export const useTide = () => {
    const context = useContext(TideContext);
    if (!context) {
        throw new Error('useTide must be used within a TideContextProvider');
    }
    return context;
};

export default TideContext;
