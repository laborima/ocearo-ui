'use client';
import { useEffect } from 'react';

/** Browsers offer it to pages served over HTTPS, or from this very machine */
export const canKeepScreenOn = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator;

/** Keeps the screen on while `wanted`; the browser drops it with each change of tab */
const useWakeLock = (wanted) => {
    useEffect(() => {
        if (!wanted || !canKeepScreenOn()) return undefined;
        let lock = null;
        let over = false;
        const take = async () => {
            if (over || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
            try {
                const taken = await navigator.wakeLock.request('screen');
                if (over) taken.release();
                else lock = taken;
            } catch {
                // Refused (low battery): tried again when the page comes back
            }
        };
        take();
        document.addEventListener('visibilitychange', take);
        return () => {
            over = true;
            document.removeEventListener('visibilitychange', take);
            lock?.release().catch(() => {});
        };
    }, [wanted]);
};

export default useWakeLock;
