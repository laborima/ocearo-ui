'use client';
import { useEffect, useState } from 'react';
import signalKService from '../services/SignalKService';
import { tideHeightsFrom } from '../utils/TideHeights';

const REFRESH_MS = 10 * 60 * 1000;
const NONE = [];

/** Last answer, shared by the displays that show the tide at the same time */
let last = { at: 0, request: Promise.resolve(NONE) };

const load = () => {
    if (Date.now() - last.at >= REFRESH_MS) {
        last = {
            at: Date.now(),
            request: signalKService.getTideResource().then(tideHeightsFrom).catch(() => NONE),
        };
    }
    return last.request;
};

/** Heights computed by the tides plugin (see utils/TideHeights), empty without */
const useTideHeights = () => {
    const [heights, setHeights] = useState(NONE);
    useEffect(() => {
        let mounted = true;
        const refresh = () => load().then((next) => { if (mounted) setHeights(next); });
        refresh();
        const timer = setInterval(refresh, REFRESH_MS);
        return () => { mounted = false; clearInterval(timer); };
    }, []);
    return heights;
};

export default useTideHeights;
