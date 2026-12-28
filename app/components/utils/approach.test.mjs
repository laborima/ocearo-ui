import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closestApproach } from './approach.js';

const ahead = { rx: 0, ry: 1000, ownSog: 5, ownCog: 0 };

test('a stopped vessel that sends no course is where we are going', () => {
    const { cpa, tcpa } = closestApproach({ ...ahead, targetSog: 0, targetCog: null });
    assert.ok(cpa < 1);
    assert.equal(tcpa, 200);
});

test('stopped ourselves without a course, a vessel still comes at us', () => {
    assert.ok(closestApproach({ ...ahead, ownSog: 0.05, ownCog: null, targetSog: 5, targetCog: Math.PI }).cpa < 1);
});

test('what is not known stays unknown', () => {
    assert.equal(closestApproach({ ...ahead, targetSog: 3, targetCog: null }), null);
    assert.equal(closestApproach({ ...ahead, targetSog: null, targetCog: 1 }), null);
    assert.equal(closestApproach({ ...ahead, ownSog: null, targetSog: 0, targetCog: 1 }), null);
});
