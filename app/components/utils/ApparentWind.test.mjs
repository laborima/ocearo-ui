import test from 'node:test';
import assert from 'node:assert/strict';
import { windOnBoard } from './ApparentWind.js';

const DEG = Math.PI / 180;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} / ${b}`);

test('stopped, the apparent wind is the true wind', () => {
    const w = windOnBoard(8, 310 * DEG, 250 * DEG, 0);
    near(w.twa, 60 * DEG);
    near(w.awa, 60 * DEG);
    near(w.aws, 8);
});

test('sailing draws it ahead and strengthens it upwind, weakens it dead downwind', () => {
    const up = windOnBoard(8, 310 * DEG, 250 * DEG, 3);
    assert.ok(up.awa < up.twa && up.awa > 0 && up.aws > 8);
    near(windOnBoard(8, 70 * DEG, 250 * DEG, 3).aws, 5);
});

test('from port the angle is negative, across north too', () => {
    assert.ok(windOnBoard(8, 350 * DEG, 40 * DEG, 3).awa < 0);
    near(windOnBoard(8, 10 * DEG, 350 * DEG).twa, 20 * DEG);
});
