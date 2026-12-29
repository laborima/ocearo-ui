'use client';
import { useEffect, useState } from 'react';

/**
 * The local time (ms), read again every `periodMs`: a component cannot read
 * the clock while rendering.
 *
 * @param {number} periodMs
 * @returns {number}
 */
const useNow = (periodMs) => {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), periodMs);
        return () => clearInterval(timer);
    }, [periodMs]);
    return now;
};

export default useNow;
