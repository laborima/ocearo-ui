/**
 * Voyages found in a track the server recorded, and what a replay needs of
 * them. Pure: see voyageSource.js for where the data comes from.
 */

// A stop: the boat stays within this circle (it swings at anchor) this long
const STOP_RADIUS_M = 100;
const STOP_MS = 30 * 60 * 1000;
const MIN_VOYAGE_MS = 5 * 60 * 1000;
const MIN_REACH_M = 300;
// The last metres to the berth, inside the circle of the stop
const APPROACH_MS = 3 * 60 * 1000;

const R = 6371000;
const toRad = (d) => d * Math.PI / 180;

/** East and north metres from a to b */
const offset = (a, b) => [
    R * toRad(((b.lon - a.lon + 540) % 360) - 180) * Math.cos(toRad((a.lat + b.lat) / 2)),
    R * toRad(b.lat - a.lat),
];
const distanceM = (a, b) => Math.hypot(...offset(a, b));

/** [first, last] indexes of the stretches where the boat was under way */
const runsOf = (points) => {
    const runs = [];
    let start = 0;
    const close = (end) => { if (end > start) runs.push([start, end]); };
    let i = 0;
    while (i < points.length) {
        // Nothing recorded for long: the plugin pauses alongside
        if (i > start && points[i].t - points[i - 1].t > STOP_MS) {
            close(i - 1);
            start = i;
        }
        let j = i + 1;
        while (j < points.length && points[j].t - points[j - 1].t <= STOP_MS && distanceM(points[i], points[j]) <= STOP_RADIUS_M) j++;
        if (points[j - 1].t - points[i].t >= STOP_MS) {
            close(i);
            start = j - 1;
            i = j;
        } else {
            i++;
        }
    }
    close(points.length - 1);
    return runs;
};

/**
 * Voyages in a track, newest first, in the shape of voyageStore's.
 *
 * @param {Array<{t, lat, lon}>} points - in time order
 * @returns {Array<{id, start, end, distanceM, maxSog, samples, source}>}
 */
export const findVoyages = (points) => runsOf(points).flatMap(([first, last]) => {
    let reach = 0;
    for (let i = first; i <= last; i++) reach = Math.max(reach, distanceM(points[first], points[i]));
    if (reach < MIN_REACH_M || points[last].t - points[first].t < MIN_VOYAGE_MS) return [];

    let a = first;
    let b = last;
    while (a > 0 && points[first].t - points[a - 1].t <= APPROACH_MS) a--;
    while (b < points.length - 1 && points[b + 1].t - points[last].t <= APPROACH_MS) b++;
    let length = 0;
    let maxSog = 0;
    for (let i = a + 1; i <= b; i++) {
        const step = distanceM(points[i - 1], points[i]);
        length += step;
        const dt = (points[i].t - points[i - 1].t) / 1000;
        // Two fixes a moment apart say little about the speed
        if (dt >= 10) maxSog = Math.max(maxSog, step / dt);
    }
    return [{ id: `server:${points[a].t}`, start: points[a].t, end: points[b].t, distanceM: length, maxSog, samples: b - a + 1, source: 'server' }];
}).reverse();

/**
 * The server's voyages with those only this display has recorded, newest
 * first. From `since` on (the server's first point) the server's stand for
 * the same outing.
 */
export const mergeVoyages = (server, local, since) => [
    ...server,
    ...local.filter((l) => l.start < since || !server.some((s) => l.start < s.end && l.end > s.start)),
].sort((a, b) => b.start - a.start);

/** History API paths of a replay, and the sample field of each */
export const REPLAY_PATHS = [
    ['navigation.headingTrue', 'hdg'],
    ['navigation.courseOverGroundTrue', 'cog'],
    ['navigation.speedOverGround', 'sog'],
    ['navigation.speedThroughWater', 'stw'],
    ['environment.wind.speedTrue', 'tws'],
    ['environment.wind.angleTrueWater', 'twa'],
    ['environment.wind.directionTrue', 'twd'],
    ['environment.wind.speedApparent', 'aws'],
    ['environment.wind.angleApparent', 'awa'],
    ['steering.rudderAngle', 'rud'],
    ['environment.depth.belowKeel', 'depth'],
    ['environment.depth.belowTransducer', 'depth'],
    ['navigation.attitude', 'roll'],
];

