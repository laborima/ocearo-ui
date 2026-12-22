/**
 * Forecast around the boat for the globe: wind and rain on a grid of a few
 * hundred kilometres, hourly over 48 h, from Open-Meteo (as the wind layer of
 * the boat view, and with the same offline copy). Free of React and three.js.
 */
import { cachedFetch } from '../../utils/offlineCache.js';
import { dropPast } from '../meteo/dropPast.js';

// Open-Meteo counts every point as a request, under an hourly limit
export const COLS = 11;
export const ROWS = 9;
export const STEP_LON = 2.5;
export const STEP_LAT = 2;
const HOURS = 48;

/** Grid centred on the boat, rounded so that sailing on reuses it */
export const forecastGrid = ({ lat, lon }) => {
    const spanLat = STEP_LAT * (ROWS - 1);
    const south = Math.max(-84, Math.min(84 - spanLat, Math.round(lat) - spanLat / 2));
    return { south, west: Math.round(lon) - STEP_LON * (COLS - 1) / 2, spanLat, spanLon: STEP_LON * (COLS - 1) };
};

export const forecastUrl = (grid) => {
    const lats = [];
    const lons = [];
    for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
            lats.push((grid.south + j * STEP_LAT).toFixed(1));
            lons.push(((((grid.west + i * STEP_LON + 180) % 360) + 360) % 360 - 180).toFixed(1));
        }
    }
    return `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}`
        + `&hourly=wind_speed_10m,wind_direction_10m,precipitation&wind_speed_unit=ms&forecast_hours=${HOURS}&timezone=GMT`;
};

/** { ...grid, start (ms), hours, u, v (m/s, blowing towards), rain (mm/h): Float32Array[hour][ROWS * COLS] } */
export const parseForecast = (grid, data) => {
    const hours = data[0]?.hourly?.time?.length ?? 0;
    const table = (read) => Array.from({ length: hours }, (_, h) => Float32Array.from(data, (p) => read(p.hourly, h)));
    const from = (hourly, h) => (hourly.wind_direction_10m[h] ?? 0) * Math.PI / 180;
    return {
        ...grid, hours, start: Date.parse(`${data[0]?.hourly?.time?.[0]}Z`),
        u: table((p, h) => -(p.wind_speed_10m[h] ?? 0) * Math.sin(from(p, h))),
        v: table((p, h) => -(p.wind_speed_10m[h] ?? 0) * Math.cos(from(p, h))),
        rain: table((p, h) => p.precipitation[h] ?? 0),
    };
};

/** The boat's own wind (m/s, blowing from `twd` rad) everywhere, when no forecast can be had */
export const ownWindField = (boat, tws, twd) => {
    const table = (value) => [new Float32Array(COLS * ROWS).fill(value)];
    return { ...forecastGrid(boat), hours: 1, own: true, u: table(-tws * Math.sin(twd)), v: table(-tws * Math.cos(twd)), rain: table(0) };
};

let last = { url: null, at: 0, field: null };
export const fetchForecast = async (boat) => {
    const grid = forecastGrid(boat);
    const url = forecastUrl(grid);
    if (last.url === url && Date.now() - last.at < 60 * 60 * 1000) return dropPast(last.field);
    const res = await cachedFetch(url, { kind: 'forecast' });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const field = parseForecast(grid, await res.json());
    if (!field.hours) throw new Error('Open-Meteo: empty forecast');
    const ahead = dropPast(field);
    last = { url, at: Date.now(), field: ahead };
    return ahead;
};

const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** Smooth value of a table at (lon, lat), null outside of the grid */
export const sampleForecast = (field, table, lat, lon) => {
    const x = (((lon - field.west) % 360) + 360) % 360 / STEP_LON;
    const y = (lat - field.south) / STEP_LAT;
    if (x > COLS - 1 || y < 0 || y > ROWS - 1) return null;
    const i = Math.min(COLS - 2, Math.floor(x));
    const j = Math.min(ROWS - 2, Math.floor(y));
    const at = (c, r) => table[Math.min(ROWS - 1, Math.max(0, r)) * COLS + Math.min(COLS - 1, Math.max(0, c))];
    const row = (r) => cubic(at(i - 1, r), at(i, r), at(i + 1, r), at(i + 2, r), x - i);
    return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), y - j);
};
