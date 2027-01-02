/**
 * What a sailor sees with the data of a real boat, holes included: vessels
 * without a name or a size, reports minutes late, an autopilot with modes of
 * its own. In a real browser without internet, on the built app:
 * `npm run test:display`.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { HERE, startBoat } from './boat.mjs';
import { findBrowser, openBrowser } from './browser.mjs';
import { brokenTexts, drawn, FLEET, OWN_BOAT, scales, WRITTEN_IN_3D } from './reading.mjs';

const PAGE = new URL('../out/index.html', import.meta.url);
const command = findBrowser();
// Never skipped before a release (CI): the trials then fail
const skip = process.env.CI ? false : !command ? 'no Chrome or Chromium here'
    : !existsSync(PAGE) ? 'the app is not built (npm run build)' : false;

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

describe('display trials', { skip, timeout: 170000, concurrency: 3 }, () => {
    let browser;
    before(async () => { browser = await openBrowser(command, { kiosk: true }); });
    after(() => browser?.close());

    const board = async (t, config = {}, drops = undefined) => {
        const boat = await startBoat();
        t.after(boat.stop);
        boat.state.drops = drops;
        boat.state.pilot = PILOT;
        boat.set(MOORED);
        const screen = await browser.open(boat.url, { language: 'en', viewMode: 'boat', uiStates: LAYERS, ...config });
        t.after(screen.close);
        return { boat, screen };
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
        await screen.until('our boat and the sea in 3D', async () => await screen.run('window.__OCEARO_RENDERER.info.render.triangles') > 20000);
        assert.doesNotMatch(await screen.text(), /unknown/i);
    });

    test('zoomed out, the vessels stay to be seen and tapped, with nothing that was not chosen', async (t) => {
        const { boat, screen } = await board(t);
        await screen.sees(/SOG/, 30000);
        // Six miles off, where her 3D model is not drawn, and coming at us
        const send = () => {
            boat.set({ 'navigation.speedOverGround': 3 });
            boat.vessel('227000001', { name: 'CARGO', position: at(6000), speedOverGround: 6, courseOverGroundTrue: Math.PI, headingTrue: Math.PI, design: { type: 70, length: 120, beam: 20 } });
        };
        send();
        const sending = setInterval(send, 2000);
        t.after(() => clearInterval(sending));
        const height = `parseFloat((document.body.innerText.match(/Height\\s+([\\d.,]+)/i)?.[1] ?? '0').replace(',', ''))`;
        await screen.run(`(async () => {
            const canvas = document.querySelector('canvas');
            for (let i = 0; i < 200 && ${height} < 4; i++) {
                canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true, clientX: 300, clientY: 300 }));
                await new Promise((resolve) => setTimeout(resolve, 40));
            }
        })()`);
        // Her name is over her mark, and the time ahead at the end of our course
        const label = (text) => `[...document.querySelectorAll('.globe-label [data-rank]')].find((e) => e.textContent.includes('${text}') && e.getBoundingClientRect().width > 0)`;
        await screen.until('her name on the map', () => screen.run(`!!${label('CARGO')}`));
        assert.ok(await screen.run(`!!${label(' min')}`), 'the time ahead is written');
        assert.doesNotMatch(await screen.text(), /Open-Meteo/, 'no forecast that was not asked for');
        const tap = () => screen.run(`(() => {
            const canvas = document.querySelector('canvas');
            const box = ${label('CARGO')}.getBoundingClientRect();
            const at = { bubbles: true, pointerId: 1, isPrimary: true, button: 0, clientX: box.x + box.width / 2, clientY: box.bottom + 26 };
            canvas.dispatchEvent(new PointerEvent('pointerdown', { ...at, buttons: 1 }));
            canvas.dispatchEvent(new PointerEvent('pointerup', at));
        })()`);
        await tap();
        await screen.sees(/227000001/);
    });

    test('in a harbour, every boat at the size of the chart, ours included, from near or far', async (t) => {
        const { boat, screen } = await board(t, { selectedBoat: 'Sailboat' });
        await screen.sees(/SOG/, 30000);
        const send = () => boat.vessel('227000001', { name: 'NEIGHBOUR', position: at(60, 20), speedOverGround: 0, design: { type: 36, length: 12, beam: 4 } });
        send();
        const timer = setInterval(send, 1000);
        t.after(() => clearInterval(timer));
        await drawn(screen, 1);
        await screen.until('our boat in 3D', async () => (await screen.run(OWN_BOAT)).own > 1000, 30000);
        const { own, vessel } = await screen.run(scales('227000001', 12));
        // The positions are 0.7 scene units per metre
        const near = (await screen.run(FLEET))['227000001'];
        assert.ok(Math.abs(Math.hypot(...near) / Math.hypot(60, 20) - 0.7) < 0.05, `her position: ${near}`);
        assert.ok(Math.abs(own - 0.7) < 0.01, `our boat drawn at ${own} units per metre`);
        assert.ok(Math.abs(vessel - 0.7) < 0.05, `the neighbour drawn at ${vessel} units per metre`);
        // Further away: the view moves, not the vessels
        const press = (label) => screen.run(`document.querySelector('[aria-label="${label}"]').click()`);
        await press('Zoom out');
        await press('Zoom out');
        await wait(1500);
        assert.deepEqual(await screen.run(FLEET).then((fleet) => fleet['227000001'].map(Math.round)), near.map(Math.round));
        const sized = await screen.run(scales('227000001', 12));
        assert.ok(Math.abs(sized.own - 0.7) < 0.01, `our boat drawn at ${sized.own} units per metre`);
    });

    test('the second screen: what the chart table wants to know, without any 3D, alarms included', async (t) => {
        const boat = await startBoat();
        t.after(boat.stop);
        boat.set({ ...MOORED, 'navigation.headingTrue': 0.2443, 'environment.outside.pressure': 100650, 'electrical.batteries.1.voltage': 13.3 });
        const screen = await browser.open(`${boat.url}panel.html?lang=fr&theme=day`, undefined, { width: 1067, height: 600 });
        t.after(screen.close);
        for (const text of [/46°06\.000' N/, /001°24\.000' W/, /12\.0/, /014°/, /100[67]/, /13\.3/]) await screen.sees(text);
        assert.deepEqual((await brokenTexts(screen, 'fr')).filter((text) => text !== 'hPa'), []);
        assert.equal(await screen.run('document.querySelectorAll("canvas").length'), 0);
        assert.ok(await screen.run('document.documentElement.scrollHeight <= innerHeight'), 'nothing cut at the bottom');
        boat.set({ 'notifications.bilge': { state: 'alarm', method: ['visual', 'sound'], message: 'Water in the bilge' } });
        await screen.sees(/Water in the bilge/);
        assert.deepEqual(screen.crashes(), []);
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

    test('less text over the view when the crew asks for it, never less about a collision', async (t) => {
        const { boat, screen } = await board(t);
        boat.set({
            'navigation.speedOverGround': 3, 'navigation.courseOverGroundTrue': 0, 'navigation.headingTrue': 0, 'steering.rudderAngle': 0.1,
            'environment.wind.speedApparent': 8, 'environment.wind.angleApparent': 0.9, 'environment.wind.speedTrue': 7, 'environment.wind.directionTrue': 1.1, 'environment.wind.angleTrueWater': 1.1,
        });
        const send = () => {
            boat.vessel('227000001', { name: 'CARGO', position: at(1500), speedOverGround: 5, courseOverGroundTrue: Math.PI, headingTrue: Math.PI });
            // Clear of our course, and of the panels: a label under one of them hides
            boat.vessel('227000002', { name: 'BELLE ILE', position: at(2500, -1300), speedOverGround: 0 });
        };
        send();
        const sending = setInterval(send, 2000);
        t.after(() => clearInterval(sending));
        const written = (expected, wanted = true) => screen.until(`${wanted ? '' : 'no '}${expected} in 3D`, async () => expected.test(await screen.run(WRITTEN_IN_3D)) === wanted);
        const choose = async (level) => {
            await screen.run(`document.querySelector('[title="Layers"]').click()`);
            await screen.run(`new Promise((done) => setTimeout(done, 300)).then(() => [...document.querySelectorAll('[role=radio]')].find((b) => b.innerText === '${level}').click())`);
            await screen.run(`document.querySelector('[title="Layers"]').click()`);
        };
        const collision = async () => {
            await screen.sees(/keep clear|give way/i);
            await screen.sees(/CARGO/);
            await screen.sees(/collision risk/i);
        };

        await screen.sees(/BELLE ILE/, 30000);
        await screen.sees(/20 min/);
        await written(/Depth \d+/);
        await written(/6° /);
        await collision();

        await choose('Essential');
        await screen.noLongerSees(/20 min/);
        await written(/Depth \d+/, false);
        await written(/6° /, false);
        await screen.sees(/BELLE ILE/);
        await collision();

        await choose('Minimal');
        await screen.noLongerSees(/BELLE ILE/);
        await screen.sees(/SOG/);
        await collision();
        assert.equal(await screen.run(`JSON.parse(localStorage.getItem('ocearoConfig')).uiStates.textDetail`), 'minimal');
    });

    // The page itself has come: what it asks for next is lost
    const FIRST = existsSync(PAGE) ? readFileSync(PAGE, 'utf8') : '';
    const later = (path) => /\.(js|wasm|glb)$/.test(path) && !FIRST.includes(path.split('/').pop());
    test('the 3D library does not start, as now and then on a Raspberry Pi: the view is made again', async (t) => {
        const boat = await startBoat();
        t.after(boat.stop);
        boat.set(MOORED);
        // The first canvas never learns its size, which the library waits for
        const screen = await browser.open(boat.url, { language: 'en', viewMode: 'boat', selectedBoat: 'Sailboat', uiStates: LAYERS }, undefined, `
            window.__missed = 0;
            let first = null;
            const { observe } = ResizeObserver.prototype;
            ResizeObserver.prototype.observe = function (box, ...options) {
                const canvas = box.querySelector?.('canvas');
                first ??= canvas;
                if (canvas && canvas === first) window.__missed += 1;
                else observe.call(this, box, ...options);
            };`);
        t.after(screen.close);
        await screen.sees(/SOG/, 30000);
        await screen.until('a 3D view that did not start', () => screen.run('window.__missed > 0'));
        await screen.until('our boat in 3D', async () => (await screen.run(OWN_BOAT)).own > 1000, 30000);
    });

    test('a network cut while the 3D view loads: it comes by itself once the network is back', async (t) => {
        let down = true;
        const lost = new Set();
        const { screen } = await board(t, { selectedBoat: 'Sailboat' }, (path) => down && later(path) && lost.add(path));
        await screen.until('the programs of the 3D view lost', async () => lost.size > 0);
        await wait(3000);
        down = false;
        await screen.sees(/SOG/, 20000);
        await screen.until('our boat in 3D', async () => (await screen.run(OWN_BOAT)).own > 1000, 20000);
    });

    test('a network cut while the boat loads: she comes by herself once the network is back', async (t) => {
        let down = true;
        const lost = new Set();
        const { screen } = await board(t, { selectedBoat: 'Sailboat' }, (path) => down && /\/draco\//.test(path) && lost.add(path));
        await screen.until('the decoder of the model lost', async () => lost.size > 1, 30000);
        await wait(2000);
        down = false;
        await screen.until('our boat in 3D', async () => (await screen.run(OWN_BOAT)).own > 1000, 20000);
    });

    for (const language of ['fr', 'de']) {
        test(`every page reads well in ${language}, with incomplete data`, async (t) => {
            const { boat, screen: first } = await board(t, { language, viewMode: 'app', currentView: 'autopilot' });
            const problems = [];
            const check = async (screen, view) => {
                problems.push(...(await brokenTexts(screen, language)).map((text) => `${view}: ${text}`));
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
