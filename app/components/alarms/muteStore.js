'use client';
import { useSyncExternalStore } from 'react';

// Alarms silenced on this display: key -> true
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

export const mute = (keys) => set({ ...muted, ...Object.fromEntries(keys.map((key) => [key, true])) });

/** Forgets the alarms that are over, so that they sound again next time */
export const keepMuted = (activeKeys) => {
    const active = new Set(activeKeys);
    const kept = Object.keys(muted).filter((key) => active.has(key));
    if (kept.length !== Object.keys(muted).length) set(Object.fromEntries(kept.map((key) => [key, true])));
};
