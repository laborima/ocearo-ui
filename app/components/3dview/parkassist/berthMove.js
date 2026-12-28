const CENTRED = 0.4;                // metres
const ALIGNED = 4 * Math.PI / 180;

/**
 * What to do next to line up with the berth, the sides as seen from on board.
 *
 * @param {Object} guidance - from useBerthGuidance
 * @returns {{ move: 'behind'|'across'|'turn'|'aligned', side?: number }} side: + starboard, - port
 */
export const berthMove = ({ bearing, headingError, lateral, astern }) => {
    // More than a quarter turn to go: starboard of the berth is our port side
    const opposite = Math.abs(headingError) > Math.PI / 2;
    // Backing in, the entrance is astern as it should be
    const backingIn = astern && !opposite;
    if (!backingIn && Math.abs(bearing) > Math.PI * 0.6) return { move: 'behind' };
    // Off the axis: move across first (the opposite way of the offset)
    if (Math.abs(lateral) > CENTRED) return { move: 'across', side: opposite ? lateral : -lateral };
    if (Math.abs(headingError) > ALIGNED) return { move: 'turn', side: headingError };
    return { move: 'aligned' };
};
