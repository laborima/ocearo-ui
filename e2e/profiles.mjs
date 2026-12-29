/**
 * The same display for different sailors: waters, boat, language, units and
 * screen change together, a few likely crews rather than every combination.
 * In a real browser without internet, on the built app: `npm run test:display`.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { startBoat } from './boat.mjs';
import { findBrowser, openBrowser } from './browser.mjs';
import { bomeaModel } from './glb.mjs';
import { brokenTexts, drawn } from './reading.mjs';

const command = findBrowser();
// Never skipped before a release (CI): the trials then fail
const skip = process.env.CI ? false : !command ? 'no Chrome or Chromium here'
    : !existsSync(new URL('../out/index.html', import.meta.url)) ? 'the app is not built (npm run build)' : false;

const HOUR = 3600000;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const bomeaBoat = (origin, file) => ({
    selectedBoat: 'Trial 10', boatChosen: true, bomeaUrl: origin,
    bomeaBoats: [{
        name: 'Trial 10', modelPath: 'bomea', source: 'bomea', capabilities: ['navigation', 'rudder', 'sail', 'color'],
        bomea: { slug: 'trial', url: `${origin}/${file}`, version: 1, rig: { I: 13, J: 3.8, P: 11.5, E: 4 } },
    }],
});
const PHONE = { width: 390, height: 844, mobile: true };
const TABLET = { width: 1024, height: 768 };

/**
 * `tide`: heights in metres of the last low and the next high water, null
 * where no plugin gives one. `sees`: what has to be read on the screen.
 */
const CREWS = [
    {
        name: 'La Rochelle, in French, strong tide with its coefficient',
        at: [46.146, -1.21], tide: { low: 1.1, high: 6.2, now: 3.7, coefficient: 95 },
        config: { language: 'fr' }, sees: [/6\.2 ?m/, /1\.1 ?m/, /C ?95/, /\b12(\.0)? ?m\b/, /MARÉE/i],
    },
    {
        name: 'Newport (United States), feet and Fahrenheit, low water under the chart datum',
        at: [41.48, -71.33], tide: { low: -0.2, high: 1.1, now: 0.4 },
        config: { language: 'en', selectedBoat: 'Sailboat', depthUnits: 'ft', temperatureUnits: 'F', distanceUnits: 'mi', speedUnits: 'mph' },
        sees: [/39\.4 ?ft/, /3\.6 ?ft/, /-0\.7 ?ft/, /59(\.0)? ?°F/], never: /\d ?m\b(?!ph|i)/,
    },
    {
        name: 'the St Lawrence (Canada), in French on a tablet, a catamaran that only knows her magnetic heading',
        at: [47.42, -70.5], tide: { low: 0.6, high: 5.8, now: 3 }, size: TABLET, magnetic: true,
        config: { language: 'fr', selectedBoat: 'Catamaran 14', theme: 'night' }, sees: [/5\.8 ?m/, /0\.6 ?m/],
    },
    {
        name: 'the Baltic, in German, a Bomea boat, no tide at all',
        at: [54.45, 10.25], tide: null, bomea: 'model.glb',
        config: { language: 'de' }, sees: [/\b12(\.0)? ?m\b/], model: { triangles: 60, length: 10, beam: 3.2 },
    },
    {
        name: 'a Bomea boat whose model cannot be downloaded: another boat is drawn instead',
        at: [48.38, -4.49], tide: null, bomea: 'missing.glb',
        config: { language: 'fr' }, sees: [/\b12(\.0)? ?m\b/], own: 5000,
    },
    {
        name: 'Fiji, on a phone, vessels across the 180th meridian',
        at: [-17.5, 179.9995], tide: { low: 0.3, high: 1.6, now: 1 }, size: PHONE,
        config: { language: 'en' }, sees: [/\b1\.0 ?m ▲/], phone: true,
    },
];

/**
 * Triangles of our own boat, and of a Bomea model: hull, keel, rudder, mast and
 * boom, 12 each, her own sail hidden; with the metres of her hull.
 */
const OWN_BOAT = `(async () => {
    const gl = window.__OCEARO_RENDERER;
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const model = { triangles: 0 };
    let own = 0;
    scene.traverse((o) => {
        if (o.name !== 'own-boat') return;
        o.traverse((m) => {
            if (!m.isMesh || m.userData.tag === undefined) return;
            model.triangles += m.geometry.index.count / 3;
            if (m.userData.tag !== 'hull') return;
            m.geometry.computeBoundingBox();
            const { min, max } = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
            model.length = Math.round((max.z - min.z) / 0.07) / 10;
            model.beam = Math.round((max.x - min.x) / 0.07) / 10;
        });
        o.traverse((m) => { if (m.isMesh && m.geometry) own += (m.geometry.index?.count ?? m.geometry.attributes.position?.count ?? 0) / 3; });
    });
    return { own, model };
})()`;

