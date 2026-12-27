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
import { tideShare } from '../utils/Tide';
import { localTidesApply } from '../utils/LocalTides';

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
    'environment.tide.coeffNow'
];

/**
 * Tide height now, on a cosine between the high and the low water around now.
 *
 * @param {number} highTideHeight - Water height at high tide in meters
 * @param {number} lowTideHeight - Water height at low tide in meters
 * @param {string} currentTime - Current time in 24-hour format (HH:MM)
 * @param {string} highTideTime - Time of high tide in 24-hour format (HH:MM)
 * @param {string} lowTideTime - Time of low tide in 24-hour format (HH:MM)
 * @returns {number} Estimated tide height at the current time in meters
 */
export const tideHeightBetweenTurns = (highTideHeight, lowTideHeight, currentTime, highTideTime, lowTideTime) => {
    if (!currentTime || !highTideTime || !lowTideTime ||
        !/^\d{1,2}:\d{2}$/.test(currentTime) ||
        !/^\d{1,2}:\d{2}$/.test(highTideTime) ||
        !/^\d{1,2}:\d{2}$/.test(lowTideTime)) {
        console.error('Invalid time format provided to tideHeightBetweenTurns');
        return (highTideHeight + lowTideHeight) / 2;
    }

    const convertTimeToMinutes = (timeString) => {
        const [hours, minutes] = timeString.split(':').map(Number);
        return hours * 60 + minutes;
    };

    const highTideMinutes = convertTimeToMinutes(highTideTime);
    const lowTideMinutes = convertTimeToMinutes(lowTideTime);
    const currentMinutes = convertTimeToMinutes(currentTime);

    let isRising = false;
    let startHeight, endHeight, startMinutes, endMinutes;

    if (lowTideMinutes <= currentMinutes && currentMinutes <= highTideMinutes) {
        isRising = true;
        startHeight = lowTideHeight;
        endHeight = highTideHeight;
        startMinutes = lowTideMinutes;
        endMinutes = highTideMinutes;
    } else {
        startHeight = highTideHeight;
        endHeight = lowTideHeight;
        startMinutes = highTideMinutes;
        endMinutes = lowTideMinutes + (lowTideMinutes < highTideMinutes ? 1440 : 0);
    }

    const tideCycleDuration = Math.abs(endMinutes - startMinutes);
    const tideChange = Math.abs(endHeight - startHeight);

    let elapsedTime = currentMinutes - startMinutes;
    if (elapsedTime < 0) elapsedTime += 1440;

    // The same curve as the tide panel
    const heightChange = tideChange * tideShare(elapsedTime / tideCycleDuration);

    return isRising ? startHeight + heightChange : startHeight - heightChange;
};

/**
 * Fetch tide data from local JSON files (fallback when SignalK plugin is unavailable).
 * Files are expected at tides/larochelle/MM_YYYY.json next to the app, and
 * only used near La Rochelle (localTidesApply).
 *
 * @param {Function} updateSignalKData - Callback to inject tide values into the SignalK data store
 */
const fetchLocalTideData = async (updateSignalKData) => {
    try {
        // Vessel time, not system time: the tide file is named after the
        // month and then indexed by today's date, so a clock that is a few
        // days off returns no tide at all rather than a wrong one.
        const date = vesselNow();
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        // Relative: Signal K serves the app under /ocearo-ui/, not at the root
        const filePath = `./tides/larochelle/${month}_${year}.json`;

        const response = await fetch(filePath);
        if (!response.ok) {
            console.warn('TideContext: No local tide data found');
            return;
        }

        const tideData = await response.json();
        const today = date.toISOString().split('T')[0];
        if (!tideData[today]) return;

        const now = vesselNow();
        const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();

        let lastTide = null;
        let nextTide = null;

        const sortedTides = tideData[today].map(([type, time, height, coef]) => {
            const [hours, minutes] = time.split(':').map(Number);
            return {
                type,
                height: parseFloat(height),
                time,
                timeInMinutes: hours * 60 + minutes,
                coef
            };
        }).sort((a, b) => a.timeInMinutes - b.timeInMinutes);

        for (const tide of sortedTides) {
            if (tide.timeInMinutes <= currentTimeInMinutes) {
                lastTide = tide;
            } else {
                nextTide = tide;
                break;
            }
        }

        if (!lastTide || !nextTide) {
            console.warn('TideContext: Cannot determine tide trend from local data');
            return;
        }

        const isRising = lastTide.type === 'tide.low' && nextTide.type === 'tide.high';

        let closestHighTide, closestLowTide;
        if (isRising) {
            closestHighTide = nextTide.type === 'tide.high' ? nextTide : null;
            closestLowTide = lastTide.type === 'tide.low' ? lastTide : null;
        } else {
            closestHighTide = lastTide.type === 'tide.high' ? lastTide : null;
            closestLowTide = nextTide.type === 'tide.low' ? nextTide : null;
        }

        if (closestHighTide && closestLowTide) {
            const nowTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
            const currentTideHeight = tideHeightBetweenTurns(
                closestHighTide.height,
                closestLowTide.height,
                nowTime,
                closestHighTide.time,
                closestLowTide.time
            );

            updateSignalKData({
                'environment.tide.heightNow': currentTideHeight,
                'environment.tide.heightHigh': closestHighTide.height,
                'environment.tide.heightLow': closestLowTide.height,
                'environment.tide.timeLow': closestLowTide.time,
                'environment.tide.timeHigh': closestHighTide.time,
                'environment.tide.coeffNow': closestHighTide.coef
            });
        } else {
            console.warn('TideContext: Tide data for today is incomplete');
        }
    } catch (error) {
        console.warn('TideContext: Failed to fetch local tide data:', error.message);
    }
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
    const updateSignalKDataRef = useRef(updateSignalKData);
    updateSignalKDataRef.current = updateSignalKData;

    // Changes only when the boat enters or leaves the waters of the tables
    const position = useSignalKPath('navigation.position');
    const [inLocalWaters, setInLocalWaters] = useState(false);
    useEffect(() => { setInLocalWaters((previous) => localTidesApply(position, previous)); }, [position]);
    const localShownRef = useRef(false);

    /** Tide from the local tables, taken off the screen away from their port */
    const loadLocalTide = useCallback(async () => {
        if (inLocalWaters) {
            setSource('local');
            localShownRef.current = true;
            await fetchLocalTideData(updateSignalKDataRef.current);
        } else {
            setSource(null);
            if (localShownRef.current) {
                updateSignalKDataRef.current(Object.fromEntries(TIDE_PATHS.map((path) => [path, null])));
            }
            localShownRef.current = false;
        }
        setLastFetchTime(new Date());
    }, [inLocalWaters]);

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
                    if (tideApiData.coeffNow?.value !== undefined) {
                        updates['environment.tide.coeffNow'] = tideApiData.coeffNow.value;
                    }
                    if (Object.keys(updates).length > 0) {
                        updateSignalKDataRef.current(updates);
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
    }, [loadLocalTide]);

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
        coefficient: skValues['environment.tide.coeffNow']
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
