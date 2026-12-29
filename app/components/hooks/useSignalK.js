'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useOcearoContext } from '../context/OcearoContext';

/**
 * useSignalKPath - A hook to subscribe to a specific SignalK data path.
 * This helps avoid re-rendering components when unrelated SignalK data changes.
 * 
 * @param {string} path - The SignalK path to subscribe to
 * @param {any} defaultValue - Default value if path is not found
 * @returns {any} The value at the specified path
 */
export const useSignalKPath = (path, defaultValue = null) => {
  const { getSignalKValue, subscribe, unsubscribe } = useOcearoContext();
  const [value, setValue] = useState(() => getSignalKValue(path));

  useEffect(() => {
    subscribe(path, setValue);
    return () => unsubscribe(path, setValue);
  }, [path, subscribe, unsubscribe]);

  return value ?? defaultValue;
};

/**
 * useSignalKRef - The latest value of a SignalK path in a ref, without
 * re-rendering: for fast feeds read inside useFrame (a 10 Hz motion sensor
 * must not re-render the whole 3D boat ten times a second).
 *
 * @param {string} path - The SignalK path to follow
 * @returns {{current: any}} Ref holding the latest value (null until known)
 */
export const useSignalKRef = (path) => {
  const { subscribe, unsubscribe } = useOcearoContext();
  const ref = useRef(null);

  useEffect(() => {
    const update = (value) => { ref.current = value ?? null; };
    subscribe(path, update);
    return () => unsubscribe(path, update);
  }, [path, subscribe, unsubscribe]);

  return ref;
};

/**
 * useSignalKPaths - A hook to subscribe to multiple SignalK data paths.
 * 
 * @param {Array<string>} paths - Array of SignalK paths
 * @returns {Object} Map of paths to their values
 */
export const useSignalKPaths = (paths) => {
  const { getSignalKValue, subscribe, unsubscribe } = useOcearoContext();

  // Stabilize paths array by content — prevents infinite re-render loops
  // when callers pass a new array reference with the same paths each render
  const pathsKey = JSON.stringify(paths);
  const stablePaths = useMemo(() => JSON.parse(pathsKey), [pathsKey]);

  const [values, setValues] = useState(() => (
    Object.fromEntries(stablePaths.map(path => [path, getSignalKValue(path)]))
  ));

  useEffect(() => {
    const callbacks = stablePaths.map(path => [path, (val) => {
      setValues(prev => (prev[path] === val ? prev : { ...prev, [path]: val }));
    }]);
    callbacks.forEach(([path, callback]) => subscribe(path, callback));
    return () => callbacks.forEach(([path, callback]) => unsubscribe(path, callback));
  }, [stablePaths, subscribe, unsubscribe]);

  return values;
};

/**
 * useSignalKPrefix - All values whose path starts with `prefix`, kept live.
 * For paths that embed an id, e.g. 'notifications.mob.' -> { 'notifications.mob.<id>': value }.
 *
 * @param {string} prefix
 * @returns {Object} Map of full path to value
 */
export const useSignalKPrefix = (prefix) => {
  const { getSignalKValuesByPrefix, subscribePrefix, unsubscribePrefix } = useOcearoContext();
  const [values, setValues] = useState(() => getSignalKValuesByPrefix(prefix));

  useEffect(() => {
    const callback = (path, value) => {
      setValues(prev => (prev[path] === value ? prev : { ...prev, [path]: value }));
    };
    subscribePrefix(prefix, callback);
    return () => unsubscribePrefix(callback);
  }, [prefix, subscribePrefix, unsubscribePrefix]);

  return values;
};
