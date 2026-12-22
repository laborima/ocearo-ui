import test from 'node:test';
import assert from 'node:assert/strict';
import { crowd, sampleGrid, soundingSpots, uncrowd } from './gridSample.js';

const W = 6;
const grid = (f) => Float32Array.from({ length: W * W }, (_, k) => f(k % W, Math.floor(k / W)));

test('passes through the values and follows a slope', () => {
    const g = grid((x, y) => 2 * x - y);
    assert.equal(sampleGrid(g, W, W, 2, 3), 1);
    assert.ok(Math.abs(sampleGrid(g, W, W, 2.4, 2.7) - (4.8 - 2.7)) < 1e-5);
    assert.ok(Math.abs(sampleGrid(g, W, W, 0.5, 0.5) - 0.5) < 1e-5);
});

test('never deeper nor shallower than the cells around', () => {
    const g = grid((x, y) => (x === 2 && y === 2 ? -1 : -20));
    for (let a = 0; a <= 5; a += 0.1) for (let b = 0; b <= 5; b += 0.1) {
        const h = sampleGrid(g, W, W, a, b);
        assert.ok(h >= -20 && h <= -1, `${a},${b}: ${h}`);
    }
});

test('NaN outside the grid and in a hole, bilinear beside one', () => {
    const g = grid((x) => (x === 0 ? NaN : -5));
    assert.ok(Number.isNaN(sampleGrid(g, W, W, 5.1, 1)));
    assert.ok(Number.isNaN(sampleGrid(g, W, W, 0.5, 2)));
    assert.equal(sampleGrid(g, W, W, 1.5, 2.5), -5);
});

test('soundings stay on the same ground as the boat moves', () => {
    const at = (e, n) => new Set(soundingSpots(e, n).map((s) => `${Math.round(s.east + e)},${Math.round(s.north + n)}`));
    const a = at(1000, 2000);
    const b = at(1050, 2000);
    const kept = [...a].filter((k) => b.has(k)).length;
    assert.ok(kept / a.size > 0.85);
    assert.ok(a.size < 120);
    assert.ok(soundingSpots(0, 0).find((s) => s.east === 0 && s.north === 0).step > soundingSpots(0, 0).find((s) => s.east === 120 && s.north === 0).step);
});

test('uncrowd undoes crowd, edges included', () => {
    for (const u of [-1, -0.6, 0, 0.02, 0.5, 1]) assert.ok(Math.abs(uncrowd(crowd(u)) - u) < 1e-4);
});