/** Rows of getHistoryValues for REPLAY_PATHS as samples */
export const historySamples = (rows) => (rows ?? []).map(([time, ...values]) => {
    const sample = { t: Date.parse(time) };
    REPLAY_PATHS.forEach(([, field], i) => {
        const value = field === 'roll' ? values[i]?.roll : values[i];
        if (Number.isFinite(value)) sample[field] ??= value;
    });
    return sample;
}).filter((s) => Number.isFinite(s.t));

const FIELDS = [...new Set(REPLAY_PATHS.map(([, field]) => field))];
// Further than this from a point, a measurement is not of that place
const MAX_AGE_MS = 60000;
// Speed and course worked out over at least this long, or the noise of the
// GPS shows
const HALF_WINDOW_MS = 10000;
const MIN_COURSE_SOG = 0.3;

/** Reads, for increasing times, the nearest sample of a list in time order */
const nearestIn = (samples) => {
    let i = 0;
    return (t) => {
        while (i < samples.length - 1 && Math.abs(samples[i + 1].t - t) <= Math.abs(samples[i].t - t)) i++;
        return samples[i] && Math.abs(samples[i].t - t) <= MAX_AGE_MS ? samples[i] : null;
    };
};

/**
 * Samples of a replay from the server's track: the position from it, the
 * instruments from the first of `sources` that has them, and the speed, the
 * course and the heading from the track itself when nobody has.
 *
 * @param {Array<{t, lat, lon}>} points
 * @param {Array<Array<Object>>} sources - lists of samples, best first
 */
export const buildSamples = (points, sources) => {
    const readers = sources.map(nearestIn);
    let before = 0;
    let after = 0;
    let course;
    return points.map((point, i) => {
        while (before < i - 1 && point.t - points[before + 1].t >= HALF_WINDOW_MS) before++;
        after = Math.max(after, Math.min(i + 1, points.length - 1));
        while (after < points.length - 1 && points[after].t - point.t < HALF_WINDOW_MS) after++;
        const [east, north] = offset(points[before], points[after]);
        const dt = (points[after].t - points[before].t) / 1000;
        const sog = dt > 0 ? Math.hypot(east, north) / dt : 0;
        if (course === undefined || sog >= MIN_COURSE_SOG) course = (Math.atan2(east, north) + 2 * Math.PI) % (2 * Math.PI);

        const sample = { t: point.t, lat: point.lat, lon: point.lon };
        for (const read of readers) {
            const measured = read(point.t);
            if (measured) FIELDS.forEach((field) => { if (Number.isFinite(measured[field])) sample[field] ??= measured[field]; });
        }
        sample.sog ??= sog;
        sample.cog ??= course;
        sample.hdg ??= sample.cog;
        return sample;
    });
};

const LINK_TOLERANCE_MS = 60000;

/** The voyage under way at a time, a minute early or late: the recorders do not all start at the same point */
export const voyageAround = (voyages, time) => voyages.find((v) => time >= v.start - LINK_TOLERANCE_MS && time <= v.end + LINK_TOLERANCE_MS) ?? null;

/**
 * Bomea's copy of the voyage that started then, ready to replay.
 *
 * @param {Array<{id, started_at, ended_at, track: Array<[lon, lat, s]>}>} trips - of its /boats/<id>/sync
 */
export const tripReplay = (trips, time) => {
    const voyages = trips.map((trip) => ({ id: `bomea:${trip.id}`, start: Date.parse(trip.started_at), end: Date.parse(trip.ended_at), source: 'bomea', track: trip.track }));
    const found = voyageAround(voyages, time);
    if (!found) return null;
    const { track, ...voyage } = found;
    const points = (track ?? []).filter((p) => p.length >= 3 && p.every(Number.isFinite)).map(([lon, lat, s]) => ({ t: s * 1000, lat, lon }));
    return { voyage, samples: buildSamples(points, []) };
};
