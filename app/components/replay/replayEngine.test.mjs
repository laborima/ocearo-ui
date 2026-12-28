import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heldByReplay, isReplaying, REPLAYED_PATHS, setReplaySink, startReplay, stopReplay } from './replayEngine.js';

test('a replay holds the live values back, never the alarms', (t) => {
    t.after(stopReplay);
    assert.equal(heldByReplay('navigation.position'), false);
    startReplay({ start: 0, end: 10000 }, [{ t: 0, lat: 46, lon: -1 }, { t: 10000, lat: 47, lon: -1 }]);
    assert.equal(heldByReplay('navigation.position'), true);
    assert.equal(heldByReplay('notifications.mob.1'), false);
    assert.equal(heldByReplay('notifications.navigation.anchor'), false);
});

test('once over, the place of the voyage is not taken for ours', () => {
    const store = {};
    setReplaySink((values) => Object.assign(store, values));
    startReplay({ start: 0, end: 10000 }, [{ t: 0, lat: 46, lon: -1, sog: 3 }]);
    assert.equal(store['navigation.position'].latitude, 46);
    stopReplay();
    assert.equal(isReplaying(), false);
    for (const path of REPLAYED_PATHS) assert.equal(store[path], null, path);
});
