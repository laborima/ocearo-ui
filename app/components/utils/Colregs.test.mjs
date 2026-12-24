import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isBeaconTest, isDistressBeacon, rightOfWay, targetCategory } from './Colregs.js';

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
