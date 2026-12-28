// Drawn as one line: more would cost frames and show nothing more
const MAX_POINTS = 3000;

/**
 * Adds the newest points of the swing to those already there. Over the limit
 * the older half loses every other point, so that the whole stay remains.
 *
 * @param {Array<{latitude, longitude, t}>} points
 * @param {Array<{t, lat, lon}>} found - in time order
 */
export const appendTrack = (points, found) => {
    const last = points[points.length - 1]?.t ?? -Infinity;
    const all = [...points, ...found.filter(({ t }) => t > last).map(({ t, lat, lon }) => ({ latitude: lat, longitude: lon, t }))];
    if (all.length <= MAX_POINTS) return all;
    const half = all.length >> 1;
    return all.filter((_, i) => i >= half || i % 2 === 0);
};

/**
 * The whole stay: the server's recording up to where the finer track of
 * ocearo-core begins (its last hours, lost when it restarts), then that one.
 *
 * @param {Array<{latitude, longitude, t}>} recorded - Track API
 * @param {Array<{latitude, longitude, t}>} core
 */
export const joinSwing = (recorded, core) => (core.length > 1
    ? [...recorded.filter(({ t }) => t < core[0].t), ...core]
    : recorded);
