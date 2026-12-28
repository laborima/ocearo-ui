import test from 'node:test';
import assert from 'node:assert/strict';
import { berthMove } from './berthMove.js';

const PI = Math.PI;
const at = (o) => berthMove({ bearing: 0, headingError: 0, lateral: 0, astern: false, ...o });

test('bow-in: across, turn, go in, and a berth left behind', () => {
    assert.deepEqual(at({ lateral: 2 }), { move: 'across', side: -2 });
    assert.deepEqual(at({ headingError: -0.3 }), { move: 'turn', side: -0.3 });
    assert.deepEqual(at({}), { move: 'aligned' });
    assert.deepEqual(at({ bearing: PI }), { move: 'behind' });
});

test('backing in with the entrance astern is not a berth behind', () => {
    assert.deepEqual(at({ astern: true, bearing: PI }), { move: 'aligned' });
    assert.deepEqual(at({ astern: true, bearing: -3, lateral: 1 }), { move: 'across', side: -1 });
});

test('stern-in, before turning round: the sides are those of the boat', () => {
    assert.deepEqual(at({ astern: true, headingError: PI, lateral: 1 }), { move: 'across', side: 1 });
    assert.deepEqual(at({ astern: true, headingError: PI }), { move: 'turn', side: PI });
    assert.deepEqual(at({ astern: true, headingError: PI, bearing: PI }), { move: 'behind' });
});
