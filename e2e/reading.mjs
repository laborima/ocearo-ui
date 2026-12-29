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
