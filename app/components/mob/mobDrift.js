/**
 * Drift of a person in the water, added up over time: the current and the
 * wind since the alarm, not the present ones applied to the whole time.
 * Metres, m/s, radians from true north, milliseconds.
 */

// Leeway of a person in the water with a lifejacket: ~2.5 % of the wind speed,
// downwind (search-and-rescue planning figure)
const LEEWAY = 0.025;

// The clock went back by more than this: it was wrong until now
const CLOCK_STEP_MS = 60000;

// Longer than this between two steps: nothing was measured in between
const MAX_STEP_S = 60;

/**
 * Drift velocity (east, north). A missing current or wind keeps its last known
 * share: a silent instrument does not mean slack water or a flat calm.
 * @param {{current?: {drift, setTrue}, tws?: number, twd?: number}} conditions
 * @param {{current: number[], wind: number[]}} [last] - parts used so far
 */
export const driftParts = ({ current, tws, twd }, last = null) => ({
    current: Number.isFinite(current?.drift) && Number.isFinite(current?.setTrue)
        ? [current.drift * Math.sin(current.setTrue), current.drift * Math.cos(current.setTrue)]
        : last?.current ?? null,
    wind: Number.isFinite(tws) && Number.isFinite(twd)
        ? [-LEEWAY * tws * Math.sin(twd), -LEEWAY * tws * Math.cos(twd)]
        : last?.wind ?? null,
});

const sum = (parts) => [0, 1].map((i) => (parts.current?.[i] ?? 0) + (parts.wind?.[i] ?? 0));

/**
 * One more step of the drift, by the trapezoid rule.
 *
 * Time nobody measured (the display was off, or opened after the alarm) is
 * covered with the conditions found on return: the best guess there is.
 *
 * @param {Object|null} track - what the previous step returned, null at first
 * @param {number} createdAt - time of the alarm
 * @param {number} now
 * @param {Object} conditions - see driftParts
 * @returns {{at, east, north, ve, vn, parts}} metres drifted since the alarm,
 *   and the present drift velocity
 */
export const advanceDrift = (track, createdAt, now, conditions) => {
    const valid = track && Number.isFinite(track.at) && now >= track.at - CLOCK_STEP_MS ? track : null;
    const parts = driftParts(conditions, valid?.parts);
    const [ve, vn] = sum(parts);
    const from = valid ?? { at: createdAt, east: 0, north: 0, ve, vn };
    // Until a first current or wind is known there is nothing to average with
    const blind = !from.parts?.current && !from.parts?.wind;
    const dt = Math.max(0, now - from.at) / 1000;
    const measured = !blind && dt < MAX_STEP_S;
    const mean = (before, after) => (measured ? (before + after) / 2 : after);
    return {
        at: Math.max(now, from.at),
        east: from.east + mean(from.ve, ve) * dt,
        north: from.north + mean(from.vn, vn) * dt,
        ve, vn, parts,
    };
};
