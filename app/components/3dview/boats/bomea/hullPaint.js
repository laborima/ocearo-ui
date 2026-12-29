import * as THREE from 'three';

/** Bomea names the parts "part:<slug>#<role>"; the meshes under them, at any depth, have no name of their own */
const ROLE = /#([a-z]+)/i;
export const role = (o) => (ROLE.exec(o.name || '')?.[1] || '').toLowerCase();
const partOf = (o) => (o ? role(o) || partOf(o.parent) : '');

/**
 * How much of a mesh stands upright, its front away from the middle of the
 * boat (the lining of the hull faces inwards, the bottom downwards), in m².
 */
const outerSide = (mesh) => {
    const { index, attributes: { position } } = mesh.geometry;
    const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
    const middle = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
    const at = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
    // A mirrored part has its faces the other way round
    const front = mesh.matrixWorld.determinant() < 0 ? -0.5 : 0.5;
    let area = 0;
    for (let i = 0; i + 2 < (index || position).count; i += 3) {
        at(a, i); at(b, i + 1); at(c, i + 2);
        b.sub(a); c.sub(a);
        a.sub(middle);
        const face = b.cross(c).multiplyScalar(front);
        const size = face.length();
        if (Math.abs(face.y) < 0.7 * size) area += Math.sign(face.dot(a)) * size;
    }
    return area;
};

/**
 * The topsides of a Bomea boat, the part an owner paints: the meshes of the
 * hull in the colour that covers most of its outer sides. Bottom, boot top,
 * stripes, windows and deck keep the colours of the model.
 *
 * @param {THREE.Object3D} root - with its world matrices up to date
 * @returns {{ meshes: Set<THREE.Mesh>, color: THREE.Color|null }}
 */
export const topsides = (root) => {
    const looks = new Map();
    root.traverse((o) => {
        if (!o.isMesh || !o.material?.color || !o.geometry.attributes.position || partOf(o) !== 'hull') return;
        const key = o.material.color.getHexString();
        if (!looks.has(key)) looks.set(key, { meshes: new Set(), color: o.material.color.clone(), area: 0 });
        const look = looks.get(key);
        look.meshes.add(o);
        look.area += outerSide(o);
    });
    const [widest] = [...looks.values()].sort((a, b) => b.area - a.area);
    return widest?.area > 0 ? widest : { meshes: new Set(), color: null };
};
