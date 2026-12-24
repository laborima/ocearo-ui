import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beaconKind, distressBeacons, soundingAlarms } from './alarmLogic.js';

const none = { mobs: [], beacons: [], notifications: {}, giveWay: [], coreSpeaks: false, muted: {} };
const id = (mmsi) => `urn:mrn:imo:mmsi:${mmsi}`;
const anchor = { 'notifications.navigation.anchor': { state: 'emergency', message: 'Dragging', method: ['visual', 'sound'] } };

test('beacons are found among the vessels, nearest first, without a position last', () => {
    const found = distressBeacons([
        { mmsi: id('227000001'), distanceMeters: 10 },
        { mmsi: id('974000001'), distanceMeters: null },
        { mmsi: id('970000001'), distanceMeters: 5000 },
        { mmsi: id('972000001'), distanceMeters: 400 },
    ]);
    assert.deepEqual(found.map((b) => beaconKind(b.target.mmsi)), ['mob', 'sart', 'epirb']);
});

test('a beacon being tested makes no noise', () => {
    const beacons = distressBeacons([{ mmsi: id('970000001'), navState: 'default' }]);
    assert.equal(beacons[0].test, true);
    assert.deepEqual(soundingAlarms({ ...none, beacons }), []);
});

test('distress and MOB sound even when ocearo-core speaks, the rest does not', () => {
    const input = {
        ...none,
        mobs: [{ path: 'notifications.mob.1', createdAt: 'x' }],
        beacons: distressBeacons([{ mmsi: id('970000001'), navState: 'ais-sart' }]),
        notifications: anchor,
        giveWay: [{ target: { mmsi: id('227000001'), name: 'Ferry' } }],
    };
    assert.deepEqual(soundingAlarms({ ...input, coreSpeaks: true }).map((a) => a.kind), ['mob', 'beacon']);
    assert.deepEqual(soundingAlarms(input).map((a) => a.kind), ['mob', 'beacon', 'notification', 'collision']);
});

test('a warning, a silent method or an acknowledged alarm stays quiet', () => {
    assert.deepEqual(soundingAlarms({
        ...none,
        mobs: [{ path: 'notifications.mob.1', status: { acknowledged: true } }],
        notifications: {
            'notifications.a': { state: 'warn', method: ['sound'] },
            'notifications.b': { state: 'alarm', method: ['visual'] },
            'notifications.c': { state: 'alarm', method: ['sound'], status: { silenced: true } },
            'notifications.d': null,
        },
    }), []);
});

test('silenced here until it gets worse', () => {
    const muted = { 'notifications.navigation.anchor@alarm': true };
    const at = (state) => soundingAlarms({ ...none, muted, notifications: { 'notifications.navigation.anchor': { state } } }).length;
    assert.equal(at('alarm'), 0);
    assert.equal(at('emergency'), 1);
});
