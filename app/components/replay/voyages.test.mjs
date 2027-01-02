import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPLAY_PATHS, buildSamples, findVoyages, historySamples, mergeVoyages, tripReplay, voyageAround } from './voyages.js';

const MIN = 60000;
const M = 1 / 111195; // a metre of latitude, in degrees
const T0 = Date.UTC(2026, 6, 1, 8);

/** `minutes` at `speed` m/s to the north, one point a minute */
const leg = (points, minutes, speed, noise = () => [0, 0]) => {
    const last = points.at(-1) ?? { t: T0 - MIN, lat: 46, lon: -1.2 };
    for (let i = 1; i <= minutes; i++) {
        const [e, n] = noise(i);
        points.push({ t: last.t + i * MIN, lat: last.lat + (speed * 60 * i + n) * M, lon: -1.2 + e * M });
    }
    return points;
};
const swing = (i) => [35 * Math.sin(i / 4), 35 * Math.cos(i / 4)];

test('a day out: from the berth to the anchorage, then home, two voyages', () => {
    const points = leg(leg(leg(leg(leg([], 90, 0), 120, 2.5), 180, 0, swing), 100, -2.8), 60, 0);
    const [home, out] = findVoyages(points);
    assert.equal(findVoyages(points).length, 2);
    assert.ok(Math.abs((out.end - out.start) / MIN - 120) < 12, `${(out.end - out.start) / MIN} min`);
    assert.ok(Math.abs(out.distanceM - 18000) < 600, `${out.distanceM} m`);
    assert.ok(Math.abs(out.maxSog - 2.5) < 0.6);
    assert.ok(home.start > out.end);
});

test('swinging at anchor all day is no voyage, nor is a boat that stays home', () => {
    assert.deepEqual(findVoyages(leg([], 600, 0, swing)), []);
    assert.deepEqual(findVoyages(leg([], 600, 0)), []);
    assert.deepEqual(findVoyages([]), []);
    assert.deepEqual(findVoyages([{ t: T0, lat: 46, lon: -1.2 }]), []);
});

test('a recording paused alongside separates two outings', () => {
    const first = leg([], 60, 2);
    const second = leg([{ ...first.at(-1), t: first.at(-1).t + 20 * 3600000 }], 60, 2);
    assert.equal(findVoyages([...first, ...second]).length, 2);
});

test('a short halt does not cut a voyage', () => {
    assert.equal(findVoyages(leg(leg(leg([], 60, 2), 15, 0), 60, 2)).length, 1);
});

test('what only this display recorded stays in the list', () => {
    const server = [{ id: 's', start: 1000, end: 2000 }];
    const local = [
        { id: 'same', start: 1010, end: 1990 },
        { id: 'missed', start: 3000, end: 4000 },
        { id: 'older', start: 100, end: 1100 },
    ];
    assert.deepEqual(mergeVoyages(server, local, 900).map((v) => v.id), ['missed', 's', 'older']);
    assert.deepEqual(mergeVoyages([], local, Infinity).length, 3);
});

test('replay: instruments from the history, then this display, the course from the track', () => {
    const points = leg([], 5, 3);
    const history = [{ t: points[2].t + 2000, tws: 8 }];
    const display = points.map(({ t }) => ({ t, tws: 1, depth: 12 }));
    const samples = buildSamples(points, [history, display]);
    assert.equal(samples[2].tws, 8);
    assert.equal(samples[2].depth, 12);
    assert.ok(Math.abs(samples[2].sog - 3) < 0.01);
    assert.ok(Math.abs(Math.sin(samples[2].cog)) < 0.01);
    assert.equal(samples[2].hdg, samples[2].cog);
    assert.equal(buildSamples(points, [[]])[0].tws, undefined);
});

test('history rows: the keel depth first, the roll out of the attitude', () => {
    const at = (path) => REPLAY_PATHS.findIndex(([p]) => p === path);
    const row = Array(REPLAY_PATHS.length).fill(null);
    row[at('environment.depth.belowTransducer')] = 7;
    row[at('navigation.attitude')] = { roll: 0.2, pitch: 0 };
    assert.deepEqual(historySamples([['2026-07-01T10:00:00Z', ...row]]), [{ t: Date.UTC(2026, 6, 1, 10), depth: 7, roll: 0.2 }]);
    assert.deepEqual(historySamples(null), []);
});

test('a link names a voyage by its start, to the minute', () => {
    const voyages = [{ start: T0 + 300 * MIN, end: T0 + 400 * MIN }, { start: T0, end: T0 + 100 * MIN }];
    assert.equal(voyageAround(voyages, T0 - 30000), voyages[1]);
    assert.equal(voyageAround(voyages, T0 + 350 * MIN), voyages[0]);
    assert.equal(voyageAround(voyages, T0 + 200 * MIN), null);
});

test("Bomea's copy of a voyage replays with a speed and a course", () => {
    const track = Array.from({ length: 20 }, (_, i) => [-1.2, 46 + 150 * i * M, T0 / 1000 + 60 * i]);
    const trips = [{ id: '7', started_at: new Date(T0).toISOString(), ended_at: new Date(T0 + 19 * MIN).toISOString(), track }];
    const { voyage, samples } = tripReplay(trips, T0);
    assert.deepEqual([voyage.start, voyage.end, samples.length], [T0, T0 + 19 * MIN, 20]);
    assert.ok(Math.abs(samples[10].sog - 2.5) < 0.05);
    assert.ok(Math.abs(samples[10].hdg) < 0.01);
    assert.equal(tripReplay(trips, T0 + 90 * MIN), null);
    assert.deepEqual(tripReplay([{ ...trips[0], track: null }], T0).samples, []);
});
