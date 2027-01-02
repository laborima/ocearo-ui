import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bearing, firstNumber, positionLines } from './panelFormat.js';

test('a position as on a paper chart, never 60 minutes', () => {
    assert.deepEqual(positionLines({ latitude: 46.14671, longitude: -1.16693 }), ["46°08.803' N", "001°10.016' W"]);
    assert.deepEqual(positionLines({ latitude: -17.9999999, longitude: 179.5 }), ["18°00.000' S", "179°30.000' E"]);
    assert.deepEqual(positionLines(null), []);
});

test('a bearing on three digits, 360 is 0', () => {
    assert.equal(bearing(7.4), '007°');
    assert.equal(bearing(359.7), '000°');
    assert.equal(bearing(-10), '350°');
    assert.equal(bearing(null), null);
});

test('the first path that gives a number, zero included', () => {
    assert.equal(firstNumber({ a: null, b: 0, c: 4 }, ['a', 'b', 'c']), 0);
    assert.equal(firstNumber({}, ['a']), null);
});
