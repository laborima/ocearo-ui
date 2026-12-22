import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionPoints, seedPoints, solveFlow, traceLine, windVector } from './flowSolver.js';

const DEG = Math.PI / 180;
// Chord from the origin, `angle` off the centreline to port (x < 0), bulging to leeward
const sail = (x, y, chord, angle, camber = 0.1) => sectionPoints((u) => {
    const b = camber * chord * Math.sin(Math.PI * u);
    return { x: x - Math.sin(angle) * chord * u - Math.cos(angle) * b, y: y + Math.cos(angle) * chord * u - Math.sin(angle) * b };
});

test('a flat plate has the circulation of the theory', () => {
    const flow = solveFlow(10 * DEG, [sail(0, 0, 4, 0, 0)]);
    const total = Math.abs(flow.strength.reduce((a, b) => a + b, 0));
    assert.ok(Math.abs(total / (Math.PI * 4 * Math.sin(10 * DEG)) - 1) < 0.01, String(total));
});

test('edge-on, a flat plate changes nothing', () => {
    const flow = solveFlow(0, [sail(0, 0, 4, 0, 0)]);
    const w = flow.potential(-0.5, 2);
    assert.ok(Math.hypot(w.x - windVector(0).x, w.y - windVector(0).y) < 1e-9);
});

test('faster to leeward of the sail than to windward, on both tacks', () => {
    for (const s of [1, -1]) {
        const line = sail(0, 0, 4, 12 * DEG).map((p) => ({ x: p.x * s, y: p.y }));
        const flow = solveFlow(28 * DEG * s, [line]);
        const mid = line[7];
        const at = (x) => { const w = flow.potential(mid.x + x * s, mid.y); return Math.hypot(w.x, w.y); };
        assert.ok(at(-0.4) > 1.15, String(at(-0.4)));
        assert.ok(at(0.4) < 0.95, String(at(0.4)));
    }
});

test('the jib brings the main a wind from further ahead', () => {
    const jib = sail(0, -4.5, 5, 14 * DEG);
    const flow = solveFlow(30 * DEG, [jib]);
    const w = flow.potential(0, 0.5);
    assert.ok(Math.atan2(-w.x, w.y) < 29 * DEG);
});

test('no thread goes through a sail', () => {
    for (const awa of [25, 42, 90, 150]) {
        const main = sail(0, 0, 4.8, Math.max(4, Math.min(80, awa - 26)) * DEG);
        const flow = solveFlow(awa * DEG, [main, sail(0, -4.5, 5, Math.min(40, awa - 15) * DEG)]);
        for (const seed of seedPoints(flow)) {
            const line = traceLine(flow, seed);
            assert.equal(line.length, 101);
            for (let i = 1; i < line.length; i++) for (const { line: s } of flow.sails) for (let k = 1; k < s.length; k++) {
                const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
                const cut = o(s[k - 1], s[k], line[i - 1]) * o(s[k - 1], s[k], line[i]) < -1e-9 && o(line[i - 1], line[i], s[k - 1]) * o(line[i - 1], line[i], s[k]) < -1e-9;
                assert.ok(!cut, `awa ${awa}, point ${i}`);
            }
        }
    }
});

test('the wake is slow behind the sails, wider and slower once stalled, gone far away', () => {
    // Slowest air `d` metres downwind of the leech, and how wide it is
    const behind = (awa, angle, d) => {
        const flow = solveFlow(awa * DEG, [sail(0, 0, 4.8, angle * DEG)]);
        const { leech } = flow.sails[0];
        const { wind } = flow;
        const cut = Array.from({ length: 401 }, (_, i) => (i - 200) * 0.1)
            .map((c) => flow.loss(leech.x + wind.x * d - wind.y * c, leech.y + wind.y * d + wind.x * c));
        const loss = Math.max(...cut);
        return { loss, width: cut.filter((l) => l > loss / 2).length * 0.1 };
    };
    const attached = behind(30, 12, 3);
    const stalled = behind(150, 80, 3);
    assert.ok(attached.loss > 0.15 && attached.loss < 0.35);
    assert.ok(stalled.loss > attached.loss + 0.3 && stalled.width > attached.width * 2);
    assert.ok(behind(30, 12, -3).loss < 0.02);
    assert.ok(behind(150, 80, 150).loss < 0.05);
});
