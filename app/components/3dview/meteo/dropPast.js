const HOUR_MS = 3600 * 1000;

/**
 * A forecast field from the present hour on: hour 0 is always now, even from a
 * copy kept since this morning. Free of React and three.js.
 *
 * @param {{ start: number, hours: number }} field  hourly tables under `u`, `v` (and `rain`)
 * @returns the same field when nothing is past; throws once all of it is
 */
export const dropPast = (field, now = Date.now()) => {
    const past = Math.floor((now - field.start) / HOUR_MS);
    if (!(past > 0)) return field;
    if (past >= field.hours) throw new Error('The forecast kept on this display is over');
    const left = { ...field, start: field.start + past * HOUR_MS, hours: field.hours - past };
    for (const key of ['u', 'v', 'rain']) if (field[key]) left[key] = field[key].slice(past);
    return left;
};
