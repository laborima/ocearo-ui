import { useEffect, useRef, useState } from 'react';
import { dropPast } from './dropPast';

const REFRESH_MS = 10 * 60 * 1000;
const RETRY_MS = 3 * 60 * 1000;

/** What is left of a field from now on, null once it is over */
const remaining = (field) => {
    try {
        return field && dropPast(field);
    } catch {
        return null;
    }
};

/**
 * Forecast field around the boat, kept up to date: its hour 0 is now, also
 * after days at anchor.
 *
 * @param {string|null} roundedKey - "lat,lon" rounded to the forecast cell
 * @param {(lat: number, lon: number) => Promise<Object>} fetchField
 * @param {(lat: number, lon: number) => Object|null} ownField - from what the boat measures, for want of a forecast
 */
const useForecastField = (roundedKey, fetchField, ownField) => {
    const [field, setField] = useState(null);
    const own = useRef(ownField);
    useEffect(() => { own.current = ownField; });

    useEffect(() => {
        if (!roundedKey) return undefined;
        let cancelled = false;
        let retry = null;
        const [la, lo] = roundedKey.split(',').map(Number);
        const load = () => fetchField(la, lo)
            .then((f) => { if (!cancelled) setField(f); })
            .catch(() => {
                if (cancelled) return;
                const measured = own.current(la, lo);
                setField((f) => {
                    const left = remaining(f);
                    const here = left && left.source !== 'boat' && left.origin.lat === la && left.origin.lon === lo;
                    return here ? left : measured ?? left;
                });
                // The regular refresh may have failed too: one retry, not one more
                clearTimeout(retry);
                retry = setTimeout(load, RETRY_MS);
            });
        load();
        const id = setInterval(load, REFRESH_MS);
        return () => { cancelled = true; clearInterval(id); clearTimeout(retry); };
    }, [roundedKey, fetchField]);

    return field;
};

export default useForecastField;
