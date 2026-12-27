import test from 'node:test';
import assert from 'node:assert/strict';
import { addBoatUrl, bomeaLang, logbookUrl, onBomea } from './bomeaLinks.js';

const B = 'https://bomea.app';

test('Bomea opens in Ocearo\'s language, in English when it does not have it', () => {
    assert.equal(bomeaLang('fr'), 'fr');
    assert.equal(bomeaLang('pt-BR'), 'pt');
    for (const l of ['da', 'el', 'fi', 'pl', 'sv', '', undefined]) assert.equal(bomeaLang(l), 'en');
});

test('addresses given by the server are used on the address Ocearo knows', () => {
    assert.equal(onBomea('http://app.bomea.app/api/ocearo/models/x/model.glb', B), `${B}/api/ocearo/models/x/model.glb`);
    assert.equal(onBomea('/media/a.glb?v=2', B), `${B}/media/a.glb?v=2`);
    assert.equal(onBomea('http://192.168.1.4:3000/a.glb', 'http://192.168.1.4:3000'), 'http://192.168.1.4:3000/a.glb');
    assert.equal(onBomea('https://notbomea.app/a.glb', B), 'https://notbomea.app/a.glb');
});

test('logbook and boat form', () => {
    assert.equal(logbookUrl(B, 'en', 'ab-1'), `${B}/en/account/boats/ab-1`);
    assert.equal(logbookUrl(B, 'fr', 'ab-1', 'log'), `${B}/fr/account/boats/ab-1?tab=log`);
    assert.equal(logbookUrl(B, 'fr', ''), `${B}/fr/account`);
    assert.equal(addBoatUrl(B, 'de', 'Dufour 310'), `${B}/de/account?addmodel=Dufour%20310#boats`);
    assert.equal(addBoatUrl(B, 'de'), `${B}/de/account#boats`);
});
