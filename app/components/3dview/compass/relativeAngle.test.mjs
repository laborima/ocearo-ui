import test from 'node:test';
import assert from 'node:assert/strict';
import { boatHeading, trueWindOffBow, currentOffBow } from './relativeAngle.js';

const DEG = Math.PI / 180;
const near = (a, b) => assert.ok(Math.hypot(Math.cos(a) - Math.cos(b), Math.sin(a) - Math.sin(b)) < 1e-9, `${a} is not ${b}`);

test('the true heading first, the course over ground only when moving', () => {
    assert.equal(boatHeading({ headingTrue: 0, courseOverGroundTrue: 2, speedOverGround: 3 }), 0);
    assert.equal(boatHeading({ headingTrue: null, courseOverGroundTrue: 2, speedOverGround: 3 }), 2);
    assert.equal(boatHeading({ courseOverGroundTrue: 2, speedOverGround: 0.1 }), null);
    assert.equal(boatHeading({ courseOverGroundTrue: 2 }), null);
});

test('a wind direction is turned into an angle off the bow', () => {
    near(trueWindOffBow({ directionTrue: 230 * DEG }, 'directionTrue', 200 * DEG), 30 * DEG);
    near(trueWindOffBow({ directionTrue: 10 * DEG }, 'directionTrue', 350 * DEG), 20 * DEG);
});

test('without a heading a direction is never drawn as an angle', () => {
    assert.equal(trueWindOffBow({ directionTrue: 4 }, 'directionTrue', null), null);
    assert.equal(trueWindOffBow({ directionTrue: 4, angleTrueWater: 0.5 }, 'directionTrue', null), 0.5);
    assert.equal(trueWindOffBow({}, 'directionTrue', 1), null);
});

test('a wind angle chosen in the settings is kept', () => {
    assert.equal(trueWindOffBow({ angleTrueWater: 0, angleTrueGround: 1, directionTrue: 2 }, 'angleTrueWater', 0), 0);
    near(trueWindOffBow({ directionTrue: 2 }, 'angleTrueWater', 0.5), 1.5);
});

test('the current comes from the opposite of its set', () => {
    near(currentOffBow(0, 0), Math.PI);
    near(currentOffBow(90 * DEG, 0), -90 * DEG);
    near(currentOffBow(90 * DEG, 270 * DEG), 0);
    assert.equal(currentOffBow(1, null), null);
    assert.equal(currentOffBow(undefined, 1), null);
});
