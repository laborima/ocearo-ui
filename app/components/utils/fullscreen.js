'use client';
import { useSyncExternalStore } from 'react';

const subscribe = (listener) => {
    document.addEventListener('fullscreenchange', listener);
    return () => document.removeEventListener('fullscreenchange', listener);
};
const isActive = () => !!document.fullscreenElement;

/** Safari on iPhone has no full screen for pages, only for home-screen apps */
export const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;

/** Opened from its icon on the home screen: no browser bars to remove */
export const isInstalled = () => typeof window !== 'undefined'
    && (window.navigator.standalone === true
        || ['fullscreen', 'standalone'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches));

export const toggleFullscreen = () => {
    if (!canFullscreen()) return;
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change?.catch((err) => console.error('Fullscreen error:', err.message));
};

export const useFullscreen = () => useSyncExternalStore(subscribe, isActive, () => false);
