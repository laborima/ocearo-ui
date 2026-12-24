import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceDrift } from './mobDrift.js';

const NORTH = 0;
const EAST = Math.PI / 2;
const SOUTH = Math.PI;
const run = (track, from, to, conditions) => {
    for (let t = from; t <= to; t += 1000) track = advanceDrift(track, 0, t, conditions);
    return track;
};
const close = (a, b, eps = 1) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test('a tide that turns brings the person back', () => {
    let track = run(null, 0, 600000, { current: { drift: 1, setTrue: NORTH } });
    close(track.north, 600);
    track = run(track, 601000, 1200000, { current: { drift: 1, setTrue: SOUTH } });
    close(track.north, 0);
    assert.equal(track.vn, -1);
});

test('the wind pushes downwind at 2.5 % of its speed', () => {
    const track = run(null, 0, 100000, { tws: 10, twd: EAST });
    close(track.east, -25, 0.1);
    close(track.north, 0, 0.1);
});

test('a silent instrument keeps its last value', () => {
    let track = run(null, 0, 60000, { current: { drift: 1, setTrue: EAST } });
    track = run(track, 61000, 120000, {});
    close(track.east, 120);
});

test('a display opened late covers the time since the alarm', () => {
    close(advanceDrift(null, 0, 600000, { current: { drift: 0.5, setTrue: EAST } }).east, 300);
});

test('a display that slept uses the conditions found on return', () => {
    const track = run(null, 0, 10000, { current: { drift: 1, setTrue: NORTH } });
    const back = advanceDrift(track, 0, 610000, { current: { drift: 1, setTrue: EAST } });
    close(back.east, 600);
    close(back.north, 10);
});

test('conditions that arrive after the first steps still count', () => {
    let track = advanceDrift(null, 0, 1000, {});
    assert.equal(track.east, 0);
    track = advanceDrift(track, 0, 2000, { current: { drift: 2, setTrue: EAST } });
    close(track.east, 2, 0.01);
});

test('a clock put back does not shorten the drift already found', () => {
    const track = run(null, 0, 60000, { current: { drift: 1, setTrue: EAST } });
    const again = advanceDrift(track, 0, 55000, { current: { drift: 1, setTrue: EAST } });
    close(again.east, 60);
    assert.equal(again.at, 60000);
});
