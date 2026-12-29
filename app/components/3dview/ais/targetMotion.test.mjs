import test from 'node:test';
import assert from 'node:assert/strict';
import { correctionShare, isOutdated, predictScenePosition } from './targetMotion.js';

const NOW = Date.UTC(2026, 11, 29, 12);
const STILL = { vx: 0, vy: 0, fixAt: NOW, scale: 1 };

test('a target goes on by her course and speed, for three minutes at most', () => {
    const target = { sceneX: 0, sceneZ: 0, sog: 5, course: Math.PI / 2 };
    const after = (s) => Math.round(predictScenePosition({ ...target, positionAt: NOW - s * 1000 }, STILL, NOW).x);
    assert.deepEqual([after(0), after(60), after(180), after(600)], [0, 300, 900, 900]);
});

test('an internet feed minutes late does not take a vessel back', () => {
    const live = { positionAt: NOW - 10000 };
    assert.equal(isOutdated(live, NOW - 110000, NOW), true);
    assert.equal(isOutdated(live, NOW, NOW), false);
    assert.equal(isOutdated(live, NOW - 12000, NOW), false);
    // Our own source has fallen silent, or nothing was known yet
    assert.equal(isOutdated({ positionAt: NOW - 90000 }, NOW - 110000, NOW), false);
    assert.equal(isOutdated({ positionAt: 0 }, NOW - 110000, NOW), false);
});

test('a vessel never crosses the screen at full speed to catch up', () => {
    // 60 frames a second, reports of a feed every 5 minutes at 12 knots
    for (const gap of [5, 39, 60, 700, 13000]) {
        let left = gap;
        let fastest = 0;
        for (let frame = 0; frame < 60; frame += 1) {
            const step = left * correctionShare(left, 1 - Math.exp(-4 / 60));
            if (step < left) fastest = Math.max(fastest, step);
            left -= step;
        }
        assert.ok(fastest < 3, `${gap}: ${fastest} units in a frame`);
    }
});
