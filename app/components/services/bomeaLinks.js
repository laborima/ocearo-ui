/**
 * Addresses of Bomea as seen from Ocearo. No dependency, so they are unit tested.
 */

/** The languages Bomea exists in; Ocearo's other ones open it in English. */
const LANGS = ['en', 'fr', 'es', 'de', 'it', 'nl', 'pt'];

export const bomeaLang = (language) => {
    const l = String(language || '').toLowerCase().split(/[-_]/)[0];
    return LANGS.includes(l) ? l : 'en';
};

/**
 * An address given by the Bomea server, on the address Ocearo reaches it at:
 * the owner is signed in there only, and an internal host (http://app.bomea.app)
 * is refused by the browser from an https page. Other sites are left alone.
 */
export const onBomea = (url, base) => {
    try {
        const u = new URL(url, base), b = new URL(base);
        return u.host === b.host || u.hostname.endsWith(`.${b.hostname}`) ? `${b.origin}${u.pathname}${u.search}${u.hash}` : u.href;
    } catch { return url; }
};

/** The logbook of a boat, on one of its tabs; without a boat, the member's boats. */
export const logbookUrl = (base, lang, boatId, tab = '') => (boatId
    ? `${base}/${lang}/account/boats/${encodeURIComponent(boatId)}${tab ? `?tab=${encodeURIComponent(tab)}` : ''}`
    : `${base}/${lang}/account`);

/** The form to add a boat, its model filled in when known. */
export const addBoatUrl = (base, lang, model = '') => `${base}/${lang}/account${model ? `?addmodel=${encodeURIComponent(model)}` : ''}#boats`;
