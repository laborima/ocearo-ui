import * as THREE from 'three';

/** The noise repeats every this many lattice cells (~45 – 500 m of sea) */
export const NOISE_PERIOD = 32;
const SIZE = 512;
let texture = null;

/**
 * Tiling fractal value noise (four octaves, 0 – 0.94, the same recipe the sea
 * shader used to run for every pixel) as a half-float texture. Its mipmaps
 * also smooth it with distance, where the computed one sparkled.
 */
export const seaNoise = () => {
    if (texture) return texture;
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const out = new Float32Array(SIZE * SIZE);
    for (let octave = 0, amplitude = 0.5; octave < 4; octave++, amplitude /= 2) {
        const cells = NOISE_PERIOD * 2 ** octave;
        const lattice = Float32Array.from({ length: cells * cells }, rnd);
        for (let y = 0; y < SIZE; y++) {
            const fy = y / SIZE * cells;
            const j = Math.floor(fy);
            const v = (fy - j) ** 2 * (3 - 2 * (fy - j));
            for (let x = 0; x < SIZE; x++) {
                const fx = x / SIZE * cells;
                const i = Math.floor(fx);
                const u = (fx - i) ** 2 * (3 - 2 * (fx - i));
                const at = (a, b) => lattice[(b % cells) * cells + (a % cells)];
                out[y * SIZE + x] += amplitude * (
                    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v)
                    + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v);
            }
        }
    }
    const half = Uint16Array.from(out, THREE.DataUtils.toHalfFloat);
    texture = new THREE.DataTexture(half, SIZE, SIZE, THREE.RedFormat, THREE.HalfFloatType);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
};
