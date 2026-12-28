/**
 * Angles off the bow for the wind and current arrows of the compass ring.
 * Radians, + to starboard. Free of React and three.js.
 */

// Below about 1 knot the course over ground is GPS noise
const MOVING = 0.5;

/** Where the bow points (true), the course over ground instead when moving; null when unknown */
export const boatHeading = ({ headingTrue, courseOverGroundTrue, speedOverGround }) => {
    if (Number.isFinite(headingTrue)) return headingTrue;
    return Number.isFinite(courseOverGroundTrue) && speedOverGround > MOVING ? courseOverGroundTrue : null;
};

/**
 * True wind off the bow, null when it cannot be told.
 *
 * @param {Object} wind - values of environment.wind (angleTrueWater, directionTrue...)
 * @param {string} preferred - path chosen in the settings
 * @param {number|null} heading - from boatHeading
 */
export const trueWindOffBow = (wind, preferred, heading) => {
    const fromDirection = Number.isFinite(wind.directionTrue) && Number.isFinite(heading) ? wind.directionTrue - heading : null;
    const chosen = preferred === 'directionTrue' ? fromDirection : wind[preferred];
    return [chosen, wind.angleTrueGround, wind.angleTrueWater, fromDirection].find(Number.isFinite) ?? null;
};

/** Where the current comes from, off the bow (its set is where it flows to); null when unknown */
export const currentOffBow = (setTrue, heading) => (
    Number.isFinite(setTrue) && Number.isFinite(heading) ? setTrue + Math.PI - heading : null);
