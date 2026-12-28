import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLossWatch, LOST_MS } from './lossWatch.js';

const all = { linked: true, position: true, alongside: false };
const none = { linked: false, position: false, alongside: false };
const noGps = { ...all, position: false };

test('a server or a position lost is told after a moment, and forgotten once back', () => {
    const watch = createLossWatch();
    assert.equal(watch(all, 0), null);
    assert.equal(watch(none, 1000), null);
    assert.equal(watch(none, 1000 + LOST_MS), 'link');
    // Back, but the GPS is not: its own delay starts now
    assert.equal(watch(noGps, 20000), null);
    assert.equal(watch(noGps, 20000 + LOST_MS), 'position');
    assert.equal(watch(all, 40000), null);
});

test('a display that never had them says nothing', () => {
    const watch = createLossWatch();
    watch(none, 0);
    assert.equal(watch(none, 10 * LOST_MS), null);
    watch(noGps, 11 * LOST_MS);
    assert.equal(watch(noGps, 20 * LOST_MS), null);
});

test('alongside, a GPS switched off is not a loss', () => {
    const watch = createLossWatch();
    watch(all, 0);
    watch({ ...noGps, alongside: true }, 1000);
    assert.equal(watch({ ...noGps, alongside: true }, 5 * LOST_MS), null);
});
