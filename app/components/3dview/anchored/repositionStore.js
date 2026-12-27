/**
 * Where the anchor would go if the repositioning being prepared in the panel
 * were applied: { latitude, longitude } drawn over the anchorage, or null.
 */
import { useSyncExternalStore } from 'react';

let preview = null;
const listeners = new Set();

const getPreview = () => preview;
const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const setAnchorPreview = (position) => {
    preview = position;
    listeners.forEach((listener) => listener());
};

export const useAnchorPreview = () => useSyncExternalStore(subscribe, getPreview, getPreview);
