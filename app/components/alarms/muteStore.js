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

export const useMuted = () => useSyncExternalStore(subscribe, () => muted, () => NONE);

const answer = (keys, how) => set({ ...muted, ...Object.fromEntries(keys.map((key) => [key, how])) });

export const silence = (keys) => answer(keys, 'silenced');

export const acknowledge = (keys) => answer(keys, 'acknowledged');

/** Forgets the alarms that are over, so that they sound again next time */
export const keepMuted = (activeKeys) => {
    const active = new Set(activeKeys);
    const kept = Object.keys(muted).filter((key) => active.has(key));
    if (kept.length !== Object.keys(muted).length) set(Object.fromEntries(kept.map((key) => [key, muted[key]])));
};
