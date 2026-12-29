import test from 'node:test';
import assert from 'node:assert/strict';
import { identityOf, stripUrn, unnamed } from './targetIdentity.js';

test('a vessel without a name goes by her MMSI', () => {
    assert.equal(unnamed('urn:mrn:imo:mmsi:244296000').name, '244296000');
    assert.equal(stripUrn('urn:mrn:signalk:uuid:c0d79334'), 'c0d79334');
});

test('a silent vessel keeps her name, type and size, not her position', () => {
    const target = { ...unnamed('urn:mrn:imo:mmsi:244296000'), name: 'TYPHOON', shipType: 36, length: 24, beam: 6, callsign: 'PC1', latitude: 53, sog: 4 };
    assert.deepEqual(identityOf(target), { name: 'TYPHOON', shipType: 36, length: 24, beam: 6, callsign: 'PC1' });
});
