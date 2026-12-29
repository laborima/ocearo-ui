import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { topsides } from './hullPaint.js';

/** As in Bomea's models: a named part, a group without a name, then the meshes */
const boat = (parts) => {
    const root = new THREE.Group();
    for (const [name, meshes] of Object.entries(parts)) {
        const part = new THREE.Group(), group = new THREE.Group();
        part.name = `part:trial#${name}`;
        root.add(part.add(group));
        for (const [color, size, side] of meshes) {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color }));
            if (side === 'inside') mesh.geometry.index.array.reverse();
            group.add(mesh);
        }
    }
    root.updateMatrixWorld(true);
    return root;
};
const colorsOf = ({ meshes }) => [...meshes].map((m) => m.material.color.getHexString());

test('the outer sides of the hull are painted, not the bottom, the lining nor the deck', () => {
    const found = topsides(boat({
        hull: [['#1d3f5a', [9, 0.1, 3]], ['#f1efe9', [9.9, 1.9, 3.1], 'inside'], ['#f4f6f7', [10, 1.2, 3.2]], ['#f4f6f7', [0.1, 1, 3]]],
        deck: [['#f4f6f7', [10, 3, 3.2]], ['#a87a4a', [5, 0.1, 2]]],
    }));
    assert.deepEqual(colorsOf(found), ['f4f6f7', 'f4f6f7']);
    assert.equal(found.color.getHexString(), 'f4f6f7');
});

test('a dark hull and a mirrored one are found too', () => {
    const root = boat({ hull: [['#ffffff', [9.9, 1.9, 3.1], 'inside'], ['#102040', [10, 1.2, 3.2]]] });
    assert.deepEqual(colorsOf(topsides(root)), ['102040']);
    root.scale.z = -1;
    root.updateMatrixWorld(true);
    assert.deepEqual(colorsOf(topsides(root)), ['102040']);
});

test('a model without a hull is left as it is', () => {
    assert.deepEqual(topsides(boat({ deck: [['#ffffff', [1, 1, 1]]] })), { meshes: new Set(), color: null });
});
