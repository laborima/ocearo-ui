/** How the AIS targets move in the 3D view between and at their reports. Free of React and three.js. */

// Dead reckoning horizon: beyond this without a report a target stops (AIS
// class B can report every 30 s, every 3 min at anchor)
const MAX_DEAD_RECKONING_S = 180;

/**
 * Where a target is now in the scene, carried forward from its last report
 * by its own speed and course, minus our own motion since our last fix (the
 * AIS layer is centred on us). Smooth motion between AIS messages.
 *
 * @param {Object} target - live target from the store
 * @param {{vx, vy, fixAt, scale}} motion - motionRef.current
 * @param {number} now - Date.now()
 * @returns {{x: number, z: number}} scene position (north-up layer)
 */
export const predictScenePosition = (target, motion, now) => {
    const { course } = target;
    const sog = Number.isFinite(target.sog) ? target.sog : 0;
    const tdt = Math.min(MAX_DEAD_RECKONING_S, Math.max(0, (now - (target.positionAt || now)) / 1000));
    const odt = Math.min(MAX_DEAD_RECKONING_S, Math.max(0, (now - motion.fixAt) / 1000));
    let east = -(motion.vx * odt);
    let north = -(motion.vy * odt);
    if (Number.isFinite(course) && sog > 0.05) {
        east += sog * Math.sin(course) * tdt;
        north += sog * Math.cos(course) * tdt;
    }
    return { x: target.sceneX + east * motion.scale, z: target.sceneZ - north * motion.scale };
};

// A fix this fresh is not replaced by an older one
const FRESH_FIX_MS = 60 * 1000;
// Latency of the link: reports this close are in order
const ORDER_TOLERANCE_MS = 5000;

/**
 * Whether a report is older than the one we have: a server with two AIS
 * sources (a receiver and an internet feed minutes late) gives them in turn,
 * and the vessel went back and forth. Accepted once ours is no longer fresh,
 * so that a source that falls silent or a clock put back does not freeze her.
 */
export const isOutdated = ({ positionAt }, reportedAt, now) =>
    now - positionAt < FRESH_FIX_MS && positionAt - reportedAt > ORDER_TOLERANCE_MS;

// Longest correction shown as a movement, in scene units (some 60 m)
const MAX_SLIDE = 40;

/**
 * Share of the way to the new position to do in this frame: a small correction
 * is smoothed, a large one (internet feeds report every 5 minutes) is made at
 * once. Smoothed too, it sent the vessel across the screen at full speed.
 *
 * @param {number} distance - from where she is drawn to where she is
 * @param {number} smoothing - share for a small correction, 0 to 1
 */
export const correctionShare = (distance, smoothing) => (distance > MAX_SLIDE ? 1 : smoothing);
