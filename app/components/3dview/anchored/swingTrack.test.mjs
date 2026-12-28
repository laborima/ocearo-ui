import test from 'node:test';
import assert from 'node:assert/strict';
import { appendTrack, joinSwing } from './swingTrack.js';

const run = (from, n) => Array.from({ length: n }, (_, i) => ({ t: from + i, lat: 46, lon: -1 }));

test('only the points newer than the last one are added', () => {
    const points = appendTrack(appendTrack([], run(0, 10)), run(5, 10));
    assert.deepEqual(points.map((p) => p.t), run(0, 15).map((p) => p.t));
    assert.deepEqual(points[0], { t: 0, latitude: 46, longitude: -1 });
});

test('a long stay keeps its beginning and its end', () => {
    let points = [];
    for (let i = 0; i < 50; i++) points = appendTrack(points, run(i * 500, 500));
    assert.ok(points.length <= 3000);
    assert.equal(points[0].t, 0);
    assert.equal(points.at(-1).t, 24999);
});

test('the stay before a restart of ocearo-core comes from the server', () => {
    const times = (recorded, core) => joinSwing(recorded.map((t) => ({ t })), core.map((t) => ({ t }))).map(({ t }) => t);
    assert.deepEqual(times([1, 2, 3, 4], [3, 3.5, 4]), [1, 2, 3, 3.5, 4]);
    assert.deepEqual(times([1, 2], []), [1, 2]);
    assert.deepEqual(times([], [1, 2]), [1, 2]);
});
