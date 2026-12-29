/**
 * How much is written over the 3D view, chosen by the crew. Alarms, right of
 * way and avoidance are not in this list: they are written at every level.
 */
export const TEXT_DETAILS = ['full', 'essential', 'minimal'];

/** What is written, and the last level that still writes it */
const UNTIL = {
    sailDraft: 'full',
    tillerAngle: 'full',
    timesAhead: 'full',
    idealCourse: 'essential',
    vmgAdvice: 'essential',
    laylines: 'essential',
    polarMarks: 'essential',
    trimMarks: 'essential',
    vesselNames: 'essential',
    seamarkNames: 'essential',
};

export const textDetailOr = (level) => (TEXT_DETAILS.includes(level) ? level : 'full');

/**
 * @param {string} level - one of TEXT_DETAILS
 * @param {keyof UNTIL} what
 */
export const writes = (level, what) => TEXT_DETAILS.indexOf(textDetailOr(level)) <= TEXT_DETAILS.indexOf(UNTIL[what]);
