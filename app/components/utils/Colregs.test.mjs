import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encounterRole, isBeaconTest, isDistressBeacon, rightOfWay, targetCategory } from './Colregs.js';

// The same file as ocearo-core (plugin/test/fixtures): voice and screen must agree
const cases = JSON.parse(readFileSync(new URL('./colregs-cases.json', import.meta.url)));
const rad = (deg) => (deg === null ? null : deg * Math.PI / 180);
const camel = (reason) => reason
    .replace(/^give_way_to_/, 'giveWayTo-').replace(/^stand_on_from_/, 'standOnFrom-')
    .replace(/_([a-z])/g, (_, c) => c.toUpperCase()).replace('-', '_');

test('categories shared with ocearo-core', () => {
    for (const c of cases.categories) assert.equal(targetCategory(c), c.category, JSON.stringify(c));
});

test('distress beacons shared with ocearo-core', () => {
    for (const b of cases.beacons) {
        assert.equal(isDistressBeacon(b), b.distress, JSON.stringify(b));
        if (b.distress) assert.equal(isBeaconTest(b), b.test, JSON.stringify(b));
    }
});

const roleOf = ({ own, target, twd, visibilityNm }) => rightOfWay(
    { ...own, course: rad(own.course) },
    {
        ...target,
        course: rad(target.course),
        x: target.distanceM * Math.sin(rad(target.bearing)),
        y: target.distanceM * Math.cos(rad(target.bearing)),
    },
    rad(twd),
    visibilityNm === null ? null : visibilityNm * 1852,
);

for (const c of cases.encounters) {
    test(`encounter: ${c.name}`, () => {
        const role = roleOf(c);
        assert.equal(role.ownRole, c.expect.ownRole);
        assert.equal(role.rule, c.expect.rule);
        assert.equal(role.reason, camel(c.expect.reason));
        assert.equal(!!role.neverPort, !!c.expect.neverPort);
    });
}

test('an unknown vessel abaft the beam is avoided by slowing down, not turning', () => {
    const base = cases.encounters.find((c) => c.name.startsWith('unknown status, to starboard'));
    assert.equal(roleOf(base).slowDown, false);
    assert.equal(roleOf({ ...base, target: { ...base.target, bearing: 100 } }).slowDown, true);
});

test('without a course on either side nobody is told to stand on', () => {
    const own = { course: 0, speed: 5, category: 'power' };
    // Crossing from port: she keeps clear of us
    const target = { x: -1000, y: 1000, course: rad(90), speed: 5, category: 'power' };
    assert.equal(encounterRole(own, target, null).ownRole, 'stand-on');
    for (const role of [
        encounterRole(own, { ...target, speed: 0, course: undefined }, null),
        encounterRole({ ...own, speed: 0, course: undefined }, target, null),
        encounterRole({ ...own, speed: 0, course: undefined }, { ...target, y: -1000 }, null),
    ]) assert.deepEqual([role.ownRole, role.reason], ['give-way', 'unknownVessel']);
    assert.equal(encounterRole(own, { ...target, speed: 3, course: undefined }, null), null);
});
