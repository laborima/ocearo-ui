import test from 'node:test';
import assert from 'node:assert/strict';
import { tackingRoutes } from './tacking.js';

const DEG = Math.PI / 180;

test('a mark dead upwind: two equal legs, whichever tack comes first', () => {
    const [a, b] = tackingRoutes({ x: 0, y: 1000 }, 45 * DEG, -45 * DEG);
    assert.ok(Math.abs(a.legs[0] - 707.1) < 0.1 && Math.abs(a.legs[1] - 707.1) < 0.1);
    assert.ok(a.corner.x > 0 && b.corner.x < 0);
    assert.ok(Math.abs(a.corner.x + b.corner.x) < 1e-6);
});

test('both routes end on the mark', () => {
    const mark = { x: -300, y: 900 };
    const headings = { port: 40 * DEG, starboard: -48 * DEG };
    for (const r of tackingRoutes(mark, headings.port, headings.starboard)) {
        const h = headings[r.first === 'port' ? 'starboard' : 'port'];
        assert.ok(Math.hypot(r.corner.x + Math.sin(h) * r.legs[1] - mark.x, r.corner.y + Math.cos(h) * r.legs[1] - mark.y) < 1e-6);
    }
});

test('a mark laid on one tack needs no turn', () => {
    assert.equal(tackingRoutes({ x: 1000, y: 100 }, 45 * DEG, -45 * DEG), null);
});
