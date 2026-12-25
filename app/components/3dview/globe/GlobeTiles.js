import * as THREE from 'three';
import { aboveHorizon, tileBounds, tileGeometry } from './globeMath';

const TILE_PX = 256;
// A tile that failed (no internet) is asked again after this long
const RETRY_MS = 30000;
// A download stuck on a poor connection gives its place to the next one
const TIMEOUT_MS = 20000;

const withTimeout = (promise) => {
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Tile timeout')), TIMEOUT_MS); });
    return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

const vertexShader = `
    uniform vec3 uCenter;
    varying vec2 vUv;
    varying vec3 vNormalE;
    varying vec3 vView;
    void main() {
        vUv = uv;
        vNormalE = normalize(uCenter + position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        // The normal in view space: the tile's matrix only scales uniformly
        vView = vec3(dot(normalize(mat3(modelViewMatrix) * vNormalE), normalize(-mv.xyz)), 0.0, 0.0);
        gl_Position = projectionMatrix * mv;
    }
`;

const fragmentShader = `
    uniform sampler2D uMap;
    uniform float uOpacity;
    uniform float uSpace;
    uniform float uRed;
    uniform float uGain;
    uniform vec3 uSun;
    uniform vec3 uHaze;
    varying vec2 vUv;
    varying vec3 vNormalE;
    varying vec3 vView;
    void main() {
        vec3 c = texture2D(uMap, vUv).rgb * uGain;
        // Day and night, only once the Earth reads as a globe: close to the
        // boat a chart in the shade would only be harder to read
        float day = smoothstep(-0.12, 0.22, dot(normalize(vNormalE), uSun));
        c *= mix(1.0, mix(0.2, 1.12, day), uSpace);
        // Air, thicker towards the limb
        float rim = pow(1.0 - clamp(vView.x, 0.0, 1.0), 3.0);
        c = mix(c, uHaze * mix(0.35, 1.0, day), rim * 0.7 * uSpace);
        // Night vision theme: red only
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, vec3(1.0, 0.2, 0.13) * l * 0.9, uRed);
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
    }
`;

/**
 * One layer of map tiles on the sphere: a quadtree refined where the camera is
 * close, a parent staying on screen until all its visible children are loaded.
 * Positions are Earth-centred doubles on the CPU; each tile reaches the GPU
 * relative to its own centre, so nothing shakes at the scale of the boat.
 */
export default class GlobeTiles {
    /**
     * @param {object} o
     * @param {(z, x, y, onChange) => Promise<CanvasImageSource|null>} o.load  onChange: the image was drawn again
     * @param {number} o.minZoom / o.maxZoom
     * @param {number} o.detail     screen pixels per tile pixel before refining
     * @param {number} o.keep       textures kept on the GPU
     * @param {number} o.parallel   simultaneous downloads
     * @param {object} o.uniforms   shared by every tile of the layer
     */
    constructor({ load, minZoom, maxZoom, detail = 1.4, keep = 220, parallel = 6, renderOrder = 0, uniforms, onLoad }) {
        Object.assign(this, { load, minZoom, maxZoom, detail, keep, parallel, renderOrder, uniforms, onLoad });
        this.root = new THREE.Group();
        this.root.matrixAutoUpdate = false;
        this.tiles = new Map();
        this.shown = [];
        this.wanted = [];
        this.active = 0;
        this.frame = 0;
        this.disposed = false;
        // Finest zoom to download for now, below maxZoom while the rest would not be seen
        this.fetchZoom = maxZoom;
        this.sphere = new THREE.Sphere();
        this.frustum = new THREE.Frustum();
        this.matrix = new THREE.Matrix4();
    }

    tile(z, x, y) {
        const key = `${z}/${x}/${y}`;
        let t = this.tiles.get(key);
        if (!t) {
            const { center, radius, size } = tileBounds(z, x, y);
            t = { key, z, x, y, center, centerV: new THREE.Vector3(...center), radius, size, state: 'idle', mesh: null, used: 0, retryAt: 0, px: 0 };
            this.tiles.set(key, t);
        }
        return t;
    }

    visible(t) {
        this.sphere.center.copy(t.centerV);
        this.sphere.radius = t.radius * 1.1;
        return this.frustum.intersectsSphere(this.sphere) && aboveHorizon(this.camera, t.center, t.radius);
    }

    want(t) {
        t.used = this.frame;
        if (t.state === 'idle' || (t.state === 'failed' && performance.now() > t.retryAt)) this.wanted.push(t);
    }

    visit(t, draw) {
        const d = Math.hypot(this.camera[0] - t.center[0], this.camera[1] - t.center[1], this.camera[2] - t.center[2]);
        t.px = t.size * this.pxFactor / Math.max(d - t.radius * 0.7, t.size * 0.05);
        this.want(t);
        if (t.z < Math.min(this.maxZoom, this.fetchZoom) && t.px > TILE_PX * this.detail) {
            const children = [];
            for (let k = 0; k < 4; k++) {
                const c = this.tile(t.z + 1, t.x * 2 + (k & 1), t.y * 2 + (k >> 1));
                if (this.visible(c)) children.push(c);
            }
            if (children.length && draw && children.every((c) => c.state === 'ready')) {
                children.forEach((c) => this.visit(c, true));
                return;
            }
            // Not there yet: ask for the whole branch at once rather than one
            // level after the other, but draw only down to here
            children.forEach((c) => this.visit(c, false));
        }
        if (draw && t.state === 'ready') this.next.push(t);
    }

    /** Chooses the tiles to draw and to download for this camera */
    update(cameraEcef, projectionFromEcef, pxFactor) {
        this.frame++;
        this.camera = cameraEcef;
        this.pxFactor = pxFactor;
        this.frustum.setFromProjectionMatrix(projectionFromEcef);
        this.wanted.length = 0;
        this.next = [];
        const n = 2 ** this.minZoom;
        for (let x = 0; x < n; x++) {
            for (let y = 0; y < n; y++) {
                const t = this.tile(this.minZoom, x, y);
                if (this.visible(t)) this.visit(t, true);
            }
        }
        this.shown.forEach((t) => { if (t.mesh) t.mesh.visible = false; });
        this.next.forEach((t) => { t.mesh.visible = true; });
        this.shown = this.next;
        if (!this.paused) this.pump();
        if (this.frame % 30 === 0) this.evict();
    }

    /** Places the tiles: scene matrix of the Earth-centred frame, in doubles */
    place(worldFromEcef) {
        for (const t of this.shown) {
            t.mesh.matrixWorld.multiplyMatrices(worldFromEcef, this.matrix.makeTranslation(t.centerV));
        }
    }

    /** The whole Earth, coarse, ahead of the first zoom out */
    preload() {
        const n = 2 ** this.minZoom;
        for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
            const t = this.tile(this.minZoom, x, y);
            if (t.state === 'idle') this.fetch(t);
        }
    }

    pump() {
        // Coarse tiles before their children, then what fills the screen
        this.wanted.sort((a, b) => a.z - b.z || b.px - a.px);
        for (const t of this.wanted) {
            if (this.active >= this.parallel) break;
            this.fetch(t);
        }
    }

    async fetch(t) {
        t.state = 'loading';
        this.active++;
        let image = null;
        try {
            image = await withTimeout(this.load(t.z, t.x, t.y, () => {
                if (!t.mesh) return;
                t.mesh.material.uniforms.uMap.value.needsUpdate = true;
                this.onLoad?.();
            }));
        } catch {
            // offline or missing: the parent stays on screen
        }
        this.active--;
        if (this.disposed) return;
        if (!image) {
            t.state = 'failed';
            t.retryAt = performance.now() + RETRY_MS;
            return;
        }
        t.mesh = this.build(t, image);
        t.state = 'ready';
        this.onLoad?.();
    }

    build(t, image) {
        const { positions, uvs, index } = tileGeometry(t.z, t.x, t.y, t.center);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(new THREE.BufferAttribute(index, 1));
        const map = new THREE.Texture(image);
        map.flipY = false;
        map.colorSpace = THREE.SRGBColorSpace;
        map.minFilter = THREE.LinearMipmapLinearFilter;
        map.anisotropy = 4;
        map.needsUpdate = true;
        // Same program for every tile; only the image and the centre differ
        const material = new THREE.ShaderMaterial({
            uniforms: { ...this.uniforms, uMap: { value: map }, uCenter: { value: t.centerV } },
            vertexShader,
            fragmentShader,
            transparent: true,
            // Metres from the Earth's centre: phone GPUs do apply the canvas's
            // low precision (16 bits), and the whole globe vanished
            precision: 'highp',
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.matrixAutoUpdate = false;
        mesh.matrixWorldAutoUpdate = false;
        mesh.frustumCulled = false;
        mesh.visible = false;
        mesh.renderOrder = this.renderOrder;
        this.root.add(mesh);
        return mesh;
    }

    release(t) {
        if (!t.mesh) return;
        this.root.remove(t.mesh);
        t.mesh.geometry.dispose();
        t.mesh.material.uniforms.uMap.value.image?.close?.();
        t.mesh.material.uniforms.uMap.value.dispose();
        t.mesh.material.dispose();
        t.mesh = null;
    }

    evict() {
        const ready = [...this.tiles.values()].filter((t) => t.state === 'ready');
        ready.sort((a, b) => a.used - b.used);
        for (const t of ready.slice(0, Math.max(0, ready.length - this.keep))) {
            if (t.used === this.frame) break;
            this.release(t);
            this.tiles.delete(t.key);
        }
        // Forget the tiles only looked at
        if (this.tiles.size > 4000) {
            for (const [key, t] of this.tiles) if (t.state === 'idle' && t.used < this.frame - 60) this.tiles.delete(key);
        }
    }

    dispose() {
        this.disposed = true;
        this.tiles.forEach((t) => this.release(t));
        this.tiles.clear();
    }
}
