import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyForecast } from './dailyForecast.js';

const now = new Date(2026, 11, 28, 15);
const hourly = Array.from({ length: 96 }, (_, h) => ({ date: new Date(2026, 11, 28, 15 + h).toISOString() }));

test('one entry per day from tomorrow, the closest to noon', () => {
    const days = dailyForecast(hourly, now).map((d) => new Date(d.date));
    assert.deepEqual(days.map((d) => [d.getDate(), d.getHours()]), [[29, 12], [30, 12], [31, 12]]);
});

test('a shorter forecast gives fewer days, never the next hours', () => {
    assert.equal(dailyForecast(hourly.slice(0, 48), now).length, 2);
    assert.equal(dailyForecast(hourly.slice(0, 5), now).length, 0);
});

test('entries without a date and no forecast at all', () => {
    assert.deepEqual(dailyForecast([{ date: null }, {}, { date: 'x' }], now), []);
    assert.deepEqual(dailyForecast(undefined, now), []);
});
