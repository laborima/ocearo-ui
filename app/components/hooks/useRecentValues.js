'use client';
import { useEffect, useRef, useState } from 'react';
import signalKService from '../services/SignalKService';
import configService from '../settings/ConfigService';
import { WINDOW_MS, SAMPLE_MS, addRecent, seedRecent } from './recentValues';

/**
 * The last ten minutes of a value, for a curve: sampled here every 5 s and,
 * when the server keeps a history (History API), filled from it at once
 * instead of starting empty.
 *
 * @param {number} value - now
 * @param {string|null} path - Signal K path it comes from
 * @returns {Array<{t, v}>} oldest first
 */
const useRecentValues = (value, path) => {
    const latest = useRef(value);
    const [recent, setRecent] = useState([]);

    useEffect(() => { latest.current = value; }, [value]);
    useEffect(() => {
        const timer = setInterval(() => {
            if (Number.isFinite(latest.current)) setRecent((prev) => addRecent(prev, latest.current, Date.now()));
        }, SAMPLE_MS);
        return () => clearInterval(timer);
    }, []);

    const seeded = useRef(false);
    useEffect(() => {
        // Demo values have no history on the server
        if (!path || seeded.current || configService.get('debugMode')) return;
        seeded.current = true;
        signalKService.getHistoryValues({
            paths: [path], duration: `PT${WINDOW_MS / 1000}S`, resolution: `${SAMPLE_MS / 1000}s`,
        }).then((rows) => setRecent((prev) => seedRecent(prev, rows, Date.now())));
    }, [path]);

    return recent;
};

export default useRecentValues;