describe('crews', { skip, timeout: 170000, concurrency: process.env.CI ? 1 : 3 }, () => {
    let browser;
    before(async () => { browser = await openBrowser(command, { kiosk: true }); });
    after(() => browser?.close());

    const start = async (t, { at: [latitude, longitude], tide, magnetic }) => {
        const boat = await startBoat();
        t.after(boat.stop);
        const now = Date.now();
        boat.set({
            'navigation.position': { latitude, longitude }, 'navigation.speedOverGround': 0,
            ...(magnetic ? { 'navigation.headingMagnetic': 0 } : { 'navigation.headingTrue': 0, 'navigation.courseOverGroundTrue': 0 }),
            'environment.depth.belowTransducer': 12, 'environment.depth.belowSurface': 12, 'environment.outside.temperature': 288.15,
            'environment.wind.speedApparent': 8, 'environment.wind.angleApparent': 0.9, 'environment.wind.speedTrue': 7, 'environment.wind.directionTrue': 1.1,
            ...(tide && {
                'environment.tide.heightNow': tide.now, 'environment.tide.heightHigh': tide.high, 'environment.tide.heightLow': tide.low,
                'environment.tide.timeLow': new Date(now - 3 * HOUR).toISOString(), 'environment.tide.timeHigh': new Date(now + 3 * HOUR).toISOString(),
                ...(tide.coefficient && { 'environment.tide.coeffNow': tide.coefficient }),
            }),
        });
        return boat;
    };

    for (const crew of CREWS) {
        test(crew.name, async (t) => {
            const boat = await start(t, crew);
            boat.state.files['/model.glb'] = bomeaModel();
            const screen = await browser.open(boat.url, {
                viewMode: 'boat', uiStates: { oceanMode: 'black', ais: true, showPolar: true, showSeamarks: true },
                ...(crew.bomea && bomeaBoat(new URL(boat.url).origin, crew.bomea)), ...crew.config,
            }, crew.size);
            t.after(screen.close);
            // One vessel 600 m to the north, one 600 m to the east
            const [latitude, longitude] = crew.at;
            const east = longitude + 600 / (111320 * Math.cos(latitude * Math.PI / 180));
            const send = () => {
                boat.vessel('227000001', { name: 'NORTH', position: { latitude: latitude + 600 / 111320, longitude }, speedOverGround: 0 });
                boat.vessel('227000002', { name: 'EAST', position: { latitude, longitude: east > 180 ? east - 360 : east }, speedOverGround: 0 });
            };
            const sending = setInterval(send, 1000);
            t.after(() => clearInterval(sending));
            const fleet = await drawn(screen, 2);
            const place = (mmsi) => fleet[mmsi].map((v) => Math.round(v / 42)); // 0.7 unit a metre, to 60 m
            assert.deepEqual([place('227000001'), place('227000002')].map((p) => p.map((v) => v + 0)), [[0, -10], [10, 0]]);
            for (const expected of crew.sees) await screen.sees(expected, 8000);
            // The model of the boat may still be loading
            let { own, model } = await screen.run(OWN_BOAT);
            for (let i = 0; i < 20 && own <= (crew.own ?? 50); i += 1) {
                await wait(500);
                ({ own, model } = await screen.run(OWN_BOAT));
            }
            assert.ok(own > (crew.own ?? 50), `our own boat is not drawn (${own} triangles)`);
            if (crew.model) assert.deepEqual(model, crew.model);
            // The layout of a telephone, not that of a small window
            assert.equal(await screen.run(`!!document.querySelector('button[title][aria-label][aria-expanded]')`), !!crew.phone);
            if (crew.never) assert.doesNotMatch(await screen.text(), crew.never);
            assert.deepEqual(await brokenTexts(screen, crew.config.language), []);
            assert.deepEqual(screen.crashes(), []);
        });
    }

    test('three screens on board, each with its language and units, one alarm', async (t) => {
        const boat = await start(t, CREWS[0]);
        const uiStates = { oceanMode: 'black', ais: true };
        const screens = await Promise.all([
            browser.open(boat.url, { viewMode: 'boat', language: 'fr', uiStates }),
            browser.open(boat.url, { viewMode: 'boat', language: 'de', uiStates, depthUnits: 'ft' }, TABLET),
            browser.open(boat.url, { viewMode: 'boat', language: 'en', uiStates, theme: 'day' }, PHONE),
        ]);
        t.after(() => Promise.all(screens.map((screen) => screen.close())));
        const [french, german, phone] = screens;
        await Promise.all([french.sees(/\b12(\.0)? ?m\b/, 30000), german.sees(/39\.4\s*ft/, 30000), phone.sees(/\b12(\.0)? ?m\b/, 30000)]);
        const id = 'drag-1';
        const drag = (acknowledged) => boat.set({ 'notifications.navigation.anchor.drag': { id, state: 'emergency', message: 'Anchor dragging: 60 m', method: ['visual', 'sound'], status: { canAcknowledge: true, canSilence: false, acknowledged } } });
        // As the server does: one screen acknowledges, all are told
        boat.state.onPost = (path) => { if (path.endsWith(`/${id}/acknowledge`)) drag(true); };
        drag(false);
        await Promise.all(screens.map((screen) => screen.sees(/60 m/)));
        await french.tapButton('Acquitter');
        await Promise.all(screens.map((screen) => screen.noLongerSees(/60 m/)));
        for (const screen of screens) assert.deepEqual(screen.crashes(), []);
    });
});
