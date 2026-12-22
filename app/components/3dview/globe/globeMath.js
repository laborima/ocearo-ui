/**
 * Geometry of the globe view, free of three.js and React so it can be tested
 * with `node --test`. Earth-centred frame (ECEF): x through 0°N 0°E, y through
 * 0°N 90°E, z through the north pole; metres, spherical Earth of the same
 * radius as the rest of the scene (convertLatLonToXY).
 */
export const EARTH_RADIUS = 6371000;
export const MAX_MERCATOR_LAT = 85.0511287798;
const RAD = Math.PI / 180;

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smoothstep = (x, a, b) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};
/** smoothstep on a logarithmic scale: ranges go from metres to thousands of km */
export const logStep = (x, a, b) => smoothstep(Math.log(x), Math.log(a), Math.log(b));
export const wrapLon = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

export const toEcef = (lat, lon, radius = EARTH_RADIUS) => {
    const c = Math.cos(lat * RAD) * radius;
    return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD) * radius];
};

/** Unit east, north and up vectors at a position */
export const enuBasis = (lat, lon) => {
    const sLat = Math.sin(lat * RAD);
    const cLat = Math.cos(lat * RAD);
    const sLon = Math.sin(lon * RAD);
    const cLon = Math.cos(lon * RAD);
    return {
        east: [-sLon, cLon, 0],
        north: [-sLat * cLon, -sLat * sLon, cLat],
        up: [cLat * cLon, cLat * sLon, sLat],
    };
};

/** Great-circle distance, metres */
export const distance = (a, b) => {
    const s = Math.sin((b.lat - a.lat) * RAD / 2) ** 2
        + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
    return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(s)));
};

/** Position `east` and `north` metres away (small steps, clamped off the poles) */
export const offsetPosition = ({ lat, lon }, east, north) => ({
    lat: clamp(lat + north / EARTH_RADIUS / RAD, -84, 84),
    lon: wrapLon(lon + east / (EARTH_RADIUS * Math.max(0.1, Math.cos(lat * RAD))) / RAD),
});

/** Point at fraction t of the way from a to b, straight in lat/lon the short way round */
export const mixPosition = (a, b, t) => ({ lat: a.lat + (b.lat - a.lat) * t, lon: wrapLon(a.lon + wrapLon(b.lon - a.lon) * t) });

/** `n + 1` positions along the great circle from a to b */
export const greatCircle = (a, b, n) => {
    const p = toEcef(a.lat, a.lon, 1);
    const q = toEcef(b.lat, b.lon, 1);
    const omega = distance(a, b) / EARTH_RADIUS;
    if (omega < 1e-9) return [a, b];
    return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        const wa = Math.sin((1 - t) * omega) / Math.sin(omega);
        const wb = Math.sin(t * omega) / Math.sin(omega);
        const v = p.map((x, k) => x * wa + q[k] * wb);
        return { lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD, lon: Math.atan2(v[1], v[0]) / RAD };
    });
};

// ── Web Mercator tiles ───────────────────────────────────────────────────────
export const tileLon = (x, z) => x / 2 ** z * 360 - 180;
export const tileLat = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) / RAD;
export const latLonToTile = (lat, lon, z) => {
    const n = 2 ** z;
    const r = clamp(lat, -MAX_MERCATOR_LAT, MAX_MERCATOR_LAT) * RAD;
    return { x: (lon + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
};

/** Bounding sphere and ground size (m) of a tile */
export const tileBounds = (z, x, y) => {
    const w = tileLon(x, z);
    const e = tileLon(x + 1, z);
    // The first and last rows are stretched to the poles (see tileGeometry)
    const n = y === 0 ? 90 : tileLat(y, z);
    const s = y === 2 ** z - 1 ? -90 : tileLat(y + 1, z);
    const center = toEcef(tileLat(y + 0.5, z), (w + e) / 2);
    let radius = 0;
    for (const lat of [n, (n + s) / 2, s, n > 0 && s < 0 ? 0 : n]) {
        for (const lon of [w, (w + e) / 2, e]) {
            const p = toEcef(lat, lon);
            radius = Math.max(radius, Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]));
        }
    }
    return { center, radius, size: 2 * Math.PI * EARTH_RADIUS / 2 ** z * Math.max(0.09, Math.cos(tileLat(y + 0.5, z) * RAD)) };
};

