import { test } from 'node:test';
import assert from 'node:assert/strict';
import { failedAsset, retryDelay } from './paneRetry.js';

test('a failed pane is tried again, less and less often', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 20].map(retryDelay), [5000, 10000, 20000, 40000, 60000, 60000]);
});

test('the file that did not load is found in the error', () => {
    assert.equal(failedAsset(new Error('Could not load ./boats/x/boat.glb: fetch for "http://a/b" failed')), './boats/x/boat.glb');
    assert.equal(failedAsset(new Error('Error creating WebGL context.')), null);
    assert.equal(failedAsset(undefined), null);
});
