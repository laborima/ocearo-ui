/**
 * Whole alarm trials, from the data of the boat to what is seen and heard, in a
 * real browser without internet: `npm run test:alarms` (builds the app first).
 * Not part of `npm test`, which must run where there is no browser.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { HERE, startBoat } from './boat.mjs';
import { findBrowser, openBrowser } from './browser.mjs';

const SIREN = [720, 960];
const BEEPS = [880];
const DEG = Math.PI / 180;

const command = findBrowser();
// Never skipped before a release (CI): the trials then fail
const skip = process.env.CI ? false : !command ? 'no Chrome or Chromium here'
    : !existsSync(new URL('../out/index.html', import.meta.url)) ? 'the app is not built (npm run build)' : false;

/** Under way, north at 6 knots */
const SAILING = {
    'navigation.position': HERE, 'navigation.speedOverGround': 3, 'navigation.courseOverGroundTrue': 0, 'navigation.headingTrue': 0,
};
/** A vessel `metres` ahead, coming at us */
const ahead = (metres) => ({
    name: 'CARGO', position: { latitude: HERE.latitude + metres / 111320, longitude: HERE.longitude },
    speedOverGround: 5, courseOverGroundTrue: 180 * DEG, headingTrue: 180 * DEG,
});

describe('alarm trials', { skip, timeout: 180000, concurrency: 3 }, () => {
    let kiosk;
    let tablet;
    before(async () => {
        [kiosk, tablet] = await Promise.all([openBrowser(command, { kiosk: true }), openBrowser(command, { kiosk: false })]);
    });
    after(() => Promise.all([kiosk, tablet].map((browser) => browser?.close())));

    /** A boat with a display that shows it */
    const board = async (t, { on = kiosk, speaks } = {}) => {
        const boat = await startBoat();
        t.after(boat.stop);
        if (speaks) boat.state.speaks = speaks;
        boat.set(SAILING);
        const screen = await on.open(boat.url);
        t.after(screen.close);
        // The boat drawn and its speed shown: the display has started
        await screen.sees(/5\.8\s+SOG/i, 30000);
        return { boat, screen };
    };
    const raise = (boat, path, state, message, more) => boat.set({ [`notifications.${path}`]: { state, message, method: ['visual', 'sound'], ...more } });

    test('a screen that restarts by itself sounds the alarm without being touched', async (t) => {
        const { boat, screen } = await board(t);
        assert.doesNotMatch(await screen.text(), /Touch the screen/);
        assert.deepEqual(await screen.hears(), []);
        raise(boat, 'mob', 'emergency', 'Person overboard', { position: HERE, createdAt: new Date().toISOString() });
        await screen.sees(/man overboard/i);
        assert.deepEqual(await screen.hears(), SIREN);
        raise(boat, 'mob', 'normal', '');
        await screen.noLongerSees(/man overboard/i);
        assert.deepEqual(await screen.hears(), []);
    });

    test('a browser that keeps the page silent says so at once, until it is touched', async (t) => {
        const { boat, screen } = await board(t, { on: tablet });
        await screen.sees(/Touch the screen to hear the alarms/);
        await screen.touch(500, 350);
        await screen.noLongerSees(/Touch the screen/);
        raise(boat, 'mob', 'emergency', 'Person overboard');
        await screen.sees(/man overboard/i);
        assert.deepEqual(await screen.hears(), SIREN);
    });

    test('a vessel on a collision course sounds, unless ocearo-core says it', async (t) => {
        const [here, spoken] = await Promise.all([board(t), board(t, { speaks: { alarms: true, collisions: true } })]);
        for (const { boat } of [here, spoken]) boat.vessel('227000001', ahead(1500));
        await here.screen.sees(/collision risk · cargo/i);
        assert.deepEqual(await here.screen.hears(4500), BEEPS);
        assert.deepEqual(await spoken.screen.hears(), []);
        // She turns away
        here.boat.vessel('227000001', { ...ahead(1500), courseOverGroundTrue: 0, speedOverGround: 8 });
        await here.screen.noLongerSees(/collision risk/i);
    });

    test('a dragging anchor sounds until it is acknowledged, for the whole boat', async (t) => {
        const { boat, screen } = await board(t);
        const id = 'drag-1';
        const drag = (status) => raise(boat, 'navigation.anchor.drag', 'emergency', 'Anchor dragging: 60 m', { id, status: { canAcknowledge: true, canSilence: false, ...status } });
        drag({ acknowledged: false });
        await screen.sees(/Anchor dragging: 60 m/);
        assert.deepEqual(await screen.hears(4500), BEEPS);
        await screen.tapButton('Acknowledge');
        await screen.noLongerSees(/Anchor dragging/);
        assert.deepEqual(boat.state.posts.filter((path) => path.includes('/notifications/')), [`/signalk/v2/api/notifications/${id}/acknowledge`]);
        drag({ acknowledged: true });
        assert.deepEqual(await screen.hears(4500), []);
    });

    test('a distress beacon is heard and shown with its distance; one being tested is not heard', async (t) => {
        const { boat, screen } = await board(t);
        boat.vessel('970000002', { name: 'SART TEST', position: { latitude: HERE.latitude + 0.05, longitude: HERE.longitude }, state: 'default' });
        assert.deepEqual(await screen.hears(), []);
        boat.vessel('972000001', { name: 'MOB BEACON', position: { latitude: HERE.latitude + 1 / 60, longitude: HERE.longitude }, state: 'ais-sart' });
        await screen.sees(/distress beacon/i);
        await screen.sees(/\b1 nm/i);
        assert.deepEqual(await screen.hears(), SIREN);
    });

    test('the server lost, then the position, are said; the display recovers by itself', async (t) => {
        const { boat, screen } = await board(t);
        // Seen connected first: a display that never was has lost nothing
        await screen.hears();
        await boat.cut();
        await screen.sees(/Link with the boat's server lost/, 20000);
        assert.deepEqual(await screen.hears(4500), BEEPS);
        await boat.back();
        await screen.noLongerSees(/server lost/, 30000);
        assert.deepEqual(await screen.hears(), []);
        boat.set({ 'navigation.position': null });
        await screen.sees(/GPS position lost/, 20000);
        boat.set(SAILING);
        await screen.noLongerSees(/GPS position lost/);
    });
});
