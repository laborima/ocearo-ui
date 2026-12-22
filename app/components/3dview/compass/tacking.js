/**
 * The two ways to work up (or down) to a mark that cannot be laid on one tack.
 * Free of React and three.js. Metres east / north, radians.
 */
const unit = (a) => ({ x: Math.sin(a), y: Math.cos(a) });

/**
 * @param {{x, y}} mark  from the boat
 * @param {number} port, starboard  headings sailed on each tack
 * @returns {null|Array<{ first: 'port'|'starboard', corner: {x, y}, legs: [number, number] }>}
 *   both routes, one turn each; null when the mark is laid without turning
 */
export const tackingRoutes = (mark, port, starboard) => {
    const p = unit(port);
    const s = unit(starboard);
    const det = p.x * s.y - p.y * s.x;
    if (Math.abs(det) < 1e-6) return null;
    const onPort = (mark.x * s.y - mark.y * s.x) / det;
    const onStarboard = (p.x * mark.y - p.y * mark.x) / det;
    if (onPort <= 0 || onStarboard <= 0) return null;
    return [
        { first: 'port', corner: { x: p.x * onPort, y: p.y * onPort }, legs: [onPort, onStarboard] },
        { first: 'starboard', corner: { x: s.x * onStarboard, y: s.y * onStarboard }, legs: [onStarboard, onPort] },
    ];
};
