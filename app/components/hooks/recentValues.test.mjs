import test from 'node:test';
import assert from 'node:assert/strict';
import { WINDOW_MS, addRecent, seedRecent, trendPerMinute } from './recentValues.js';

const NOW = Date.UTC(2026, 6, 1, 10);
const row = (secondsAgo, v) => [new Date(NOW - secondsAgo * 1000).toISOString(), v];

test('the history comes before what was sampled here, without gaps nor doubles', () => {
    const here = addRecent([], 5, NOW - 10000);
    const seeded = seedRecent(here, [row(700, 1), row(300, 2), row(200, null), row(5, 9)], NOW);
    assert.deepEqual(seeded.map(({ v }) => v), [2, 5]);
});

test('without a history nothing changes', () => {
    const here = addRecent([], 5, NOW);
    assert.equal(seedRecent(here, null, NOW), here);
    assert.equal(seedRecent(here, [], NOW), here);
});

test('ten minutes are kept', () => {
    assert.deepEqual(addRecent([{ t: NOW - WINDOW_MS - 1, v: 1 }], 2, NOW), [{ t: NOW, v: 2 }]);
});

test('shoaling is measured on the clock, not on the number of samples', () => {
    assert.equal(trendPerMinute([{ t: NOW - 60000, v: 10 }, { t: NOW - 30000, v: 9 }, { t: NOW, v: 8 }]), -2);
    // The history stops well before what is sampled here
    assert.equal(trendPerMinute([{ t: NOW - 300000, v: 30 }, { t: NOW, v: 8 }]), null);
    assert.equal(trendPerMinute([]), null);
});
