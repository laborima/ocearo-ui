import { closestApproach, motionOf } from './approach.js';

const DEG = Math.PI / 180;
// Avoidance search: 5° steps up to 90°, starboard first (COLREG rule 8/14 habit)
const AVOID_STEP = 5 * DEG;
const AVOID_MAX = 90 * DEG;

/**
 * Smallest course change keeping every risky target clear of the CPA limit.
 * A vessel whose speed or course is not known is an obstacle where she is.
 * `starboardOnly`: never propose a turn to port.
 * @returns {number|null} signed change (rad, + = starboard), null if none found
 */
export const findAvoidance = ({ targets, sog, cog, scale, thresholds, preferSide = 0, starboardOnly = false }) => {
    const relevant = targets.filter(t => t.distanceMeters !== null && t.sceneX !== null);
    const clear = (course, cpaMeters = thresholds.cpaMeters) => relevant.every((t) => {
        const motion = motionOf(t.sog, t.cog ?? t.cogMagnetic) ?? { sog: 0, cog: 0 };
        const a = closestApproach({
            rx: t.sceneX / scale,
            ry: -t.sceneZ / scale,
            ownSog: sog,
            ownCog: course,
            targetSog: motion.sog,
            targetCog: motion.cog,
        });
        // Not closing (diverging or keeping station): no course change can matter
        return !a || a.tcpa <= 0 || a.tcpa > thresholds.tcpaSeconds || a.cpa >= cpaMeters;
    });
    // The preferred side first (pass astern / starboard), all the way, then the other
    const sides = preferSide < 0 ? [-1, 1] : [1, -1];
    const sweep = (side, cpaMeters) => {
        for (let change = AVOID_STEP; change <= AVOID_MAX + 1e-9; change += AVOID_STEP) {
            if (clear(cog + side * change, cpaMeters)) return side * change;
        }
        return null;
    };
    if (starboardOnly) return sweep(1) ?? sweep(1, thresholds.cpaMeters / 2);
    // Already inside the CPA limit, no course clears it on the side that
    // passes astern, and the other side "clears" only by running away across
    // the other vessel's bow: keep to the right side with half the margin
    if (preferSide !== 0) {
        return sweep(sides[0]) ?? sweep(sides[0], thresholds.cpaMeters / 2) ?? sweep(sides[1]);
    }
    for (let change = AVOID_STEP; change <= AVOID_MAX + 1e-9; change += AVOID_STEP) {
        if (clear(cog + change)) return change;
        if (clear(cog - change)) return -change;
    }
    return null;
};
