import test from 'node:test';
import assert from 'node:assert/strict';
import { getHeldAnchor, holdAnchorAt, keepAnchorAt, releaseHeldAnchor } from './heldAnchor.js';

const here = { latitude: 46.15, longitude: -1.2 };
const heldPlace = () => { const { latitude, longitude } = getHeldAnchor(); return { latitude, longitude }; };
const later = { latitude: 46.16, longitude: -1.21 };

test('the anchor stays where the crew pressed, whatever the boat does next', () => {
    holdAnchorAt(here);
    keepAnchorAt(later);
    assert.deepEqual(heldPlace(), here);
});

test('pressed without a fix: held at the first one', () => {
    holdAnchorAt(undefined);
    assert.equal(getHeldAnchor(), null);
    keepAnchorAt({ latitude: null, longitude: null });
    assert.equal(getHeldAnchor(), null);
    keepAnchorAt(here);
    keepAnchorAt(later);
    assert.deepEqual(heldPlace(), here);
});

test('the next anchorage starts from its own place', () => {
    holdAnchorAt(here);
    releaseHeldAnchor();
    assert.equal(getHeldAnchor(), null);
    holdAnchorAt(later);
    assert.deepEqual(heldPlace(), later);
});
