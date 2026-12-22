/**
 * Where the boat will be in 5, 10, 15 and 20 minutes: a fan of isochrones
 * laid on the sea, computed once and then left where it is. The boat sails
 * into it. Free of React and three.js (tested with `node --test`).
 *
 * Metres east / north, radians, m/s, seconds.
 */
export const MINUTES = [5, 10, 15, 20];
export const HORIZON_S = MINUTES[MINUTES.length - 1] * 60;
/** Under this speed over the ground the boat is stopped: nothing moves (m/s) */
export const STOPPED = 0.3;
// How far the situation drifts from the drawn one before it is drawn again
const TURN = 15 * Math.PI / 180;
const WIND_SHIFT = 20 * Math.PI / 180;
const RATIO = 1.3;
/** A change has to hold this long: a wave or a gust redraws nothing (ms) */
export const HOLD_MS = 12000;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const changed = (a, b, floor) => Math.max(a, b) > floor && Math.max(a, b) / Math.max(Math.min(a, b), 1e-3) > RATIO;

/**
 * @param {object} s  situation: { east, north, course, sog, twd, tws, time }
 * @param {(twaRad: number) => number} polar  boat speed (m/s) at the wind of `s`
 * @param {number} beat  best upwind angle (rad)
 * @returns {object} the fan: origin, speed on every course, and the situation it was made for
 */
export const makeFan = (s, polar, beat, steps = 90) => {
    const moving = s.sog >= STOPPED;
    const windAngle = wrap(s.twd - s.course);
    // The polar gives the shape, the boat's own speed the size: the curve goes
    // through the point really reached on the present course
    const own = polar(windAngle);
    const factor = moving && own > 0.2 ? Math.min(1.6, Math.max(0.3, s.sog / own)) : 1;
    // Sailable courses, from close-hauled on one tack round through downwind to
    // the other; opened up to the present course when it is closer to the wind
    const open = moving ? Math.min(beat, Math.abs(windAngle)) : beat;
    const spokes = Array.from({ length: steps + 1 }, (_, i) => {
        const course = s.twd + open + (2 * Math.PI - 2 * open) * i / steps;
        return { course, speed: polar(wrap(s.twd - course)) * factor };
    });
    const reached = moving ? s.sog : own;
    return { ...s, moving, spokes, speed: reached, factor };
};

/** Point reached on the present course after `seconds`, metres from the origin of the fan */
export const pointAhead = (fan, seconds) => ({
    east: Math.sin(fan.course) * fan.speed * seconds,
    north: Math.cos(fan.course) * fan.speed * seconds,
});

/** Metres made good along the fan's course since it was drawn */
export const progress = (fan, { east, north }) =>
    (east - fan.east) * Math.sin(fan.course) + (north - fan.north) * Math.cos(fan.course);

/**
 * Why the fan should be drawn again, null while it stands. 'reached' is
 * immediate; the others must hold for HOLD_MS (see useTimeFan).
 */
export const staleReason = (fan, s) => {
    if (!fan) return 'first';
    // Stopped: the curves stay put whatever the compass and the wind do
    if (s.sog < STOPPED) return null;
    if (!fan.moving) return 'started';
    if (fan.speed > 0 && progress(fan, s) >= fan.speed * MINUTES[0] * 60) return 'reached';
    if (Math.abs(wrap(s.course - fan.course)) > TURN) return 'turned';
    if (Math.abs(wrap(s.twd - fan.twd)) > WIND_SHIFT || changed(s.tws, fan.tws, 2)) return 'wind';
    if (changed(s.sog, fan.speed, 1)) return 'speed';
    return null;
};
