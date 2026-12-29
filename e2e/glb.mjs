/**
 * A small sailing boat as Bomea makes them: metres, bow towards +X, parts
 * named "part:<slug>#<role>". Made here, so that the trials need neither
 * internet nor a boat of the catalogue. All have normals but the keel: the
 * display draws the parts with normals together and leaves the others alone.
 */
const PARTS = { // centre and size of each box
    hull: [[0, 0.2, 0], [10, 1.6, 3.2]], keel: [[0, -1.4, 0], [1.6, 1.6, 0.3]], rudder: [[-4.5, -0.9, 0], [0.5, 1.6, 0.1]],
    mast: [[0.8, 7.5, 0], [0.15, 13, 0.15]], boom: [[-1.3, 2.2, 0], [4, 0.15, 0.15]], main: [[-1.2, 7, 0], [3.6, 9, 0.02]],
};

export const bomeaModel = () => {
    const corners = [];
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push(x, y, z);
    const faces = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
    const points = Buffer.from(new Float32Array(corners).buffer);
    const normals = Buffer.from(new Float32Array(corners.map((c) => c * 2 / Math.sqrt(3))).buffer);
    const index = Buffer.from(new Uint16Array(faces).buffer);
    const body = Buffer.concat([points, normals, index]);
    const nodes = Object.entries(PARTS).map(([role, [translation, scale]]) => ({ name: `part:trial#${role}`, mesh: role === 'keel' ? 0 : 1, translation, scale }));
    const json = Buffer.from(JSON.stringify({
        asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes,
        meshes: [{ POSITION: 0 }, { POSITION: 0, NORMAL: 2 }].map((attributes) => ({ primitives: [{ attributes, indices: 1, material: 0 }] })),
        materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1] } }],
        buffers: [{ byteLength: body.length }],
        bufferViews: [{ buffer: 0, byteLength: points.length }, { buffer: 0, byteOffset: points.length * 2, byteLength: index.length }, { buffer: 0, byteOffset: points.length, byteLength: normals.length }],
        accessors: [
            { bufferView: 0, componentType: 5126, count: 8, type: 'VEC3', min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
            { bufferView: 1, componentType: 5123, count: faces.length, type: 'SCALAR' },
            { bufferView: 2, componentType: 5126, count: 8, type: 'VEC3' },
        ],
    }));
    const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, ' ')]);
    const words = (...values) => Buffer.from(new Uint32Array(values).buffer);
    return Buffer.concat([
        words(0x46546c67, 2, 28 + padded.length + body.length),
        words(padded.length, 0x4e4f534a), padded, words(body.length, 0x004e4942), body,
    ]);
};
