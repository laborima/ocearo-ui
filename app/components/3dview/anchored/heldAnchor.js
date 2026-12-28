/**
 * Where the boat was when the crew chose the anchor watch on this display:
 * { latitude, longitude, since }, or null (`since`: when, epoch ms). The circle stays there while the server
 * gives no anchor position (no ocearo-core, or it did not answer). It is only
 * drawn: the drag alarm needs the server's anchor.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'ocearo.heldAnchor';
const listeners = new Set();

const valid = (p) => Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude);

const load = () => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
        return valid(saved) ? saved : null;
    } catch {
        return null;
    }
};

let held = load();

const set = (next) => {
    if (next === held) return;
    held = next;
    try {
        if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
        else sessionStorage.removeItem(KEY);
    } catch {
        // Storage blocked: the point just won't survive a reload
    }
    listeners.forEach((listener) => listener());
};

/** The anchor watch starts here; without a fix, at the first one (keepAnchorAt) */
export const holdAnchorAt = (position) =>
    set(valid(position) ? { latitude: position.latitude, longitude: position.longitude, since: Date.now() } : null);

/** Holds this position only when none is held yet */
export const keepAnchorAt = (position) => { if (!held) holdAnchorAt(position); };

export const releaseHeldAnchor = () => set(null);

export const getHeldAnchor = () => held;

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const useHeldAnchor = () => useSyncExternalStore(subscribe, getHeldAnchor, () => null);