/**
 * Curved patch of a tile, relative to its centre (32-bit floats hold it to the
 * centimetre), with a skirt hanging from its edges: it hides the hairline gaps
 * between neighbours drawn at different zooms.
 */
export const tileGeometry = (z, x, y, center) => {
    const n = z < 4 ? 24 : z < 7 ? 12 : 6;
    const cols = n + 3; // one more on each side for the skirt
    const rows = 2 ** z;
    const positions = new Float32Array(cols * cols * 3);
    const uvs = new Float32Array(cols * cols * 2);
    const drop = EARTH_RADIUS * Math.min(0.02, 0.06 / 2 ** z);
    for (let j = 0; j < cols; j++) {
        for (let i = 0; i < cols; i++) {
            const u = clamp((i - 1) / n, 0, 1);
            const v = clamp((j - 1) / n, 0, 1);
            const skirt = i === 0 || j === 0 || i === cols - 1 || j === cols - 1;
            // Web Mercator stops at 85°: the polar rows close the cap instead of a skirt
            const pole = j === 0 && y === 0 ? 90 : j === cols - 1 && y === rows - 1 ? -90 : null;
            const p = toEcef(pole ?? tileLat(y + v, z), tileLon(x + u, z), EARTH_RADIUS - (skirt && pole === null ? drop : 0));
            const k = j * cols + i;
            positions.set([p[0] - center[0], p[1] - center[1], p[2] - center[2]], k * 3);
            uvs.set([u, v], k * 2);
        }
    }
    const index = new Uint16Array((cols - 1) * (cols - 1) * 6);
    let k = 0;
    for (let j = 0; j < cols - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
            const a = j * cols + i;
            index.set([a, a + cols, a + 1, a + 1, a + cols, a + cols + 1], k);
            k += 6;
        }
    }
    return { positions, uvs, index };
};

/** Whether a sphere on the surface rises above the horizon of a camera (ECEF) */
export const aboveHorizon = (camera, center, radius) => {
    const d = Math.hypot(...camera);
    if (d <= EARTH_RADIUS || radius >= EARTH_RADIUS) return true;
    const c = Math.hypot(...center);
    const cos = clamp((camera[0] * center[0] + camera[1] * center[1] + camera[2] * center[2]) / (d * c), -1, 1);
    return Math.acos(cos) < Math.acos(EARTH_RADIUS / d) + Math.asin(Math.min(1, radius / EARTH_RADIUS));
};

// ── Camera ───────────────────────────────────────────────────────────────────
/** Camera distance (m) where the boat view hands over to the globe */
export const ENTER_RANGE = 3500;
/** The boat view has fully dissolved into the map here */
export const FULL_RANGE = 9000;
/** Whole Earth in the picture */
export const GLOBE_RANGE = 10500000;
export const MAX_RANGE = 22000000;

/**
 * The view turns from the boat's (tilted, facing where the crew looked) to a
 * map's (from above, north up) as it climbs. A pure function of the range, so
 * coming back down retraces the way up without a jump.
 */
export const viewAngles = (range, tilt, azimuth) => ({
    tilt: tilt * (1 - logStep(range, 6000, 2500000)),
    azimuth: azimuth * (1 - logStep(range, 20000, 1500000)),
});

/** Camera position and axes (ECEF) looking at `focus` from `range` metres */
export const cameraPose = (focus, range, tilt, azimuth) => {
    const { east, north, up } = enuBasis(focus.lat, focus.lon);
    const target = toEcef(focus.lat, focus.lon);
    const sa = Math.sin(azimuth);
    const ca = Math.cos(azimuth);
    const forward = east.map((e, i) => e * sa + north[i] * ca);
    const right = east.map((e, i) => e * ca - north[i] * sa);
    const st = Math.sin(tilt);
    const ct = Math.cos(tilt);
    const back = up.map((u, i) => u * ct - forward[i] * st);
    const top = up.map((u, i) => u * st + forward[i] * ct);
    return { position: target.map((p, i) => p + back[i] * range), right, top, back };
};
