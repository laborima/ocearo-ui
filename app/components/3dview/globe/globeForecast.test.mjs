import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The app's own imports have no extension
registerHooks({ resolve: (s, c, next) => { try { return next(s, c); } catch { return next(`${s}.js`, c); } } });
const { COLS, ROWS, STEP_LAT, STEP_LON, forecastGrid, forecastUrl, ownWindField, parseForecast, sampleForecast } = await import('./globeForecast.js');

const grid = forecastGrid({ lat: 46.12, lon: -1.23 });
const points = (speed, from, rain) => Array.from({ length: COLS * ROWS }, (_, k) => ({
    hourly: { time: ['a'], wind_speed_10m: [speed], wind_direction_10m: [from], precipitation: [rain(k % COLS, Math.floor(k / COLS))] },
}));

test('the grid holds the boat and one request asks for all of it', () => {
    assert.ok(grid.south < 46 && grid.south + grid.spanLat > 46 && grid.west < -1 && grid.west + grid.spanLon > -1);
    assert.equal(new URL(forecastUrl(grid)).searchParams.get('latitude').split(',').length, COLS * ROWS);
});

test('a westerly blows towards the east', () => {
    const f = parseForecast(grid, points(10, 270, () => 0));
    assert.ok(Math.abs(sampleForecast(f, f.u[0], 46.3, -1.7) - 10) < 1e-4);
    assert.ok(Math.abs(sampleForecast(f, f.v[0], 46.3, -1.7)) < 1e-4);
});

test('values are met at the nodes, and none is given outside', () => {
    const f = parseForecast(grid, points(5, 0, (i, j) => i + 10 * j));
    assert.ok(Math.abs(sampleForecast(f, f.rain[0], grid.south + 3 * STEP_LAT, grid.west + 4 * STEP_LON) - 34) < 1e-4);
    assert.equal(sampleForecast(f, f.rain[0], grid.south - 1, 0), null);
    assert.equal(sampleForecast(f, f.rain[0], 46, 100), null);
});

test('a grid over the date line stays in one piece', () => {
    const g = forecastGrid({ lat: -17, lon: 179 });
    const f = parseForecast(g, points(5, 0, (i) => i));
    assert.ok(Math.abs(sampleForecast(f, f.rain[0], -17, 179) - 12.5 / STEP_LON) < 1e-4);
    assert.ok(Math.abs(sampleForecast(f, f.rain[0], -17, -179) - 14.5 / STEP_LON) < 1e-4);
});

test("without a forecast, the boat's wind blows everywhere the same way", () => {
    const f = ownWindField({ lat: 46.12, lon: -1.23 }, 8, Math.PI);
    assert.ok(Math.abs(sampleForecast(f, f.v[0], 48, -4) - 8) < 1e-4);
    assert.ok(Math.abs(sampleForecast(f, f.u[0], 48, -4)) < 1e-4);
});
