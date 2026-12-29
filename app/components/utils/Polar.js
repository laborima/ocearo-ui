/**
 * The boat's polar (utils/boat.cjs) with Signal K units (m/s, radians), and the
 * heading that best closes on a waypoint. `polar` is null while the crew has
 * not given one: every answer is then null.
 */
import { wrapPi } from './angles';

export { wrapPi };

export const KN_PER_MS = 1.943844;
const DEG = 180 / Math.PI;

/** Theoretical boat speed, m/s */
export const polarSpeedSi = (polar, twsMs, twaRad) => {
    const kn = polar?.speed(twsMs * KN_PER_MS, twaRad * DEG) ?? null;
    return kn === null ? null : kn / KN_PER_MS;
};

/**
 * Heading that maximises the velocity made good towards a waypoint (VMC),
 * searched every degree within ±100° of the bearing. All Signal K units.
 *
 * @param {object|null} polar
 * @param {Object} p
 * @param {number} p.twd - true wind direction, where it blows FROM (rad)
 * @param {number} p.tws - true wind speed (m/s)
 * @param {number} p.bearing - bearing to the waypoint (rad)
 * @returns {{heading: number, speed: number, vmc: number}|null} m/s, rad
 */
export const bestVmcHeading = (polar, { twd, tws, bearing }) => {
    if (!polar || ![twd, tws, bearing].every(Number.isFinite) || tws <= 0) return null;
    let best = null;
    for (let d = -100; d <= 100; d++) {
        const heading = bearing + d / DEG;
        const speed = polarSpeedSi(polar, tws, wrapPi(twd - heading));
        if (speed === null) continue;
        const vmc = speed * Math.cos(heading - bearing);
        if (!best || vmc > best.vmc) best = { heading: wrapPi(heading), speed, vmc };
    }
    return best;
};

/** VMC (m/s) of a given heading, from the polar */
export const vmcForHeading = (polar, { twd, tws, bearing, heading }) => {
    if (![twd, tws, bearing, heading].every(Number.isFinite)) return null;
    const speed = polarSpeedSi(polar, tws, wrapPi(twd - heading));
    return speed === null ? null : speed * Math.cos(heading - bearing);
};
