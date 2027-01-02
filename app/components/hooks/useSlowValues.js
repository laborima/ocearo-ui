import { useEffect, useMemo, useState } from 'react';
import { useOcearoContext } from '../context/OcearoContext';

/**
 * Values of Signal K read now and then, for a page that must cost next to
 * nothing: a wind sensor talking ten times a second does not draw it again.
 *
 * @param {string[]} paths
 * @param {number} periodMs
 * @returns {Object} path -> value
 */
const useSlowValues = (paths, periodMs) => {
    const { getSignalKValue } = useOcearoContext();
    const key = paths.join(' ');
    const read = useMemo(() => () => Object.fromEntries(key.split(' ').map((path) => [path, getSignalKValue(path)])), [key, getSignalKValue]);
    const [values, setValues] = useState(read);
    useEffect(() => {
        const timer = setInterval(() => setValues(read()), periodMs);
        return () => clearInterval(timer);
    }, [read, periodMs]);
    return values;
};

export default useSlowValues;
