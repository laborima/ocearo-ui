import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownTrackPoints, rowsInOrder } from './recordedData.js';

test('history values come back in the order asked for, whatever the provider does', () => {
    const result = {
        values: [{ path: 'navigation.position', method: 'first' }, { path: 'b', method: 'max' }, { path: 'b', method: 'average' }],
        data: [['2026-07-01T10:00:00Z', [-1.2, 46.1], 9, 5]],
    };
    assert.deepEqual(rowsInOrder(result, ['b', 'b:average', 'missing', 'navigation.position']),
        [['2026-07-01T10:00:00Z', 9, 5, null, [-1.2, 46.1]]]);
    assert.equal(rowsInOrder(null, ['b']), null);
    assert.equal(rowsInOrder({ error: 'x' }, ['b']), null);
});

const track = (coordinates, coordTimes, more) => ({ type: 'Feature', geometry: { type: 'MultiLineString', coordinates }, properties: { coordTimes, ...more } });

test('own track: segments joined in time order, imported and undated tracks left out', () => {
    const points = ownTrackPoints({ features: [
        track([[[-1, 46], [-1.1, 46.1]], [[-1.2, 46.2]]], [['2026-07-01T10:00:00Z', '2026-07-01T10:01:00Z'], ['2026-07-01T12:00:00Z']]),
        track([[[5, 5], [5, 5], [5, 5], [5, 5]]], [Array(4).fill('2026-07-01T10:00:00Z')], { imported: '2026-08-01T00:00:00Z' }),
        { type: 'Feature', geometry: null, properties: {} },
    ] });
    assert.deepEqual(points.map((p) => p.lat), [46, 46.1, 46.2]);
});

test('no track API, and nothing recorded in the window, are not the same', () => {
    assert.equal(ownTrackPoints(null), null);
    assert.deepEqual(ownTrackPoints({ type: 'FeatureCollection', features: [] }), []);
});
