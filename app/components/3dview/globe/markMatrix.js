import { EARTH_RADIUS, enuBasis, toEcef } from './globeMath';

/** Matrix of a flat mark on the ground (x right, y ahead), `width` metres wide and `length` long */
export const markMatrix = (out, { lat, lon }, course, width, length = width) => {
    const { east, north, up } = enuBasis(lat, lon);
    const p = toEcef(lat, lon, EARTH_RADIUS);
    const s = Math.sin(course);
    const c = Math.cos(course);
    return out.set(
        (east[0] * c - north[0] * s) * width, (east[0] * s + north[0] * c) * length, up[0] * width, p[0],
        (east[1] * c - north[1] * s) * width, (east[1] * s + north[1] * c) * length, up[1] * width, p[1],
        (east[2] * c - north[2] * s) * width, (east[2] * s + north[2] * c) * length, up[2] * width, p[2],
        0, 0, 0, 1,
    );
};

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const set = (out, x, y, z, p) => out.set(x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2], 0, 0, 0, 1);

/**
 * Matrix of a mark that faces the camera, pointing where `course` goes on the
 * screen: seen aslant, a mark flat on the ground is a thin line.
 * @param {{ right, top, back }} axes - of the camera (see cameraPose)
 */
export const facingMatrix = (out, { lat, lon }, course, size, { right, top, back }) => {
    const { east, north } = enuBasis(lat, lon);
    const ahead = east.map((e, i) => e * Math.sin(course) + north[i] * Math.cos(course));
    const angle = Math.atan2(dot(ahead, right), dot(ahead, top));
    const y = right.map((r, i) => (r * Math.sin(angle) + top[i] * Math.cos(angle)) * size);
    const x = right.map((r, i) => (r * Math.cos(angle) - top[i] * Math.sin(angle)) * size);
    return set(out, x, y, back.map((b) => b * size), toEcef(lat, lon));
};

/** Matrix of a unit square stretched from one position to another, `width` metres wide as seen by the camera */
export const lineMatrix = (out, from, to, width, camera) => {
    const a = toEcef(from.lat, from.lon);
    const b = toEcef(to.lat, to.lon);
    const y = b.map((v, i) => v - a[i]);
    const middle = a.map((v, i) => (v + b[i]) / 2);
    const back = unit(camera.map((v, i) => v - middle[i]));
    const x = unit(cross(y, back)).map((v) => v * width);
    return set(out, x, y, back, middle);
};
