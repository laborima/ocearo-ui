import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { closestApproach, courseOf } from './collision.cjs';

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

test('the true course comes from the magnetic one when it is all there is', () => {
    assert.equal(courseOf({ sog: 3, cogTrue: 1, cogMagnetic: 2 }), 1);
    assert.equal(courseOf({ sog: 3, cogMagnetic: 1, variation: 0.25 }), 1.25);
    assert.equal(courseOf({ sog: 3, cogMagnetic: 1 }), 1);
});

test('the heading stands in for the course of a vessel that moves, not of a stopped one', () => {
    assert.equal(courseOf({ sog: 3, heading: 0.5 }), 0.5);
    assert.equal(courseOf({ sog: 0, heading: 0.5 }), null);
    assert.equal(courseOf({ heading: 0.5 }), null);
});

test('this is the same file as in ocearo-core, where it is checked out next to this project', (t) => {
    const core = new URL('../../../../ocearo-core/plugin/', import.meta.url);
    if (!existsSync(core)) return t.skip('ocearo-core is not here');
    for (const [ours, theirs] of [
        ['collision.cjs', 'src/analyses/collision.cjs'],
        ['colregs-cases.json', 'test/fixtures/colregs-cases.json'],
    ]) assert.equal(readFileSync(new URL(ours, import.meta.url), 'utf8'), readFileSync(new URL(theirs, core), 'utf8'), ours);
});
