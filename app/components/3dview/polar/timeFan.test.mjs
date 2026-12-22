import test from 'node:test';
import assert from 'node:assert/strict';
import { fanSize, idealCourse, makeFan, pointAhead, progress, staleReason } from './timeFan.js';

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

test('a boat put somewhere else gets a new fan, a drifting one does not', () => {
    const back = pointAhead(fan, 600);
    assert.equal(staleReason(fan, { ...s, east: s.east - back.east, north: s.north - back.north }), 'moved');
    assert.equal(staleReason(fan, { ...s, east: s.east + back.north, north: s.north - back.east }), 'moved');
    assert.equal(staleReason(fan, after(200, { east: after(200).east + 60 })), null);
});

test('the diagram goes all round, the no-go zone marked', () => {
    assert.ok(fan.spokes.some((k) => k.noGo) && fan.spokes.some((k) => !k.noGo));
    const span = fan.spokes[fan.spokes.length - 1].course - fan.spokes[0].course;
    assert.ok(Math.abs(span - 2 * Math.PI) < 1e-9);
});

test('readable from the boat, never larger than the chart', () => {
    const reach = 3000;
    assert.ok(reach * fanSize(reach, 20) >= 30 && reach * fanSize(reach, 20) < 60);
    assert.ok(fanSize(reach, 200) > fanSize(reach, 90));
    assert.equal(fanSize(reach, 50000), 1);
    assert.equal(fanSize(10, 20), 1);
});

test('the best course: the waypoint first, else the wind; the turn takes the short way', () => {
    const wind = idealCourse({ heading: 350 * DEG, targetHeading: 10 * DEG, upwind: true });
    assert.equal(wind.kind, 'upwind');
    assert.ok(Math.abs(wind.turn - 20 * DEG) < 1e-9);
    const mark = idealCourse({ heading: 0, targetHeading: 10 * DEG, upwind: true, vmc: { best: { heading: -30 * DEG } } });
    assert.equal(mark.kind, 'waypoint');
    assert.ok(mark.turn < 0);
    assert.equal(idealCourse({ heading: 0 }), null);
});
