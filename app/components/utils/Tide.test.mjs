import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateTideHeight, isTideRising, tideShare } from './Tide.js';

const at = (h, m = 0, day = 22) => new Date(2026, 11, day, h, m);
// La Rochelle: low 08:44 1.69 m, high 15:21 5.85 m, low 21:08
const low = at(8, 44);
const high = at(15, 21);
const nextLow = at(21, 8);

test('rising between a low already past and the next high (tables of the app)', () => {
    assert.equal(isTideRising(at(10, 49), high, low), true);
    assert.equal(isTideRising(at(18), high, nextLow), false);
});

test('same answer with the next two turns (signalk-tides)', () => {
    assert.equal(isTideRising(at(10, 49), high, nextLow), true);
    assert.equal(isTideRising(at(18), at(3, 40, 23), nextLow), false);
});

test('the direction always follows the heights', () => {
    for (let m = 0; m < 24 * 60; m += 10) {
        const h = (k) => estimateTideHeight(5.85, 1.69, at(0, m + k), high, low);
        if (Math.abs(h(6) - h(-6)) < 0.03) continue;
        assert.equal(isTideRising(at(0, m), high, low), h(6) > h(-6), `minute ${m}`);
    }
});

test('two hours after low water, about a fifth of the range has come back', () => {
    const h = estimateTideHeight(5.85, 1.69, at(10, 49), high, low);
    assert.ok(h > 2.5 && h < 2.75, String(h));
    assert.equal(tideShare(0), 0);
    assert.ok(Math.abs(tideShare(0.5) - 0.5) < 1e-9);
    assert.equal(tideShare(1), 1);
});
