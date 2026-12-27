import test from 'node:test';
import assert from 'node:assert/strict';
import { TRUE_WIND_PATHS, trueWindUpdate } from './TrueWind.js';

const data = {
    'environment.wind.angleApparent': 0.5,
    'environment.wind.speedApparent': 8,
    'navigation.speedThroughWater': 3,
    'navigation.headingTrue': 1,
};
const [SPEED, , DIRECTION] = TRUE_WIND_PATHS;

test('the computed true wind goes away with the wind instrument', () => {
    assert.ok(trueWindUpdate(data, false)[SPEED] > 0);
    const dead = trueWindUpdate({ ...data, 'environment.wind.angleApparent': null }, true);
    assert.deepEqual(dead, Object.fromEntries(TRUE_WIND_PATHS.map((p) => [p, null])));
});

test('its direction goes away with the compass, not its speed', () => {
    const update = trueWindUpdate({ ...data, 'navigation.headingTrue': null }, true);
    assert.ok(update[SPEED] > 0);
    assert.equal(update[DIRECTION], null);
});

test('the true wind of the server is never cleared here', () => {
    assert.equal(trueWindUpdate({}, false), null);
});
