import test from 'node:test';
import assert from 'node:assert/strict';
import { createStaleTracker } from './StaleData.js';

const NOW = Date.UTC(2026, 11, 24, 12);
const HOUR = 3600e3;
const iso = (ms) => new Date(ms).toISOString();
const DEPTH = 'environment.depth.belowKeel';
const GPS = 'navigation.position';

test('a Pi without RTC keeps its depth on screen next to a GPS in satellite time', () => {
    for (const late of [3 * HOUR, 0]) {
        const tracker = createStaleTracker();
        tracker.syncClock(iso(NOW - late), NOW);
        assert.equal(tracker.seen(GPS, iso(NOW), NOW), true);
        assert.equal(tracker.seen(DEPTH, iso(NOW - late), NOW), true);
        assert.deepEqual(tracker.expire(NOW + 29000), []);
        assert.ok(tracker.expire(NOW + 31000).includes(DEPTH));
    }
});

test('a value replayed by the server is not shown', () => {
    const tracker = createStaleTracker();
    tracker.syncClock(iso(NOW), NOW);
    assert.equal(tracker.seen(DEPTH, iso(NOW - 60000), NOW), false);
});

test('without a hello timestamp the first live value expires the old ones', () => {
    const tracker = createStaleTracker();
    tracker.seen(DEPTH, iso(NOW - 60000), NOW);
    tracker.seen(GPS, iso(NOW), NOW);
    assert.deepEqual(tracker.expire(NOW), [DEPTH]);
});

test('a server clock set right during the session hides nothing', () => {
    const tracker = createStaleTracker();
    tracker.syncClock(iso(NOW - 3 * HOUR), NOW);
    assert.equal(tracker.seen(DEPTH, iso(NOW + 5000), NOW + 5000), true);
    assert.deepEqual(tracker.expire(NOW + 10000), []);
});

test('a GPS in satellite time shows again when the server clock is ahead', () => {
    const tracker = createStaleTracker();
    tracker.syncClock(iso(NOW + 3 * HOUR), NOW);
    assert.equal(tracker.seen(DEPTH, iso(NOW + 3 * HOUR), NOW), true);
    assert.equal(tracker.seen(GPS, iso(NOW), NOW), false);
    assert.equal(tracker.seen(GPS, iso(NOW + 1000), NOW + 1000), true);
    assert.equal(tracker.seen(GPS, iso(NOW + 2000), NOW + 2000), true);
    assert.ok(tracker.expire(NOW + 33000).includes(GPS));
});

test('several old values of one path replayed in a burst stay hidden, also after a reconnection', () => {
    const tracker = createStaleTracker();
    tracker.syncClock(iso(NOW), NOW);
    assert.equal(tracker.seen(DEPTH, iso(NOW - 2 * HOUR), NOW), false);
    assert.equal(tracker.seen(DEPTH, iso(NOW - HOUR), NOW + 20), false);
    tracker.reset();
    tracker.syncClock(iso(NOW + 60000), NOW + 60000);
    assert.equal(tracker.seen(DEPTH, iso(NOW - HOUR / 2), NOW + 60000), false);
});
