import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findAvoidance } from './avoidance.js';

const DEG = Math.PI / 180;
const thresholds = { cpaMeters: 926, tcpaSeconds: 1200 };
// East / north offsets in metres; the scene has z to the south
const vessel = (east, north, sog, cogDeg) => ({
    distanceMeters: Math.hypot(east, north), sceneX: east, sceneZ: -north, sog, course: cogDeg * DEG,
});
const own = { sog: 5, cog: 0, scale: 1, thresholds };

test('turns to port when that side is preferred and allowed', () => {
    // Crossing from our port bow, going east: passing astern of her is to port
    const change = findAvoidance({ ...own, targets: [vessel(-3000, 3000, 5, 90)], preferSide: -1 });
    assert.ok(change < 0);
});

test('never turns to port when one vessel rules it out', () => {
    const change = findAvoidance({ ...own, targets: [vessel(-3000, 3000, 5, 90)], preferSide: -1, starboardOnly: true });
    assert.ok(change === null || change > 0);
});

test('says there is no way out rather than turning to port', () => {
    // A fast vessel running up our starboard side blocks every turn that way
    const targets = [vessel(0, 2500, 5, 180), vessel(300, 0, 5, 0), vessel(1200, 1200, 5, 270)];
    const change = findAvoidance({ ...own, targets, starboardOnly: true });
    assert.ok(change === null || change > 0);
});

test('a vessel moving away asks for nothing beyond the first step', () => {
    assert.equal(findAvoidance({ ...own, targets: [vessel(0, 3000, 9, 0)] }), 5 * DEG);
});

test('a stopped vessel without a course, or one we know little of, is not steered into', () => {
    // She blocks the way out that is clear without her
    const crossing = vessel(-3000, 3000, 5, 90);
    const free = findAvoidance({ ...own, targets: [crossing], starboardOnly: true });
    const at = (sog) => ({ ...vessel(3000 * Math.sin(free), 3000 * Math.cos(free), sog, 0), course: null });
    for (const sog of [0, 4, null]) {
        assert.notEqual(findAvoidance({ ...own, targets: [crossing, at(sog)], starboardOnly: true }), free);
    }
});
