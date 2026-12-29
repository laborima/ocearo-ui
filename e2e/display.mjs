/**
 * What a sailor sees with the data of a real boat, holes included: vessels
 * without a name or a size, reports minutes late, an autopilot with modes of
 * its own. In a real browser without internet, on the built app:
 * `npm run test:display`.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { HERE, startBoat } from './boat.mjs';
import { findBrowser, openBrowser } from './browser.mjs';

const command = findBrowser();
// Never skipped before a release (CI): the trials then fail
const skip = process.env.CI ? false : !command ? 'no Chrome or Chromium here'
    : !existsSync(new URL('../out/index.html', import.meta.url)) ? 'the app is not built (npm run build)' : false;

const MIN = 60000;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const MOORED = {
    'navigation.position': HERE, 'navigation.speedOverGround': 0, 'navigation.courseOverGroundTrue': 0, 'navigation.headingTrue': 0,
    'environment.wind.speedApparent': 8, 'environment.wind.angleApparent': 0.9, 'environment.wind.speedTrue': 7, 'environment.wind.angleTrueWater': 1.1, 'environment.wind.directionTrue': 1.1,
    'environment.depth.belowTransducer': 12,
};
const PILOT = {
    options: {
        states: [{ name: 'standby', engaged: false }, { name: 'auto', engaged: true }],
        modes: ['compass', 'gps', 'route', 'windApparent', 'windTrue'],
        actions: [{ id: 'dodge', name: 'Dodge', available: true }, { id: 'tack', name: 'Tack', available: true }],
    },
    state: 'auto', mode: 'windApparent', engaged: true, target: 0.7,
};
/** `metres` ahead, `aside` to starboard */
const at = (metres, aside = 0) => ({ latitude: HERE.latitude + metres / 111320, longitude: HERE.longitude + aside / 77190 });
const LAYERS = { oceanMode: 'black', ais: true, showPolar: true, showSeamarks: true };

/** The texts as written in the page, before the capitals of the style sheet */
const TEXTS = `(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) {
        const { parentElement: p, textContent: text } = walker.currentNode;
        if (text.trim() && !/SCRIPT|STYLE|NOSCRIPT/.test(p.tagName) && p.checkVisibility()) texts.push(text.trim());
    }
    return texts;
})()`;
/** Every vessel drawn: { mmsi: [x, z] }, read from the 3D scene itself */
const FLEET = `(async () => {
    const gl = window.__OCEARO_RENDERER;
    if (!gl) return null;
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const fleet = {};
    scene?.traverse((o) => { if (o.userData.mmsi && o.visible) fleet[o.userData.mmsi.slice(-9)] = [o.position.x, o.position.z]; });
    return fleet;
})()`;

// Never right on a screen: a code name, a missing value, a key without its text
const BROKEN = [/\bunknown\b/i, /\bundefined\b/, /\bNaN\b/, /\[object/, /^[a-z]+[A-Z][a-zA-Z]*$/, /^[a-z]\w*(\.[a-z]\w*)+$/, /\{\{/];
// English left in French or German ("wind" is German too)
const ENGLISH = { fr: /\b(loading|the|wind|speed|heading|depth|with|from|not|your)\b/i, de: /\b(loading|the|speed|heading|depth|with|from|not|your)\b/i };

describe('display trials', { skip, timeout: 170000, concurrency: 3 }, () => {
    let browser;
    before(async () => { browser = await openBrowser(command, { kiosk: true }); });
    after(() => browser?.close());

    const board = async (t, config = {}) => {
        const boat = await startBoat();
        t.after(boat.stop);
        boat.state.pilot = PILOT;
        boat.set(MOORED);
        const screen = await browser.open(boat.url, { language: 'en', viewMode: 'boat', uiStates: LAYERS, ...config });
        t.after(screen.close);
        return { boat, screen };
    };
    const drawn = async (screen, count) => {
        for (let i = 0; i < 60; i += 1) {
            const fleet = await screen.run(FLEET);
            if (Object.keys(fleet ?? {}).length >= count) return fleet;
            await wait(500);
        }
        throw new Error(`Not ${count} vessels in the 3D view:\n${await screen.text()}`);
    };

    test('vessels that only send their position are drawn in 3D, under their MMSI', async (t) => {
        const { boat, screen } = await board(t);
        await screen.sees(/SOG/, 30000);
        const send = () => {
            boat.vessel('227000001', { position: at(600), speedOverGround: 0 });
            boat.vessel('227000002', { name: 'BELLE ILE', position: at(900, 300), speedOverGround: 0, design: { type: 60, length: 45, beam: 10 } });
        };
        send();
        const sending = setInterval(send, 2000);
        t.after(() => clearInterval(sending));
        await drawn(screen, 2);
        await screen.sees(/227000001/);
        await screen.sees(/BELLE ILE/);
        // Our own boat and the sea are there with them
        assert.ok(await screen.run('window.__OCEARO_RENDERER.info.render.triangles') > 20000, 'the 3D view is empty');
        assert.doesNotMatch(await screen.text(), /unknown/i);
    });

    test('a feed five minutes late neither sends the vessels across the screen nor back', async (t) => {
        const { boat, screen } = await board(t);
        await screen.sees(/SOG/, 30000);
        const north = { speedOverGround: 6, courseOverGroundTrue: 0, headingTrue: 0 };
        const now = Date.now();
        boat.vessel('227000001', { position: at(600, 400), ...north }, now - 2 * MIN);
        boat.vessel('227000002', { position: at(600, -400), ...north }, now);
        await drawn(screen, 2);
        // The next report of the first, 1.5 km on; for the second, an old one of another source
        const path = screen.run(`(async () => {
            const read = () => ${FLEET};
            const steps = [];
            const end = Date.now() + 4000;
            while (Date.now() < end) { steps.push([performance.now(), await read()]); }
            return steps;
        })()`);
        await wait(800);
        boat.vessel('227000001', { position: at(2100, 400), ...north }, Date.now());
        boat.vessel('227000002', { position: at(-1200, -400), ...north }, Date.now() - 5 * MIN);
        const steps = await path;
        const between = (mmsi) => steps.slice(1).map(([, fleet], i) => Math.abs((fleet[mmsi]?.[1] ?? 0) - (steps[i][1][mmsi]?.[1] ?? 0)));
        // One jump to where she is, not a crossing: at most one long step
        assert.equal(between('227000001').filter((d) => d > 45).length, 1, 'the vessel slid across the screen');
        assert.equal(between('227000002').filter((d) => d > 45).length, 0, 'the vessel was sent back');
    });

    for (const language of ['fr', 'de']) {
        test(`every page reads well in ${language}, with incomplete data`, async (t) => {
            const { boat, screen: first } = await board(t, { language, viewMode: 'app', currentView: 'autopilot' });
            const problems = [];
            const check = async (screen, view) => {
                for (const text of await screen.run(TEXTS)) {
                    if (BROKEN.some((wrong) => wrong.test(text)) || ENGLISH[language].test(text)) problems.push(`${view}: ${text}`);
                }
            };
            await wait(6000);
            await check(first, 'autopilot');
            for (const view of ['dashboard', 'battery', 'motor', 'logbook', 'settings']) {
                const screen = await browser.open(boat.url, { language, viewMode: 'app', currentView: view, uiStates: LAYERS });
                await wait(4000);
                boat.vessel('227000001', { position: at(600), speedOverGround: 0 });
                await wait(1000);
                await check(screen, view);
                await screen.close();
            }
            assert.deepEqual([...new Set(problems)], []);
        });
    }
});
