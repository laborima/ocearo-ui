/**
 * True wind worked out from the apparent wind and the boat's speed and heading,
 * when the server publishes none.
 */

export const TRUE_WIND_PATHS = ['environment.wind.speedTrue', 'environment.wind.angleTrueWater', 'environment.wind.directionTrue'];

/** Null when there is no apparent wind; no directionTrue without a heading */
export const trueWindFromApparent = (data) => {
    const awa = data['environment.wind.angleApparent'];
    const aws = data['environment.wind.speedApparent'];
    if (!Number.isFinite(awa) || !Number.isFinite(aws)) return null;
    // Through the water when the log gives it, else over the ground
    const stw = data['navigation.speedThroughWater'];
    const v = Number.isFinite(stw) ? stw : (data['navigation.speedOverGround'] ?? 0);
    const u = aws * Math.cos(awa) - (Number.isFinite(v) ? v : 0);
    const w = aws * Math.sin(awa);
    const tws = Math.hypot(u, w);
    const twa = tws > 0.05 ? Math.atan2(w, u) : awa;
    const out = { 'environment.wind.speedTrue': tws, 'environment.wind.angleTrueWater': twa };
    const heading = data['navigation.headingTrue'] ?? data['navigation.courseOverGroundTrue'];
    if (Number.isFinite(heading)) out['environment.wind.directionTrue'] = ((heading + twa) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    return out;
};

/**
 * What to store for the computed true wind. Its paths have no source of their
 * own to expire: the ones that cannot be worked out any more (wind instrument
 * or compass gone silent) are cleared rather than left frozen.
 * @param {Object} data    current values, by path
 * @param {boolean} wasComputed  the true wind now stored was computed here
 * @returns {Object|null} values to apply, null when there is nothing to do
 */
export const trueWindUpdate = (data, wasComputed) => {
    const computed = trueWindFromApparent(data);
    if (!wasComputed) return computed;
    return { ...Object.fromEntries(TRUE_WIND_PATHS.map((path) => [path, null])), ...computed };
};
