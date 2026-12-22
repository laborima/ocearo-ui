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
export const makeFan = (s, polar, beat, steps = 144) => {
    const moving = s.sog >= STOPPED;
    const windAngle = wrap(s.twd - s.course);
    // The polar gives the shape, the boat's own speed the size: the curve goes
    // through the point really reached on the present course
    const own = polar(windAngle);
    const factor = moving && own > 0.2 ? Math.min(1.6, Math.max(0.3, s.sog / own)) : 1;
    // All round, from the wind and back to it: the polar itself says how little
    // is made inside the best upwind angle
    const spokes = Array.from({ length: steps + 1 }, (_, i) => {
        const course = s.twd + 2 * Math.PI * i / steps;
        const off = Math.abs(wrap(s.twd - course));
        return { course, speed: polar(off) * factor, noGo: off < beat - 1e-6 };
    });
    const reached = moving ? s.sog : own;
    return { ...s, moving, spokes, speed: reached, fastest: Math.max(...spokes.map((k) => k.speed)), factor };
};

/** Point reached on the present course after `seconds`, metres from the origin of the fan */
export const pointAhead = (fan, seconds) => ({
    east: Math.sin(fan.course) * fan.speed * seconds,
    north: Math.cos(fan.course) * fan.speed * seconds,
});

/**
 * Size of the diagram on the scene, as a share of the true scale. Twenty
 * minutes are miles away: drawn at true scale they are lost at the horizon. It
 * keeps to a share of the view instead, and joins the true scale, never
 * more, once the view is wide enough for it.
 */
export const fanSize = (reach, distance) => Math.min(1, Math.max(SMALLEST, distance * VIEW_SHARE) / Math.max(reach, 1e-6));
const SMALLEST = 34;      // scene units: well outside the compass
const VIEW_SHARE = 0.5;

/**
 * The course that pays: to the waypoint, the one closing on it the fastest;
 * without one, the best progress against or with the wind on this tack.
 * @returns {null|{ heading: number, turn: number, kind: 'waypoint'|'upwind'|'downwind' }}
 *   turn: from the present heading, positive to starboard
 */
export const idealCourse = ({ heading, vmc, targetHeading, upwind }) => {
    const best = vmc?.best?.heading ?? targetHeading;
    if (!Number.isFinite(best) || !Number.isFinite(heading)) return null;
    return { heading: best, turn: wrap(best - heading), kind: vmc?.best ? 'waypoint' : upwind ? 'upwind' : 'downwind' };
};

/** Metres made good along the fan's course since it was drawn */
export const progress = (fan, { east, north }) =>
    (east - fan.east) * Math.sin(fan.course) + (north - fan.north) * Math.cos(fan.course);

/** Off the fan by this much the boat has not sailed there: another place (m) */
const AWAY = 500;

/**
 * Why the fan should be drawn again, null while it stands. 'reached' and
 * 'moved' are immediate; the others must hold for HOLD_MS (see Polar3D).
 */
export const staleReason = (fan, s) => {
    if (!fan) return 'first';
    // A replay moved to another time, a fix found again far away: behind the
    // fan's origin, or off its course by more than the drift of a leg
    const ahead = progress(fan, s);
    const across = (s.east - fan.east) * Math.cos(fan.course) - (s.north - fan.north) * Math.sin(fan.course);
    if (ahead < -AWAY || Math.abs(across) > Math.max(AWAY, Math.abs(ahead))) return 'moved';
    // Stopped: the curves stay put whatever the compass and the wind do
    if (s.sog < STOPPED) return null;
    if (!fan.moving) return 'started';
    if (fan.speed > 0 && progress(fan, s) >= fan.speed * MINUTES[0] * 60) return 'reached';
    if (Math.abs(wrap(s.course - fan.course)) > TURN) return 'turned';
    if (Math.abs(wrap(s.twd - fan.twd)) > WIND_SHIFT || changed(s.tws, fan.tws, 2)) return 'wind';
    if (changed(s.sog, fan.speed, 1)) return 'speed';
    return null;
};
