'use client';
import { useEffect, useState } from 'react';
import { isOcearoCoreEnabled, makeOcearoCoreApiCall } from '../utils/OcearoCoreUtils';

const CHECK_MS = 30000;
const NOTHING = { alarms: false, collisions: false };

/**
 * What ocearo-core says aloud on board: { alarms, collisions }. An older one
 * only tells whether its voice is on, not what it is set to say.
 */
const useCoreSpeaks = () => {
    const [speaks, setSpeaks] = useState(NOTHING);
    useEffect(() => {
        if (!isOcearoCoreEnabled()) return undefined;
        let cancelled = false;
        const check = async () => {
            const health = await makeOcearoCoreApiCall('/health', { timeout: 10000 }).catch(() => null);
            if (cancelled) return;
            const voice = health?.components?.voice === true;
            const { alarms, collisions } = health?.speaks ?? { alarms: voice, collisions: voice };
            setSpeaks((last) => (last.alarms === alarms && last.collisions === collisions ? last : { alarms, collisions }));
        };
        check();
        const timer = setInterval(check, CHECK_MS);
        return () => { cancelled = true; clearInterval(timer); };
    }, []);
    return speaks;
};

export default useCoreSpeaks;
