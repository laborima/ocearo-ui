import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bake, batchMeshes, part } from './batch.js';

const near = (actual, expected) => [...actual].forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-5, `${[...actual]} / ${expected}`));
const triangle = () => new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
/** The side a baked triangle is seen from, by its winding */
const facing = (g, t = 0) => {
    const [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(t * 3 + i)));
    return b.sub(a).cross(c.sub(a)).normalize().toArray();
};
const mesh = (material, name = '') => Object.assign(new THREE.Mesh(triangle(), material), { name });
const paint = (color, more) => new THREE.MeshStandardMaterial({ color, ...more });
const meshesOf = (o) => { const list = []; o.traverse((m) => { if (m.isMesh) list.push(m); }); return list; };

test('parts keep their place, colour and opacity', () => {
    const g = bake([part(triangle(), { color: '#ff0000' }), part(triangle(), { position: [5, 0, 0], rotation: [0, Math.PI, 0], color: '#0000ff', opacity: 0.5 })]);
    assert.equal(g.attributes.position.count, 6);
    near(g.attributes.position.array.slice(9), [5, 0, 0, 4, 0, 0, 5, 1, 0]);
    near(g.attributes.normal.array.slice(9, 12), [0, 0, -1]);
    near(g.attributes.color.array.slice(8, 16), [1, 0, 0, 1, 0, 0, 1, 0.5]);
});

test('a mirrored part is still seen from outside', () => {
    const matrix = new THREE.Matrix4().makeScale(1, 1, -1);
    for (const geometry of [triangle(), triangle().setIndex([0, 1, 2])]) {
        const g = bake([{ geometry, matrix }]);
        near(facing(g), [0, 0, -1]);
        near(g.attributes.normal.array.slice(0, 3), [0, 0, -1]);
    }
});

test('quantized positions are read at their size', () => {
    const geometry = triangle();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Int16Array([0, 0, 0, 32767, 0, 0, 0, 32767, 0]), 3, true));
    near(bake([{ geometry }]).attributes.position.array, [0, 0, 0, 1, 0, 0, 0, 1, 0]);
});

test('a model is drawn in as many meshes as it has kinds of materials', () => {
    const root = new THREE.Group();
    const arm = new THREE.Group();
    arm.position.x = 3;
    root.add(mesh(paint('red')), mesh(paint('blue')), mesh(paint('red', { side: THREE.DoubleSide })), arm);
    arm.add(mesh(paint('green')));
    root.position.set(9, 9, 9);
    const { group } = batchMeshes(root);
    const [first, second] = meshesOf(group);
    assert.deepEqual([group.children.length, first.geometry.attributes.position.count, second.geometry.attributes.position.count], [2, 9, 3]);
    near(first.geometry.attributes.position.array.slice(18, 21), [3, 0, 0]);
    assert.equal(root.children[0].material.color.getHexString(), 'ff0000');
});

test('hidden and moving parts are left out, painted ones can be coloured later', () => {
    const root = new THREE.Group();
    const sail = new THREE.Group();
    const boom = new THREE.Group();
    sail.visible = false;
    sail.add(mesh(paint('white')));
    boom.add(mesh(paint('white')));
    root.add(sail, boom, mesh(paint('red'), 'hull'), mesh(paint('red')));
    const { group } = batchMeshes(root, { apart: [boom], tag: (o) => o.name });
    const [hull, rest] = meshesOf(group);
    assert.equal(group.children.length, 2);
    assert.equal(hull.userData.tag, 'hull');
    near(hull.geometry.attributes.color.array.slice(0, 4), [1, 1, 1, 1]);
    near(rest.geometry.attributes.color.array.slice(0, 4), [1, 0, 0, 1]);
});

test('textured and see-through parts stay as they came, at their place', () => {
    const root = new THREE.Group();
    const glass = paint('white', { transparent: true, opacity: 0.4 });
    const far = mesh(glass);
    far.position.z = -4;
    root.add(mesh(paint('white', { map: new THREE.Texture() })), mesh(glass), far);
    const meshes = meshesOf(batchMeshes(root).group);
    assert.equal(meshes.length, 3);
    assert.ok(meshes[0].material.map);
    assert.equal(meshes[2].material.opacity, 0.4);
    assert.equal(meshes[2].position.z, -4);
});
