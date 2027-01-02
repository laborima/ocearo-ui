/** What to read on a screen of the display, for the trials */

/** The texts as written in the page, before the capitals of the style sheet */
export const TEXTS = `(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) {
        const { parentElement: p, textContent: text } = walker.currentNode;
        if (text.trim() && !/SCRIPT|STYLE|NOSCRIPT/.test(p.tagName) && p.checkVisibility()) texts.push(text.trim());
    }
    return texts;
})()`;
/** Every vessel drawn: { mmsi: [x, z] }, read from the 3D scene itself */
export const FLEET = `(async () => {
    const gl = window.__OCEARO_RENDERER;
    if (!gl) return null;
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const fleet = {};
    scene?.traverse((o) => { if (o.userData.mmsi && o.visible) fleet[o.userData.mmsi.slice(-9)] = [o.position.x, o.position.z]; });
    return fleet;
})()`;

/** Scene units per metre a vessel of `metres` is drawn at, and our own boat */
export const scales = (mmsi, metres) => `(async () => {
    const gl = window.__OCEARO_RENDERER;
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const found = {};
    scene?.traverse((o) => {
        if (o.name === 'own-boat') found.own = o.matrixWorld.getMaxScaleOnAxis();
        if (!o.userData.mmsi?.endsWith('${mmsi}')) return;
        o.traverse((m) => {
            if (!m.userData.full) return;
            m.geometry.computeBoundingBox();
            const { min, max } = m.geometry.boundingBox;
            found.vessel = (max.z - min.z) * m.parent.scale.z * o.scale.z / ${metres};
        });
    });
    return found;
})()`;

// Never right on a screen: a code name, a missing value, a key without its text
const BROKEN = [/\bunknown\b/i, /\bundefined\b/, /\bNaN\b/, /\[object/, /^[a-z]+[A-Z][a-zA-Z]*$/, /^[a-z]\w*(\.[a-z]\w*)+$/, /\{\{/];
// English left in French or German ("wind" is German too)
const ENGLISH = { fr: /\b(loading|the|wind|speed|heading|depth|with|from|not|your)\b/i, de: /\b(loading|the|speed|heading|depth|with|from|not|your)\b/i };

/** What is written inside the 3D scene itself (sails, tiller, compass…) */
export const WRITTEN_IN_3D = `(async () => {
    const gl = window.__OCEARO_RENDERER;
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const texts = [];
    scene?.traverse((o) => { if (typeof o.text === 'string' && o.text) texts.push(o.text); });
    return texts.join(' | ');
})()`;

/**
 * Triangles of our own boat, and of a Bomea model: hull, keel, rudder, mast and
 * boom, 12 each, her own sail hidden; with the metres of her hull.
 */
export const OWN_BOAT = `(async () => {
    const gl = window.__OCEARO_RENDERER;
    if (!gl) return { own: 0, model: { triangles: 0 } };
    const render = gl.render.bind(gl);
    const scene = await new Promise((resolve) => { gl.render = (s, c) => { resolve(s); render(s, c); }; setTimeout(resolve, 3000); });
    gl.render = render;
    const model = { triangles: 0 };
    let own = 0;
    scene?.traverse((o) => {
        if (o.name !== 'own-boat') return;
        o.traverse((m) => {
            if (!m.isMesh || m.userData.tag === undefined) return;
            model.triangles += m.geometry.index.count / 3;
            if (m.userData.tag !== 'hull') return;
            m.geometry.computeBoundingBox();
            const { min, max } = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
            model.length = Math.round((max.z - min.z) / 0.07) / 10;
            model.beam = Math.round((max.x - min.x) / 0.07) / 10;
        });
        o.traverse((m) => { if (m.isMesh && m.geometry) own += (m.geometry.index?.count ?? m.geometry.attributes.position?.count ?? 0) / 3; });
    });
    return { own, model };
})()`;

/** The texts of a screen that no sailor should read */
export const brokenTexts = async (screen, language) => (await screen.run(TEXTS))
    .filter((text) => BROKEN.some((wrong) => wrong.test(text)) || ENGLISH[language]?.test(text));

/** The vessels in the 3D view, once there are `count` of them */
export const drawn = async (screen, count) => {
    for (let i = 0; i < 60; i += 1) {
        const fleet = await screen.run(FLEET);
        if (Object.keys(fleet ?? {}).length >= count) return fleet;
        await new Promise((resolve) => { setTimeout(resolve, 500); });
    }
    throw new Error(`Not ${count} vessels in the 3D view:\n${await screen.text()}`);
};
