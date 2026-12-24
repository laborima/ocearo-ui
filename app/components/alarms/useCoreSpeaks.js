'use client';
import { useEffect, useState } from 'react';
import { isOcearoCoreEnabled, makeOcearoCoreApiCall } from '../utils/OcearoCoreUtils';

const CHECK_MS = 60000;

/** Whether ocearo-core is there with its voice on: it then speaks the alarms on board */
const useCoreSpeaks = () => {
    const [speaks, setSpeaks] = useState(false);
    useEffect(() => {
        if (!isOcearoCoreEnabled()) return undefined;
        let cancelled = false;
        const check = async () => {
            const health = await makeOcearoCoreApiCall('/health', { timeout: 10000 }).catch(() => null);
            if (!cancelled) setSpeaks(health?.components?.voice === true);
        };
        check();
        const timer = setInterval(check, CHECK_MS);
        return () => { cancelled = true; clearInterval(timer); };
    }, []);
    return speaks;
};

export default useCoreSpeaks;
