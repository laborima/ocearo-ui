import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isUnderWay, lookOf, minutesAhead, pickMark } from './vesselMarks.js';

const MOVING = { sog: 5, course: 0 };
const MOORED = { sog: 0, course: 0 };

test('a collision course is seen before anything else, selected or not', () => {
    assert.equal(lookOf(MOVING, 'giveWay', true).color, 'vesselDanger');
    assert.equal(lookOf(MOORED, 'giveWay', false).color, 'vesselDanger');
    assert.equal(lookOf(MOVING, 'yields', false).color, 'vesselYields');
    assert.ok(lookOf(MOVING, 'giveWay').size > lookOf(MOVING).size && lookOf(MOVING).size > lookOf(MOORED).size);
    assert.equal(lookOf(MOORED, undefined, true).color, 'route');
});

test('no course is drawn for a vessel that is still, or does not give it', () => {
    assert.equal(isUnderWay(MOVING), true);
    assert.equal(isUnderWay(MOORED), false);
    assert.equal(isUnderWay({ sog: 5, course: null }), false);
    assert.equal(isUnderWay({ sog: null, course: 1 }), false);
});

test('the higher the view, the longer the courses', () => {
    assert.deepEqual([3500, 8001, 30000, 200000].map(minutesAhead), [6, 12, 30, 60]);
});

test('a tap takes the vessel on a collision course out of a crowded harbour', () => {
    const still = { id: 'still', x: 100, y: 100, look: lookOf(MOORED) };
    const danger = { id: 'danger', x: 106, y: 100, look: lookOf(MOVING, 'giveWay') };
    assert.equal(pickMark([danger, still], 101, 100).id, 'danger');
    assert.equal(pickMark([still], 101, 100).id, 'still');
    assert.equal(pickMark([still, danger], 300, 300), null);
});
