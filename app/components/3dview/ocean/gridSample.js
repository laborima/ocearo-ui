/**
 * Smooth reading of a height grid. Bilinear reading makes a facet of every
 * cell (some 100 m wide on the regional models): the seabed looked folded, not
 * shaped. Catmull-Rom through the sixteen cells around gives a continuous
 * slope, held between the four nearest values: the curve can never make the
 * water look deeper than the soundings it passes through.
 *
 * @param {ArrayLike<number>} heights - rows of `width` values, NaN where not covered
 * @returns {number} NaN outside the grid or beside a hole
 */
const spline = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export const sampleGrid = (heights, width, height, fx, fy) => {
    if (!(fx >= 0 && fy >= 0 && fx <= width - 1 && fy <= height - 1)) return NaN;
    const i = Math.min(width - 2, Math.floor(fx));
    const j = Math.min(height - 2, Math.floor(fy));
    const a = fx - i;
    const b = fy - j;
    const at = j * width + i;
    const h00 = heights[at];
    const h10 = heights[at + 1];
    const h01 = heights[at + width];
    const h11 = heights[at + width + 1];
    if (i > 0 && j > 0 && i < width - 2 && j < height - 2) {
        const row = (o) => spline(heights[o - 1], heights[o], heights[o + 1], heights[o + 2], a);
        const h = spline(row(at - width), row(at), row(at + width), row(at + 2 * width), b);
        if (Number.isFinite(h)) return Math.min(Math.max(h, Math.min(h00, h10, h01, h11)), Math.max(h00, h10, h01, h11));
    }
    return (h00 * (1 - a) + h10 * a) * (1 - b) + (h01 * (1 - a) + h11 * a) * b;
};

/**
 * Where the soundings are written, in metres of a ground-fixed lattice: every
 * 120 m close to the boat, then 240 m and 480 m. A point of a wide lattice
 * belongs to the finer ones: a number never moves, more of them appear as the
 * boat comes closer. `step` is the widest lattice a point belongs to: seen
 * from far, only the widest are drawn.
 */
const RINGS = [[360, 120], [900, 240], [1500, 480]];
const WIDEST = 1920;
export const soundingSpots = (refEast, refNorth) => {
    const [fine] = RINGS.map(([, step]) => step);
    const far = RINGS[RINGS.length - 1][0];
    const spots = [];
    for (let e = Math.ceil((refEast - far) / fine); e * fine <= refEast + far; e++) {
        for (let n = Math.ceil((refNorth - far) / fine); n * fine <= refNorth + far; n++) {
            const east = e * fine - refEast;
            const north = n * fine - refNorth;
            const d = Math.hypot(east, north);
            const ring = RINGS.find(([radius]) => d <= radius);
            if (ring && (e * fine) % ring[1] === 0 && (n * fine) % ring[1] === 0) {
                let step = fine;
                while (step < WIDEST && (e * fine) % (step * 2) === 0 && (n * fine) % (step * 2) === 0) step *= 2;
                spots.push({ east, north, step });
            }
        }
    }
    return spots;
};

/**
 * Grid lines of the seabed mesh, -1..1 to -1..1: crowded around the boat (one
 * every ~9 m with the fine grid), spread out towards the edge, where it fades.
 */
export const crowd = (u) => u * (0.35 + 0.65 * Math.abs(u) ** 1.2);
/** The grid line at a place of the mesh: the inverse of `crowd` */
export const uncrowd = (x) => {
    let lo = 0;
    let hi = 1;
    const at = Math.min(1, Math.abs(x));
    for (let k = 0; k < 18; k++) {
        const mid = (lo + hi) / 2;
        if (crowd(mid) < at) lo = mid; else hi = mid;
    }
    return Math.sign(x) * (lo + hi) / 2;
};
