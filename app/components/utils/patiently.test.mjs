import { test } from 'node:test';
import assert from 'node:assert/strict';
import { downloadDelay, patiently } from './patiently.js';

const chunkError = () => Object.assign(new Error('Failed to load chunk /_next/a.js from module 1'), { name: 'ChunkLoadError' });
const failing = (times, error) => {
    let calls = 0;
    return async () => {
        calls += 1;
        if (calls <= times) throw error();
        return calls;
    };
};
const answering = (t, answer) => t.mock.method(globalThis, 'fetch', answer);

test('a download is tried again until it succeeds, less and less often', async (t) => {
    answering(t, async () => { throw new TypeError('Failed to fetch'); });
    const waits = [];
    assert.equal(await patiently(failing(6, chunkError), { wait: async (ms) => { waits.push(ms); } }), 7);
    assert.deepEqual(waits, [1000, 2000, 4000, 8000, 15000, 15000]);
    assert.equal(downloadDelay(40), 15000);
});

test('a program the server no longer has is not waited for', async (t) => {
    answering(t, async () => ({ status: 404 }));
    await assert.rejects(patiently(failing(1, chunkError), { wait: async () => {} }), /Failed to load chunk/);
});

test('an error of the program itself is thrown at once', async () => {
    await assert.rejects(patiently(failing(1, () => new TypeError('x is undefined')), { wait: async () => {} }), /x is undefined/);
});
