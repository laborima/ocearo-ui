/**
 * Fixed parts drawn together. Each mesh costs the processor a draw call,
 * whatever its size: the compass dots, the deck graduations or the hundreds
 * of parts of a Bomea boat are baked into a few meshes, their colours kept in
 * the vertices. Only parts that never move against each other belong together.
 */
import * as THREE from 'three';

const _v = new THREE.Vector3();
const _normalMatrix = new THREE.Matrix3();
const IDENTITY = new THREE.Matrix4();
const WHITE = new THREE.Color(1, 1, 1);

/** A part of `bake`: a geometry placed and coloured with the props a mesh would take */
export const part = (geometry, { position = [0, 0, 0], rotation = [0, 0, 0], color, opacity } = {}) => ({
    geometry,
    color: color === undefined ? undefined : new THREE.Color(color),
    opacity,
    matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).setPosition(...(position.isVector3 ? position.toArray() : position)),
});

/**
 * One geometry from many: positions, normals and a colour with its opacity per
 * vertex (material: `vertexColors`, and `transparent` where the opacity counts).
 *
 * @param {{ geometry: THREE.BufferGeometry, matrix?: THREE.Matrix4, color?: THREE.Color, opacity?: number }[]} parts
 */
export const bake = (parts) => {
    let vertices = 0;
    let corners = 0;
    for (const { geometry: g } of parts) {
        vertices += g.attributes.position.count;
        corners += g.index ? g.index.count : g.attributes.position.count;
    }
    const position = new Float32Array(vertices * 3);
    const normal = new Float32Array(vertices * 3);
    const color = new Float32Array(vertices * 4);
    const index = new (vertices > 65535 ? Uint32Array : Uint16Array)(corners);
    let v = 0;
    let c = 0;
    for (const { geometry: g, matrix = IDENTITY, color: tint = WHITE, opacity = 1 } of parts) {
        // Read through the accessors: glTF models may be quantized or interleaved
        const { position: p, normal: n, color: k } = g.attributes;
        const own = k?.itemSize === 4;
        _normalMatrix.getNormalMatrix(matrix);
        for (let i = 0; i < p.count; i++) {
            const at = v + i;
            _v.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(position, at * 3);
            if (n) _v.fromBufferAttribute(n, i).applyMatrix3(_normalMatrix).normalize().toArray(normal, at * 3);
            color[at * 4] = tint.r * (k ? k.getX(i) : 1);
            color[at * 4 + 1] = tint.g * (k ? k.getY(i) : 1);
            color[at * 4 + 2] = tint.b * (k ? k.getZ(i) : 1);
            color[at * 4 + 3] = opacity * (own ? k.getW(i) : 1);
        }
        const count = g.index ? g.index.count : p.count;
        // A mirrored part is turned inside out: its triangles are wound the other way
        const mirrored = matrix.determinant() < 0;
        for (let i = 0; i < count; i++) {
            const from = mirrored ? i - (i % 3) + 2 - (i % 3) : i;
            index[c + i] = v + (g.index ? g.index.getX(from) : from);
        }
        v += p.count;
        c += count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(position, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    out.setAttribute('color', new THREE.BufferAttribute(color, 4));
    out.setIndex(new THREE.BufferAttribute(index, 1));
    return out;
};

// What tells two materials apart once their colour is in the vertices
const LOOK = ['type', 'side', 'blending', 'depthTest', 'depthWrite', 'alphaTest', 'wireframe', 'flatShading', 'toneMapped',
    'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'emissiveIntensity', 'clearcoat', 'clearcoatRoughness', 'ior',
    'specularIntensity', 'reflectivity', 'sheen', 'iridescence', 'anisotropy'];
const tenth = (x) => (x === undefined ? '' : Math.round(x * 10));
const hex = (color) => color?.getHexString() ?? '';
const lookOf = (m) => [
    ...LOOK.map((key) => m[key]), tenth(m.roughness), tenth(m.metalness), hex(m.emissive), hex(m.specularColor),
].join('|');

/** Not skinned, morphed or textured, nor see-through (drawn from far to near, each at its place): these stay as they came */
const isPlain = (o) => {
    const { geometry: g, material: m } = o;
    if (!g?.attributes.position || !g.attributes.normal || Array.isArray(m) || m.transparent) return false;
    if (o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || Object.keys(g.morphAttributes).length || m.transmission > 0) return false;
    return !Object.values(m).some((value) => value?.isTexture);
};

/**
 * The visible meshes under `root` in as few meshes as their materials allow,
 * in the frame of `root`. The model is left as it was: its geometries and
 * materials may be shared. What `apart` holds (moving parts) is left out.
 *
 * @param {THREE.Object3D} root
 * @param {Object} [options]
 * @param {THREE.Object3D[]} [options.apart] - subtrees to leave out
 * @param {(mesh: THREE.Mesh, material: THREE.Material) => THREE.Material} [options.finish] - the material to draw a mesh with
 * @param {(mesh: THREE.Mesh) => string} [options.tag] - meshes with a tag are kept together, away from the others and white, to be
 *   coloured later through their material; found in `userData.tag`
 * @returns {{ group: THREE.Group, dispose: () => void }}
 */
export const batchMeshes = (root, { apart = [], finish = (_, material) => material, tag = () => '' } = {}) => {
    root.updateWorldMatrix(true, true);
    const toRoot = root.matrixWorld.clone().invert();
    const batches = new Map();
    const group = new THREE.Group();
    const made = [];
    const visit = (o) => {
        if (!o.visible || apart.includes(o)) return;
        if (o.isMesh) {
            const matrix = new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld);
            if (isPlain(o)) {
                const material = finish(o, o.material);
                const name = tag(o) || '';
                const key = [name, o.renderOrder, lookOf(material)].join('|');
                if (!batches.has(key)) batches.set(key, { name, material, renderOrder: o.renderOrder, parts: [] });
                batches.get(key).parts.push({ geometry: o.geometry, matrix, color: name ? undefined : material.color });
            } else {
                const alone = o.clone(false);
                const finished = [o.material].flat().map((m) => finish(o, m));
                made.push(...finished.filter((m) => ![o.material].flat().includes(m)));
                alone.material = Array.isArray(o.material) ? finished : finished[0];
                matrix.decompose(alone.position, alone.quaternion, alone.scale);
                alone.userData = { ...alone.userData, tag: tag(o) || '' };
                group.add(alone);
            }
        }
        o.children.forEach(visit);
    };
    visit(root);
    for (const { name, material: source, renderOrder, parts } of batches.values()) {
        const material = source.clone();
        material.color.set(0xffffff);
        material.vertexColors = true;
        const mesh = new THREE.Mesh(bake(parts), material);
        mesh.renderOrder = renderOrder;
        mesh.userData.tag = name;
        made.push(mesh.geometry, material);
        group.add(mesh);
    }
    return { group, dispose: () => made.forEach((one) => one.dispose()) };
};
