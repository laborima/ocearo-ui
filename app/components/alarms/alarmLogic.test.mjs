import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beaconKind, boatAlarms, distressBeacons, emergencyKeys, soundingAlarms } from './alarmLogic.js';

const none = { mobs: [], beacons: [], notifications: {}, giveWay: [], coreSpeaks: { alarms: false, collisions: false }, muted: {} };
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
    assert.deepEqual(soundingAlarms({ ...input, coreSpeaks: { alarms: true, collisions: true } }).map((a) => a.kind), ['mob', 'beacon']);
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

test('an alarm the server manages can be answered for every display', () => {
    const drag = { state: 'emergency', message: 'Dragging', method: ['visual', 'sound'], id: 'a', status: { canAcknowledge: true, canSilence: true } };
    const [alarm] = boatAlarms({ 'notifications.navigation.anchor.drag': drag });
    assert.equal(alarm.canAcknowledge, true);
    // The server refuses to silence an emergency
    assert.equal(alarm.canSilence, false);
    assert.equal(boatAlarms({ 'notifications.bilge': { ...drag, state: 'alarm' } })[0].canSilence, true);
    assert.deepEqual(boatAlarms({ 'notifications.navigation.anchor.drag': { ...drag, status: { ...drag.status, acknowledged: true } } }), []);
});

test('silenced, an alarm stays on screen to be acknowledged, without its sound', () => {
    const notifications = { 'notifications.bilge': { state: 'alarm', method: ['visual'], id: 'a', status: { canAcknowledge: true, canSilence: true, silenced: true } } };
    const [alarm] = boatAlarms(notifications);
    assert.deepEqual([alarm.silenced, alarm.canAcknowledge, alarm.canSilence], [true, true, false]);
    assert.deepEqual(soundingAlarms({ ...none, notifications }), []);
});

test('an older server takes no answer: nothing is offered', () => {
    const [alarm] = boatAlarms(anchor);
    assert.deepEqual([alarm.canAcknowledge, alarm.canSilence], [false, false]);
    assert.equal(soundingAlarms({ ...none, notifications: anchor }).length, 1);
});

test('this display sounds only what ocearo-core does not say', () => {
    const kinds = (coreSpeaks, more) => soundingAlarms({
        ...none, notifications: anchor, giveWay: [{ target: { mmsi: id('227000001') } }], coreSpeaks, ...more,
    }).map(({ kind }) => kind);
    assert.deepEqual(kinds({ alarms: false, collisions: true }), ['notification']);
    assert.deepEqual(kinds({ alarms: true, collisions: false }), ['collision']);
    // The server lost, nobody else can be counted on
    assert.deepEqual(kinds({ alarms: true, collisions: true }, { loss: 'link' }), ['loss', 'notification', 'collision']);
});

test('a lost server or position sounds, but not alongside nor when the voice says it', () => {
    const count = (more) => soundingAlarms({ ...none, ...more }).length;
    const speaks = { alarms: true, collisions: true };
    assert.equal(count({ loss: 'link', coreSpeaks: speaks }), 1);
    assert.equal(count({ loss: 'link', alongside: true }), 0);
    assert.equal(count({ loss: 'position' }), 1);
    assert.equal(count({ loss: 'position', coreSpeaks: speaks }), 0);
    assert.equal(count({ loss: 'link', muted: { 'loss.link': 'silenced' } }), 0);
});

test('an emergency ends a replay, an ordinary alarm or a beacon test does not', () => {
    const keys = emergencyKeys({
        mobs: [{ path: 'notifications.mob.1', createdAt: 'x' }],
        beacons: distressBeacons([{ mmsi: id('970000001'), navState: 'ais-sart' }, { mmsi: id('970000002'), navState: 'default' }]),
        notifications: { ...anchor, 'notifications.bilge': { state: 'alarm' } },
    });
    assert.deepEqual(keys, ['notifications.mob.1@x', `distress.${id('970000001')}`, 'notifications.navigation.anchor@emergency']);
});
