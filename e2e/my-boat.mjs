/**
 * "My boat": a new boat on board, entered from Bomea, by hand, or later. In a
 * real browser without internet, on the built app: `npm run test:display`.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { HERE, startBoat } from './boat.mjs';
import { findBrowser, openBrowser } from './browser.mjs';
import { brokenTexts } from './reading.mjs';

const command = findBrowser();
// Never skipped before a release (CI): the trials then fail
const skip = process.env.CI ? false : !command ? 'no Chrome or Chromium here'
    : !existsSync(new URL('../out/index.html', import.meta.url)) ? 'the app is not built (npm run build)' : false;

const VPP = { angles: [52, 60, 75, 90, 110, 120, 135, 150], speeds: [6, 12, 20], 52: [4, 5.6, 6], 60: [4.3, 5.9, 6.3], 75: [4.5, 6.2, 6.7], 90: [4.6, 6.4, 6.8], 110: [4.7, 6.5, 7], 120: [4.6, 6.4, 6.9], 135: [4.4, 6.2, 6.7], 150: [4, 5.7, 6.1] };
const MODEL = { code: 'B-000281', slug: 'trial-28', name: 'Trial 28', builder: 'Yard', years: [1995, 2000], type: 'sail', rig: { multihull: false }, dimensions: { loa_m: 8.69, beam_m: 2.87, draft_m: 1.22 }, model: null, polar: { vpp: VPP } };
const LAYERS = { oceanMode: 'black', ais: true, showPolar: true, showLaylines3D: true };
const PHONE = { width: 390, height: 844, mobile: true };

describe('my boat', { skip, timeout: 170000, concurrency: 3 }, () => {
    let browser;
    before(async () => { browser = await openBrowser(command, { kiosk: true }); });
    after(() => browser?.close());

    const board = async (t, { config = {}, size, set, state } = {}) => {
        const boat = await startBoat();
        t.after(boat.stop);
        Object.assign(boat.state, { boat: null }, state);
        boat.set({
            'navigation.position': HERE, 'navigation.speedOverGround': 3, 'navigation.courseOverGroundTrue': 0, 'navigation.headingTrue': 0,
            'environment.wind.speedTrue': 6, 'environment.wind.angleTrueWater': 0.8, 'environment.wind.directionTrue': 0.8, 'environment.depth.belowTransducer': 12, ...set,
        });
        const screen = await browser.open(boat.url, { language: 'en', viewMode: 'boat', uiStates: LAYERS, bomeaUrl: new URL(boat.url).origin, ...config }, size);
        t.after(screen.close);
        const press = async (label) => {
            const find = `[...document.querySelectorAll('button')].filter((b) => b.checkVisibility()).find((b) => b.innerText.trim().toLowerCase().startsWith(${JSON.stringify(label.toLowerCase())}))`;
            await screen.until(`the button ${label}`, () => screen.run(`!!${find}`));
            await screen.run(`${find}.scrollIntoView({ block: 'center' })`);
            await screen.tap(...await screen.run(`(() => { const r = ${find}.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`));
        };
        const fill = (label, value) => screen.run(`(() => {
            const input = [...document.querySelectorAll('label')].find((l) => l.innerText.toLowerCase().startsWith(${JSON.stringify(label.toLowerCase())}))?.querySelector('input, select') ?? document.querySelector('[role=dialog] input');
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, ${JSON.stringify(value)});
            input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        })()`);
        // To look at the page: OCEARO_PICTURES=folder
        const picture = async (name) => {
            if (!process.env.OCEARO_PICTURES) return;
            mkdirSync(process.env.OCEARO_PICTURES, { recursive: true });
            writeFileSync(`${process.env.OCEARO_PICTURES}/${name}.png`, await screen.picture());
        };
        return { boat, screen, press, fill, picture };
    };

    test('nobody said which boat it is: no layline, one reminder; taken from Bomea, they come', async (t) => {
        const asked = [];
        const { boat, screen, press, fill, picture } = await board(t, { state: {
            bomea: (path, req, json) => { asked.push(path); return path.endsWith('/models') ? json({ models: [MODEL] }) : json(MODEL); },
        } });
        await screen.sees(/Enter your boat/, 30000);
        await picture('1-reminder');
        assert.doesNotMatch(await screen.text(), /tack \d{3}°|estimated polar/i);
        await press('My boat');
        await screen.sees(/Which boat is this/);
        await picture('2-sources');
        await press('Search Bomea');
        await fill('nothing', 'trial');
        await press('Search');
        await screen.sees(/Trial 28/);
        await picture('3-search');
        await press('Take the data');
        await screen.sees(/estimated polar/);
        await picture('4-form');
        assert.deepEqual(await brokenTexts(screen, 'en'), []);
        await press('Save');
        await screen.sees(/Shared with all the screens/);
        assert.deepEqual([boat.state.boat.draft, boat.state.boat.length, boat.state.boat.origins.draft], [1.22, 8.69, 'bomea']);
        // All of it came from Bomea: nothing to give back
        assert.doesNotMatch(await screen.text(), /Complete Bomea/);
        await press('Close');
        await screen.sees(/estimated polar/);
        await picture('5-laylines');
        assert.ok(!boat.state.posts.length);
        assert.deepEqual(asked, ['/api/ocearo/models', '/api/ocearo/models/trial-28']);
        assert.deepEqual(screen.crashes(), []);
    });

    test('Bomea does not answer, then does not know the boat: entered by hand, then offered to Bomea', async (t) => {
        let up = false;
        const given = [];
        const { boat, screen, press, fill, picture } = await board(t, {
            config: { language: 'fr' }, set: { 'design.length': { overall: 11.2 } },
            state: { bomea: async (path, req, json) => {
                if (!up) return req.socket.destroy();
                if (path.endsWith('/contributions')) { given.push([req.headers.authorization, JSON.parse(Buffer.concat(await req.toArray()).toString())]); return json({ id: '1' }, 201); }
                return json({ models: [] });
            } },
        });
        await screen.run(`localStorage.setItem('ocearoBomeaAuth', JSON.stringify({ base: location.origin, access_token: 'trial' }))`);
        await screen.sees(/Renseignez votre bateau/, 30000);
        await press('Mon bateau');
        await screen.sees(/Trouvé sur le serveur : Longueur/);
        await press('Chercher dans Bomea');
        await fill('rien', 'Inconnu 33');
        await press('Rechercher');
        await screen.sees(/Bomea ne répond pas/);
        await picture('6-no-answer');
        up = true;
        await press('Réessayer');
        await screen.sees(/n'est pas encore dans Bomea/);
        await picture('7-not-found');
        await press('Saisir à la main');
        await screen.sees(/zones? de danger|Tirant d'eau/);
        await press('Enregistrer');
        await screen.sees(/Indiquez le tirant d'eau/);
        assert.equal(boat.state.boat, null);
        await fill("Tirant d'eau", '1,85');
        await press('Enregistrer');
        await screen.sees(/Compléter Bomea/);
        await picture('8-share');
        assert.deepEqual(given, []);
        await press('Envoyer à Bomea');
        await screen.sees(/Envoyé/);
        assert.deepEqual(given, [['Bearer trial', { model: 'Inconnu 33', code: null, type: 'sail', keel: 'fixed', length_m: 11.2, draft_m: 1.85 }]]);
        assert.deepEqual(await brokenTexts(screen, 'fr'), []);
        assert.deepEqual(screen.crashes(), []);
    });

    test('an older ocearo-core, on a phone, in feet: kept on this screen, and "later" is heard', async (t) => {
        const { boat, screen, press, fill, picture } = await board(t, { config: { depthUnits: 'ft' }, size: PHONE, state: { boat: undefined } });
        await screen.sees(/Enter your boat/, 30000);
        await picture('9-phone');
        await press('My boat');
        await press('Enter by hand');
        await fill('Draft', '6.5');
        await fill('Type', 'motor');
        await press('Save');
        await screen.sees(/Kept on this screen only/);
        assert.equal(await screen.run(`JSON.parse(localStorage.getItem('ocearoConfig')).boat.draft`), 1.98);
        assert.equal(boat.state.boat, undefined);

        const later = await board(t);
        await later.screen.sees(/Enter your boat/, 30000);
        await later.press('Later');
        await later.screen.noLongerSees(/Enter your boat/);
    });
});
