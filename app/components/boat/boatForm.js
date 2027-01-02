/**
 * From the sources of the boat's data to the form, and from the form to what
 * may be given back to Bomea. No display and no dependency: unit tested.
 */
import { readNumber } from '../utils/boat.cjs';

const FEET = 0.3048;
const METRES = ['length', 'beam', 'draft', 'draftUp'];
const known = (x) => Number.isFinite(x) && x > 0;

export const EMPTY = { model: '', type: 'sail', length: '', beam: '', keel: 'fixed', draft: '', draftUp: '', polar: null, bomea: null, origins: {} };

/** What the server knows of the boat, in metres: { length, beam, draft }, only what it has */
export const fromSignalK = (values) => {
    const length = values['design.length'];
    const draft = values['design.draft'];
    const found = {
        length: length?.overall ?? length?.hull ?? length,
        beam: values['design.beam'],
        draft: draft?.maximum ?? draft,
    };
    return Object.fromEntries(Object.entries(found).filter(([, x]) => known(x)));
};

/** A model of Bomea's catalogue, only what it knows */
export const fromBomea = (m) => {
    const d = m.dimensions ?? {};
    const sizes = Object.fromEntries(Object.entries({ length: d.loa_m, beam: d.beam_m, draft: d.draft_m }).filter(([, x]) => known(x)));
    const type = m.type === 'motor' ? 'motor' : m.rig?.multihull ? 'multihull' : 'sail';
    return {
        model: m.name, type, ...sizes, bomea: { code: m.code, slug: m.slug },
        polar: type !== 'motor' && m.polar?.vpp ? { origin: 'bomea', name: m.name, estimated: true, vpp: m.polar.vpp } : null,
    };
};

const written = (metres, unit) => (known(metres) ? String(Math.round((unit === 'ft' ? metres / FEET : metres) * 100) / 100) : '');

/**
 * The form, filled in from the sources in order: the first that knows a value
 * gives it, and its name is kept beside it.
 * @param {Array<[string, object]>} sources  [origin, values in metres]
 * @param {'m'|'ft'} unit
 */
export const fillForm = (sources, unit = 'm') => {
    const form = { ...EMPTY, origins: {} };
    for (const key of ['model', 'type', 'keel', ...METRES]) {
        const source = sources.find(([, values]) => values[key]);
        if (!source) continue;
        form[key] = METRES.includes(key) ? written(source[1][key], unit) : source[1][key];
        form.origins[key] = source[0];
    }
    form.polar = sources.find(([, v]) => v.polar)?.[1].polar ?? null;
    form.bomea = sources.find(([, v]) => v.bomea)?.[1].bomea ?? null;
    return form;
};

/** A saved boat back in the form, with the origins it was saved with */
export const editForm = (boat, unit = 'm') => ({ ...EMPTY, ...boat, ...Object.fromEntries(METRES.map((key) => [key, written(boat[key], unit)])), origins: { ...boat.origins } });

/** A value typed by the crew: theirs from now on */
export const typed = (form, key, value) => ({ ...form, [key]: value, origins: { ...form.origins, [key]: 'manual' } });

/** The form as a profile in metres, for cleanBoat */
export const toProfile = (form, unit = 'm') => ({
    ...form, ...Object.fromEntries(METRES.map((key) => {
        const value = readNumber(form[key]);
        return [key, unit === 'ft' && Number.isFinite(value) ? value * FEET : value];
    })),
});

/**
 * What Bomea does not have yet, from the boat's profile: the values that do not
 * come from it, and the crew's own polar. The model only names the boat; no
 * boat name, owner nor position. Null when there is nothing to give.
 */
export const contribution = (boat) => {
    if (!boat?.model) return null;
    const mine = (key) => (boat[key] !== null && !['bomea', 'template'].includes(boat.origins[key]) ? boat[key] : undefined);
    const given = Object.fromEntries(Object.entries({
        length_m: mine('length'), beam_m: mine('beam'), draft_m: mine('draft'), draft_up_m: mine('draftUp'),
        polar: boat.polar?.origin === 'file' ? boat.polar.vpp : undefined,
    }).filter(([, x]) => x !== undefined));
    if (!Object.keys(given).length) return null;
    return { model: boat.model, code: boat.bomea?.code ?? null, type: boat.type, keel: boat.keel, ...given };
};
