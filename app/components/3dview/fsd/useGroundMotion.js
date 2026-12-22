import { useCallback, useEffect, useRef } from 'react';
import { useSignalKPaths } from '../../hooks/useSignalK';
import useOwnTrack from './useOwnTrack';
import { STOPPED } from '../polar/timeFan';

const PATHS = ['navigation.speedOverGround', 'navigation.courseOverGroundTrue', 'navigation.headingTrue'];
const SMOOTHING = 3;      // 1/s
const MAX_AGE = 4;        // s of dead reckoning past the last fix
const JUMP = 200;         // m: a new place, not a correction
const JITTER = 12;        // m a stopped boat's GPS wanders without being followed

/**
 * Own position over the ground, metres east / north of the session's first
 * fix, continuous between the fixes: what is laid on the sea slides past the
 * hull instead of hopping once a second. A stopped boat does not move at all.
 *
 * @returns {{ heading: number, hasFix: boolean, step: (delta: number) => {east: number, north: number} }}
 *   `step` is called once a frame by its owner
 */
const useGroundMotion = () => {
    const { heading, offset, hasFix } = useOwnTrack();
    const v = useSignalKPaths(PATHS);
    const sog = v['navigation.speedOverGround'] ?? 0;
    const course = v['navigation.courseOverGroundTrue'] ?? v['navigation.headingTrue'] ?? heading;
    const fix = useRef(null);
    const now = useRef(null);

    useEffect(() => {
        if (!hasFix) return;
        const moving = sog >= STOPPED;
        const last = fix.current;
        if (last && !moving && Math.hypot(offset.x - last.east, offset.y - last.north) < JITTER) {
            fix.current = { ...last, ve: 0, vn: 0 };
            return;
        }
        fix.current = { east: offset.x, north: offset.y, age: 0, ve: moving ? Math.sin(course) * sog : 0, vn: moving ? Math.cos(course) * sog : 0 };
    }, [offset, hasFix, sog, course]);

    const step = useCallback((delta) => {
        const f = fix.current;
        if (!f) return { east: 0, north: 0 };
        const dt = Math.min(delta, 0.2);
        f.age = (f.age ?? 0) + dt;
        const age = Math.min(f.age, MAX_AGE);
        const east = f.east + f.ve * age;
        const north = f.north + f.vn * age;
        const p = now.current;
        if (!p || Math.hypot(east - p.east, north - p.north) > JUMP) {
            now.current = { east, north };
        } else {
            const k = 1 - Math.exp(-SMOOTHING * dt);
            p.east += f.ve * dt * (f.age < MAX_AGE ? 1 : 0);
            p.north += f.vn * dt * (f.age < MAX_AGE ? 1 : 0);
            p.east += (east - p.east) * k;
            p.north += (north - p.north) * k;
        }
        return now.current;
    }, []);

    return { heading, hasFix, step };
};

export default useGroundMotion;
