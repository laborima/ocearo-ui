import test from 'node:test';
import assert from 'node:assert/strict';
import { localTidesApply } from './LocalTides.js';

test('the La Rochelle tables are used in the Pertuis only', () => {
    assert.equal(localTidesApply({ latitude: 46.07, longitude: -1.09 }), true);   // Châtelaillon
    assert.equal(localTidesApply({ latitude: 46.21, longitude: -1.56 }), true);   // west of Ré
    assert.equal(localTidesApply({ latitude: 42.28, longitude: -8.73 }), false);  // Moaña
    assert.equal(localTidesApply({ latitude: 47.65, longitude: -2.76 }), false);  // Vannes
    assert.equal(localTidesApply(null), false);
});

test('losing the GPS does not take the tide away', () => {
    assert.equal(localTidesApply(null, true), true);
    assert.equal(localTidesApply(undefined, false), false);
    assert.equal(localTidesApply({ latitude: 42.28, longitude: -8.73 }, true), false);
});
