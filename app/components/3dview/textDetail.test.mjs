import test from 'node:test';
import assert from 'node:assert/strict';
import { textDetailOr, writes } from './textDetail.js';

test('each level writes less than the one before', () => {
    const at = (what) => ['full', 'essential', 'minimal'].map((level) => writes(level, what));
    assert.deepEqual(at('sailDraft'), [true, false, false]);
    assert.deepEqual(at('vmgAdvice'), [true, true, false]);
});

test('settings without a level, or with an unknown one, write everything', () => {
    assert.equal(textDetailOr(undefined), 'full');
    assert.equal(writes(undefined, 'sailDraft'), true);
    assert.equal(writes('verbose', 'vmgAdvice'), true);
});
