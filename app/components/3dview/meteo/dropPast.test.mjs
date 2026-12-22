import test from 'node:test';
import assert from 'node:assert/strict';
import { dropPast } from './dropPast.js';

const H = 3600 * 1000;
const start = Date.UTC(2026, 11, 22, 8);
const field = { start, hours: 4, u: [0, 1, 2, 3], v: [4, 5, 6, 7], rain: [8, 9, 10, 11] };

test('within its first hour a forecast is left as it is', () => {
    assert.equal(dropPast(field, start + 0.9 * H), field);
    assert.equal(dropPast(field, start - H), field);
});

test('hour 0 is now in a copy two hours old', () => {
    const f = dropPast(field, start + 2.5 * H);
    assert.deepEqual([f.start, f.hours, f.u, f.v, f.rain], [start + 2 * H, 2, [2, 3], [6, 7], [10, 11]]);
    assert.equal(field.hours, 4);
});

test('a forecast that is over is refused', () => {
    assert.equal(dropPast(field, start + 3.9 * H).hours, 1);
    assert.throws(() => dropPast(field, start + 4 * H));
});
