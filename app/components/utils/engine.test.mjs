import test from 'node:test';
import assert from 'node:assert/strict';
import { isEngineRunning } from './engine.js';

test('an engine runs by its Signal K state or its revolutions, whatever its name', () => {
    assert.equal(isEngineRunning({ 'propulsion.main.state': 'started' }), true);
    assert.equal(isEngineRunning({ 'propulsion.port.revolutions': 14 }), true);
    assert.equal(isEngineRunning({ 'propulsion.main.state': 'stopped', 'propulsion.main.revolutions': 0 }), false);
    assert.equal(isEngineRunning({ 'propulsion.main.revolutions': null }), false);
    assert.equal(isEngineRunning({}), false);
});
