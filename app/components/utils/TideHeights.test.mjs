import test from 'node:test';
import assert from 'node:assert/strict';
import { tideHeightAt, tideHeightsFrom } from './TideHeights.js';

const day = (start, values) => ({ properties: { extremes: [], heights: { start, step: 900, values } } });
const collection = {
    b: day('2026-12-29T00:30:00.000Z', [3, 4]),
    a: day('2026-12-29T00:00:00.000Z', [1, 2]),
};
const at = (iso) => new Date(iso);

test('heights of all the days, in order', () => {
    assert.deepEqual(tideHeightsFrom(collection).map(({ height }) => height), [1, 2, 3, 4]);
});

test('read between two values, and nothing outside', () => {
    const heights = tideHeightsFrom(collection);
    assert.equal(tideHeightAt(heights, at('2026-12-29T00:00:00Z')), 1);
    assert.equal(tideHeightAt(heights, at('2026-12-29T00:22:30Z')), 2.5);
    assert.equal(tideHeightAt(heights, at('2026-12-28T23:59:00Z')), null);
    assert.equal(tideHeightAt(heights, at('2026-12-29T00:46:00Z')), null);
});

test('no heights from a plugin that gives none', () => {
    assert.deepEqual(tideHeightsFrom({ a: { properties: { extremes: [] } } }), []);
    // The original signalk-tides answers a single forecast
    assert.deepEqual(tideHeightsFrom({ datum: 'LAT', units: 'meters', station: { name: 'x' }, extremes: [{ level: 1 }] }), []);
    assert.deepEqual(tideHeightsFrom(null), []);
});
