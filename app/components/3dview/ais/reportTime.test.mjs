import test from 'node:test';
import assert from 'node:assert/strict';
import { createReportClock, isSilent } from './reportTime.js';

const NOW = Date.UTC(2026, 11, 24, 12);
const iso = (ms) => new Date(ms).toISOString();
const MIN = 60000;

test('a report replayed by the server keeps its age', () => {
    const clock = createReportClock();
    clock.sync(iso(NOW), NOW);
    assert.equal(clock.at(iso(NOW - 8 * MIN), NOW), NOW - 8 * MIN);
    assert.equal(clock.at(undefined, NOW), NOW);
});

test('the age does not depend on a tablet with the wrong time', () => {
    for (const offset of [-3 * 3600e3, 3 * 3600e3]) {
        const clock = createReportClock();
        clock.sync(iso(NOW), NOW + offset);
        assert.equal(clock.at(iso(NOW - 8 * MIN), NOW + offset), NOW + offset - 8 * MIN);
    }
});

test('without a hello timestamp the freshest report gives the server time', () => {
    const clock = createReportClock();
    clock.sync(undefined, NOW);
    [20 * MIN, 0, 5 * MIN].forEach((age) => clock.see(iso(NOW - age), NOW));
    assert.equal(clock.at(iso(NOW - 20 * MIN), NOW), NOW - 20 * MIN);
});

test('a name received now does not refresh an old position', () => {
    assert.equal(isSilent({ positionAt: NOW - 11 * MIN, lastUpdate: NOW }, NOW, 10 * MIN), true);
    assert.equal(isSilent({ positionAt: NOW - 3 * MIN, lastUpdate: NOW - 3 * MIN }, NOW, 10 * MIN), false);
    assert.equal(isSilent({ positionAt: 0, lastUpdate: NOW - MIN }, NOW, 10 * MIN), false);
});

test('an alarm raised by a server three days late is timed from now', () => {
    const LATE = 3 * 24 * 60 * MIN;
    const clock = createReportClock();
    clock.sync(iso(NOW - LATE), NOW);
    // Raised 5 minutes after the connection, read one minute later
    assert.equal(clock.at(iso(NOW + 5 * MIN - LATE), NOW + 6 * MIN), NOW + 5 * MIN);
});
