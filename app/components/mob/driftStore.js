'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useSignalKPaths } from '../hooks/useSignalK';
import { vesselNow } from '../utils/VesselClock';
import { vesselTimeOf } from '../utils/ServerClock';
import { advanceDrift } from './mobDrift';

/**
 * Drift of each person overboard, added up every second whatever the view on
 * screen, and kept across a reload of the display.
 */

const STORAGE_KEY = 'ocearoMobDrift';
const PATHS = ['environment.current', 'environment.wind.speedTrue', 'environment.wind.directionTrue'];
const NONE = {};

let tracks = null;
const listeners = new Set();

const load = () => {
    if (tracks) return tracks;
    try {
        tracks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || NONE;
    } catch {
        tracks = NONE;
    }
    return tracks;
};

const save = (next) => {
    tracks = next;
    try {
        if (Object.keys(next).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        else localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Storage full or refused: the drift goes on in memory
    }
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

// The bare path of older senders is used again for the next alarm: the time
// of the alarm tells them apart
const keyOf = (mob) => `${mob.path}@${mob.createdAt ?? ''}`;

/** Adds up the drift; to be mounted once, as long as an alarm is active */
export const useMobDriftRecorder = (mobs) => {
    const values = useSignalKPaths(PATHS);
    const latest = useRef({ mobs, values });
    useEffect(() => { latest.current = { mobs, values }; });

    useEffect(() => {
        const step = () => {
            const { mobs: active, values: v } = latest.current;
            const now = vesselNow().getTime();
            const before = load();
            const next = {};
            active.forEach((mob) => {
                const createdAt = vesselTimeOf(mob.createdAt);
                if (!Number.isFinite(createdAt)) return;
                const key = keyOf(mob);
                next[key] = advanceDrift(before[key] ?? null, createdAt, now, {
                    current: v['environment.current'],
                    tws: v['environment.wind.speedTrue'],
                    twd: v['environment.wind.directionTrue'],
                });
            });
            save(next);
        };
        step();
        const timer = setInterval(step, 1000);
        return () => clearInterval(timer);
    }, []);
};

/** Drift of each alarm: `(mob) => {east, north, ve, vn} | undefined` */
export const useMobDrift = () => {
    const all = useSyncExternalStore(subscribe, load, () => NONE);
    return (mob) => all[keyOf(mob)];
};
