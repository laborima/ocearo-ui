'use client';
import { useSyncExternalStore } from 'react';

// Alarms answered on this display: key -> 'silenced' (the sound only) or
// 'acknowledged' (the banner goes too)
const NONE = {};
let muted = NONE;
const listeners = new Set();
const set = (next) => {
    muted = next;
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const mutedNow = () => muted;

export const useMuted = () => useSyncExternalStore(subscribe, mutedNow, () => NONE);

const answer = (keys, how) => set({ ...muted, ...Object.fromEntries(keys.map((key) => [key, how])) });

export const silence = (keys) => answer(keys, 'silenced');

export const acknowledge = (keys) => answer(keys, 'acknowledged');

// A collision course comes and goes from one position report to the next: its
// answer stands until the target has been clear for this long
const COLLISION_CLEAR_MS = 90000;
const goneAt = new Map(); // key -> when it left the active alarms

/** Forgets the alarms that are over, so that they sound again next time */
export const keepMuted = (activeKeys, now = Date.now()) => {
    const active = new Set(activeKeys);
    const kept = Object.keys(muted).filter((key) => {
        const here = active.has(key);
        const since = goneAt.get(key);
        const held = key.startsWith('collision.') && !(since !== undefined && now - since >= COLLISION_CLEAR_MS);
        if (here || !held) goneAt.delete(key);
        else if (since === undefined) goneAt.set(key, now);
        return here ? since === undefined || held : held;
    });
    if (kept.length !== Object.keys(muted).length) set(Object.fromEntries(kept.map((key) => [key, muted[key]])));
};
