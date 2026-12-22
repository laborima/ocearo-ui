import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFan, pointAhead, progress, staleReason } from './timeFan.js';

const DEG = Math.PI / 180;
const polar = (a) => 3 * Math.sin(Math.min(Math.abs(a), 100 * DEG) * 0.9);
const s = { east: 100, north: 50, course: 250 * DEG, sog: 3.4, twd: 310 * DEG, tws: 7, time: 0 };
const fan = makeFan(s, polar, 42 * DEG);
const after = (t, over) => {
    const p = pointAhead(fan, t);
    return { ...s, east: s.east + p.east, north: s.north + p.north, ...over };
};

test('the point ahead is where the present speed and course lead', () => {
    const p = pointAhead(fan, 300);
    assert.ok(Math.abs(Math.hypot(p.east, p.north) - 3.4 * 300) < 1e-6);
    assert.ok(Math.abs(Math.atan2(p.east, p.north) - (250 - 360) * DEG) < 1e-9);
});

test('the curve goes through the point ahead', () => {
    const nearest = fan.spokes.reduce((a, b) => (Math.abs(Math.sin((b.course - s.course) / 2)) < Math.abs(Math.sin((a.course - s.course) / 2)) ? b : a));
    assert.ok(Math.abs(nearest.speed - 3.4) < 0.15);
});

test('a steady boat sails into the fan without redrawing it until the first curve', () => {
    for (const t of [1, 60, 200, 299]) assert.equal(staleReason(fan, after(t)), null);
    assert.ok(Math.abs(progress(fan, after(200)) - 680) < 1e-6);
    assert.equal(staleReason(fan, after(301)), 'reached');
});

test('redrawn on the first curve, the next curves fall on the same ground', () => {
    const at = after(300);
    const next = makeFan(at, polar, 42 * DEG);
    const a = pointAhead(fan, 900);
    const b = pointAhead(next, 600);
    assert.ok(Math.hypot(fan.east + a.east - next.east - b.east, fan.north + a.north - next.north - b.north) < 1e-6);
});

test('a stopped boat never moves the curves', () => {
    const still = { ...s, sog: 0.05, course: 10 * DEG, twd: 90 * DEG, tws: 15 };
    assert.equal(staleReason(fan, still), null);
    assert.equal(staleReason(makeFan(still, polar, 42 * DEG), { ...still, course: 200 * DEG }), null);
});

test('a tack, a shift and a new speed redraw it', () => {
    assert.equal(staleReason(fan, after(10, { course: 280 * DEG })), 'turned');
    assert.equal(staleReason(fan, after(10, { twd: 340 * DEG })), 'wind');
    assert.equal(staleReason(fan, after(10, { sog: 2 })), 'speed');
    assert.equal(staleReason(makeFan({ ...s, sog: 0 }, polar, 42 * DEG), s), 'started');
});
