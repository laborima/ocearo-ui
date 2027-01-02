import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { cleanBoat, createPolar } from '../utils/boat.cjs';
import { contribution, editForm, fillForm, fromBomea, fromSignalK, toProfile, typed } from './boatForm.js';

const VPP = { angles: [52, 90, 150], speeds: [6, 12], 52: [4, 6], 90: [5, 7], 150: [4, 6] };
const OCEANIS = {
    name: 'Trial 28', code: 'B-000281', slug: 'trial-28', type: 'sail', rig: { multihull: false },
    dimensions: { loa_m: 8.69, beam_m: 2.87, draft_m: 1.22 }, polar: { vpp: VPP }, model: null,
};

test('Signal K: only what it knows', () => {
    assert.deepEqual(fromSignalK({ 'design.length': { overall: 10 }, 'design.draft': { maximum: 1.8 }, 'design.beam': null }), { length: 10, draft: 1.8 });
    assert.deepEqual(fromSignalK({ 'design.length': undefined, 'design.beam': 0 }), {});
});

test('a Bomea model without 3D fills the form, Signal K first, each value with its origin', () => {
    const form = fillForm([['signalk', { length: 8.7 }], ['bomea', fromBomea(OCEANIS)]]);
    assert.deepEqual([form.length, form.draft, form.origins.length, form.origins.draft, form.origins.keel], ['8.7', '1.22', 'signalk', 'bomea', undefined]);
    const { boat } = cleanBoat(toProfile(form));
    assert.equal(boat.polar.estimated, true);
    const { twa } = createPolar(boat.polar.vpp).upwind(10);
    assert.ok(twa > 35 && twa < 55);
});

test('Bomea knows little of a boat: the draft is still asked for', () => {
    const form = fillForm([['bomea', fromBomea({ name: 'X', code: 'B-000001', slug: 'x', type: 'motor', dimensions: null, polar: null })]]);
    assert.deepEqual([form.type, form.draft, form.polar], ['motor', '', null]);
    assert.deepEqual(cleanBoat(toProfile(form)).errors, ['draft']);
});

test('feet are typed and shown, metres are kept', () => {
    let form = fillForm([['signalk', { length: 10 }]], 'ft');
    assert.equal(form.length, '32.81');
    form = typed(form, 'draft', '6,5');
    const { boat } = cleanBoat(toProfile(form, 'ft'));
    assert.deepEqual([boat.length, boat.draft, boat.origins.draft], [10, 1.98, 'manual']);
    assert.equal(editForm(boat, 'ft').draft, '6.5');
    assert.deepEqual(cleanBoat(toProfile(typed(form, 'draft', 'deep'), 'ft')).errors, ['draft']);
});

test('given to Bomea: what it does not have, never what came from it', () => {
    let form = fillForm([['bomea', fromBomea(OCEANIS)]]);
    assert.equal(contribution(cleanBoat(toProfile(form)).boat), null);
    form = { ...typed(form, 'draft', '1.3'), polar: { origin: 'file', name: 'my-boat.pol', vpp: VPP } };
    const given = contribution(cleanBoat(toProfile(form)).boat);
    assert.deepEqual([given.code, given.draft_m, given.length_m], ['B-000281', 1.3, undefined]);
    assert.deepEqual(given.polar.speeds, [6, 12]);
    // The name of the file may say whose boat it is
    assert.ok(!JSON.stringify(given).includes('my-boat'));
    // Not in Bomea: named by the crew
    const own = cleanBoat({ model: 'Own 30', draft: 1.5, origins: { model: 'manual', draft: 'manual' } }).boat;
    assert.deepEqual(contribution(own), { model: 'Own 30', code: null, type: 'sail', keel: 'fixed', draft_m: 1.5 });
    assert.equal(contribution({ ...own, model: '' }), null);
});

test('this is the same boat module as in ocearo-core, where it is checked out next to this project', (t) => {
    const core = new URL('../../../../ocearo-core/plugin/src/common/boat.cjs', import.meta.url);
    if (!existsSync(core)) return t.skip('ocearo-core is not here');
    assert.equal(readFileSync(new URL('../utils/boat.cjs', import.meta.url), 'utf8'), readFileSync(core, 'utf8'));
});
