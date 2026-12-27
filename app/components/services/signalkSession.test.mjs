import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from './signalkSession.js';

const makeConfig = (values, server = 'http://boat:3000') => {
    const state = { useAuthentication: true, username: '', password: '', authToken: '', authServer: '', ...values };
    return { state, server, getAll: () => ({ ...state }), saveConfig: (v) => { Object.assign(state, v); }, getSignalKUrl() { return this.server; } };
};
const answer = (status, body = {}) => ({ ok: status < 400, status, json: async () => body });

test('signing in keeps the token, never the password', async () => {
    const config = makeConfig();
    const calls = [];
    const session = createSession(config, async (url, options) => { calls.push([url, options]); return answer(200, { token: 'T' }); });
    await session.signIn('skipper', 'secret');
    assert.equal(session.token(), 'T');
    assert.equal(calls[0][0], 'http://boat:3000/signalk/v1/auth/login');
    assert.ok(!JSON.stringify(config.state).includes('secret'));
});

test('a password stored by an older version is exchanged, then erased', async () => {
    const config = makeConfig({ username: 'skipper', password: 'secret' });
    const session = createSession(config, async () => answer(200, { token: 'T' }));
    await Promise.all([session.ready(), session.ready()]);
    assert.equal(session.token(), 'T');
    assert.equal(config.state.password, '');
});

test('a stored password is erased when refused, kept while the server is out of reach', async () => {
    const refused = makeConfig({ username: 'skipper', password: 'old' });
    await createSession(refused, async () => answer(401)).ready();
    assert.equal(refused.state.password, '');
    assert.equal(refused.state.authToken, '');

    for (const failing of [async () => { throw new TypeError('Failed to fetch'); }, async () => answer(502)]) {
        const away = makeConfig({ username: 'skipper', password: 'secret' });
        await createSession(away, failing).ready();
        assert.equal(away.state.password, 'secret');
    }
});

test('a stored password that is not in use is erased without being sent', async () => {
    const config = makeConfig({ useAuthentication: false, username: 'skipper', password: 'secret' });
    let sent = 0;
    await createSession(config, async () => { sent++; return answer(200, { token: 'T' }); }).ready();
    assert.equal(sent, 0);
    assert.equal(config.state.password, '');
});

test('the token is never given to another server', () => {
    const config = makeConfig({ authToken: 'T', authServer: 'http://boat:3000' });
    const session = createSession(config);
    assert.equal(session.token(), 'T');
    config.server = 'https://demo.signalk.org';
    assert.equal(session.token(), null);
});

test('a token the server refuses is dropped, a newer one is not', async () => {
    const config = makeConfig({ authToken: 'T', authServer: 'http://boat:3000' });
    const session = createSession(config, async () => answer(401));
    await session.ready();
    assert.equal(session.token(), null);
    config.saveConfig({ authToken: 'T2', authServer: 'http://boat:3000' });
    session.expire('T');
    assert.equal(session.token(), 'T2');
});

test('an unreachable server says nothing about the token', async () => {
    const config = makeConfig({ authToken: 'T', authServer: 'http://boat:3000' });
    const session = createSession(config, async () => { throw new TypeError('Failed to fetch'); });
    await session.ready();
    assert.equal(session.token(), 'T');
});
