import test from 'node:test';
import assert from 'node:assert/strict';
import { buoyageAt, lateralColours } from './buoyage.js';

test('green to port in the Americas, Japan, Korea and the Philippines, red elsewhere', () => {
    const B = { newport: [41.5, -71.3], quebec: [46.8, -71.2], halifax: [44.6, -63.5], stJohns: [47.6, -52.7], vancouver: [49.3, -123.1], kodiak: [57.8, -152.4], honolulu: [21.3, -157.9], martinique: [14.6, -61.1], rio: [-22.9, -43.1], ushuaia: [-54.8, -68.3], tokyo: [35.5, 139.8], naha: [26.2, 127.7], busan: [35.1, 129], manila: [14.6, 120.9] };
    const A = { laRochelle: [46.1, -1.2], kiel: [54.4, 10.2], horta: [38.5, -28.6], reykjavik: [64.1, -21.9], nuuk: [64.2, -51.7], sydney: [-33.8, 151.2], auckland: [-36.8, 174.8], papeete: [-17.5, -149.6], suva: [-18.1, 178.4], singapore: [1.2, 103.8], shanghai: [31.3, 121.8], keelung: [25.2, 121.7], capeTown: [-33.9, 18.4], dakar: [14.7, -17.4], vladivostok: [43.1, 131.9] };
    for (const [port, at] of Object.entries(B)) assert.equal(buoyageAt(...at), 'iala-b', port);
    for (const [port, at] of Object.entries(A)) assert.equal(buoyageAt(...at), 'iala-a', port);
});

test('colours of the lateral marks', () => {
    assert.deepEqual(lateralColours('port', 'iala-a'), ['red']);
    assert.deepEqual(lateralColours('port', 'iala-b'), ['green']);
    assert.deepEqual(lateralColours('starboard', 'iala-b'), ['red']);
    assert.deepEqual(lateralColours('preferred_channel_port', 'iala-b'), ['red', 'green', 'red']);
});
