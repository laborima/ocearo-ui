import test from 'node:test';
import assert from 'node:assert/strict';
import { localTidesApply, tableMonths, tideFromTables } from './LocalTides.js';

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

const TABLES = {
    '2026-12-01': [['tide.low', '16:00', '2.00m', '---'], ['tide.high', '22:00', '6.00m', '58']],
    '2026-12-02': [['tide.low', '04:00', '0.00m', '---'], ['tide.high', '10:00', '5.00m', '55']],
    '2026-12-03': [['tide.low', '05:00', '2.00m', '---']],
};

test('the tide goes on across midnight', () => {
    const late = tideFromTables(TABLES, new Date(2026, 11, 1, 23, 30));
    assert.ok(late.heightNow < 6 && late.heightNow > 3);
    assert.equal(late.heightLow, 0);
    assert.equal(new Date(late.timeLow).getDate(), 2);
    const early = tideFromTables(TABLES, new Date(2026, 11, 2, 1, 0));
    assert.ok(Math.abs(early.heightNow - 3) < 0.01);
});

test('no tide is given when a turn is missing', () => {
    assert.equal(tideFromTables(TABLES, new Date(2026, 11, 3, 12)), null);
    assert.equal(tideFromTables({ '2026-12-02': [['tide.low', '04:00', '2m', '---'], ['tide.low', '17:00', '2m', '---']] }, new Date(2026, 11, 2, 12)), null);
    assert.equal(tideFromTables({}, new Date(2026, 11, 2, 12)), null);
});

test('the tables of both months are read around the first of the month', () => {
    assert.deepEqual(tableMonths(new Date(2026, 11, 31, 12)), ['12_2026', '01_2027']);
    assert.deepEqual(tableMonths(new Date(2026, 11, 15, 12)), ['12_2026']);
});
