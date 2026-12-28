import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBoardHost } from './boardHost.js';

test('the servers on board are told from the internet', () => {
    for (const url of ['http://localhost:3000', 'https://boat.local:3443', 'http://192.168.8.4', 'http://10.10.10.1', 'http://172.20.0.2', 'http://[fe80::1]:3000', 'http://signalk']) {
        assert.equal(isBoardHost(new URL(url).hostname), true, url);
    }
    for (const url of ['https://embed.windy.com', 'https://172.32.0.1', 'https://pv.viewsurf.com', 'https://local.example.com']) {
        assert.equal(isBoardHost(new URL(url).hostname), false, url);
    }
});
