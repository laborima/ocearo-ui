import test from 'node:test';
import assert from 'node:assert/strict';
import { forecastAt } from './forecast.js';

const list = [0, 1, 2, 3].map((h) => ({ date: new Date(Date.UTC(2026, 11, 1, 10 + h)).toISOString(), h }));

test('the forecast shown is the one of the hour, not the first of the list', () => {
    assert.equal(forecastAt(list, new Date(Date.UTC(2026, 11, 1, 12, 10))).h, 2);
});

test('an old list gives nothing', () => {
    assert.equal(forecastAt(list, new Date(Date.UTC(2026, 11, 3, 12))), null);
    assert.equal(forecastAt([{ date: null }], new Date()), null);
    assert.equal(forecastAt([], new Date()), null);
});
