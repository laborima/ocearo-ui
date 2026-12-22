const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Wind the boat would feel in a true wind, on a heading and at a speed.
 *
 * @param {number} tws  true wind speed, m/s
 * @param {number} twd  where it comes from, rad from north
 * @param {number} heading  rad from north
 * @param {number} speed  of the boat along its heading, m/s
 * @returns {{ tws, twa, aws, awa }}  angles off the bow in rad, + from starboard
 */
export const windOnBoard = (tws, twd, heading, speed = 0) => {
    const twa = wrapPi(twd - heading);
    const ahead = tws * Math.cos(twa) + speed;
    const abeam = tws * Math.sin(twa);
    return { tws, twa, aws: Math.hypot(ahead, abeam), awa: Math.atan2(abeam, ahead) };
};
