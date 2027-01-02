/**
 * How the AIS vessels are shown on the maps of the zoomed out view. Free of
 * React and three.js, to be tested with `node --test`.
 */

// Slower than this (m/s, half a knot) she is moored or anchored: no course to draw
const UNDER_WAY = 0.25;

export const isUnderWay = ({ sog, course }) => sog > UNDER_WAY && Number.isFinite(course);

/**
 * What a vessel is drawn as, by what she means for us, with the colour of her
 * 3D model. `size` in pixels, `tap` the radius that answers a finger, `rank`
 * the drawing order, the last ones over the others.
 */
const LOOKS = {
    giveWay: { color: 'vesselDanger', size: 32, tap: 34, rank: 5 },
    yields: { color: 'vesselYields', size: 32, tap: 34, rank: 4 },
    selected: { color: 'route', size: 30, tap: 30, rank: 3 },
    close: { color: 'vesselClose', size: 26, tap: 30, rank: 2 },
    underWay: { color: 'vessel', size: 26, tap: 30, rank: 1 },
    still: { color: 'vessel', size: 10, tap: 20, rank: 0 },
};
export const lookOf = (target, status, selected) =>
    LOOKS[status === 'giveWay' || status === 'yields' ? status : selected ? 'selected' : !isUnderWay(target) ? 'still' : status === 'close' ? 'close' : 'underWay'];

// [height of the view up to (m), minutes of course drawn ahead]
const AHEAD = [[8000, 6], [25000, 12], [70000, 30], [Infinity, 60]];

/** Minutes drawn ahead of every vessel, ours included: the same for all, or they could not be compared */
export const minutesAhead = (range) => AHEAD.find(([upTo]) => range <= upTo)[1];

/**
 * The vessel under a tap: the nearest one, a collision course before the
 * vessels moored around it.
 *
 * @param {Array<{ x, y, look }>} marks - on the screen, in pixels
 * @returns the mark, or null
 */
export const pickMark = (marks, x, y) => {
    let best = null;
    let least = Infinity;
    for (const mark of marks) {
        const d = Math.hypot(mark.x - x, mark.y - y);
        const share = d / mark.look.tap - mark.look.rank * 0.05;
        if (d <= mark.look.tap && share < least) {
            best = mark;
            least = share;
        }
    }
    return best;
};
