import test from 'node:test';
import assert from 'node:assert/strict';
import { keepMuted, mutedNow, silence } from './muteStore.js';

const KEY = 'collision.227000000';

test('a silenced collision stays silent when it flickers, and sounds again later', () => {
    silence([KEY]);
    keepMuted([], 0);
    keepMuted([KEY], 5000);
    assert.equal(mutedNow()[KEY], 'silenced');
    keepMuted([], 10000);
    keepMuted([KEY], 200000);
    assert.equal(mutedNow()[KEY], undefined);
});

test('another alarm sounds again as soon as it comes back', () => {
    silence(['notifications.bilge']);
    keepMuted([], 0);
    assert.equal(mutedNow()['notifications.bilge'], undefined);
});
