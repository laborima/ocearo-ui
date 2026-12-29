/**
 * The boat on board (utils/boat.cjs): entered once by the crew, kept by
 * ocearo-core for the voice and every screen, with a copy here so that the
 * display works while the plugin does not answer. Without ocearo-core, each
 * display keeps its own.
 */
import { useSyncExternalStore } from 'react';
import configService from '../settings/ConfigService';
import { makeOcearoCoreApiCall } from '../utils/OcearoCoreUtils';
import { cleanBoat, createPolar } from '../utils/boat.cjs';

const TIMEOUT_MS = 8000;
// A boat entered on another screen shows here within this time
const REFRESH_MS = 5 * 60 * 1000;
const LATER_MS = 7 * 24 * 3600 * 1000;

const NOTHING = { boat: null, polar: null, ready: false, shared: false, open: false };
let state = null;
let changes = 0;          // saved here: an answer asked for before is out of date
const listeners = new Set();

const update = (patch) => { state = { ...current(), ...patch }; listeners.forEach((l) => l()); };
const withBoat = (boat) => ({ boat, polar: createPolar(boat?.polar?.vpp) });
const current = () => {
    if (!state) state = { ...NOTHING, ...withBoat(cleanBoat(configService.get('boat')).boat) };
    return state;
};
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };

/** @returns {{boat, polar, ready: boolean, shared: boolean, open: boolean}} shared: ocearo-core has it too */
export const useBoat = () => useSyncExternalStore(subscribe, current, () => NOTHING);

/** The page "My boat", over whatever is on screen */
export const openBoatPage = () => update({ open: true });
export const closeBoatPage = () => update({ open: false });

const send = async (boat) => {
    const change = changes;
    await makeOcearoCoreApiCall('/boat', { method: 'PUT', timeout: TIMEOUT_MS, body: JSON.stringify(boat) });
    if (change === changes) configService.set('boatUnsent', false);
    update({ shared: true });
};

const refresh = async () => {
    const change = changes;
    try {
        const { boat } = current();
        if (boat && configService.get('boatUnsent')) await send(boat);
        else {
            const answer = await makeOcearoCoreApiCall('/boat', { timeout: TIMEOUT_MS });
            const theirs = cleanBoat(answer.boat).boat;
            if (change !== changes) return;
            if (theirs) {
                if (JSON.stringify(theirs) !== JSON.stringify(boat)) {
                    configService.set('boat', theirs);
                    update(withBoat(theirs));
                }
                update({ shared: true });
            } else if (boat) await send(boat);
        }
    } catch {
        // No ocearo-core, an older one, or no right to write: this display's copy
        update({ shared: false });
    }
    update({ ready: true });
};

/** Reads the boat from ocearo-core, then now and again. Returns what stops it. */
export const startBoat = () => {
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
};

/**
 * Checks and keeps the boat, here then on the server.
 * @returns {Promise<{errors: string[], shared: boolean}>}
 */
export const saveBoat = async (raw) => {
    const { boat, errors } = cleanBoat(raw);
    if (!boat) return { errors, shared: false };
    changes += 1;
    configService.set('boat', boat);
    configService.set('boatUnsent', true);
    update(withBoat(boat));
    const shared = await send(boat).then(() => true, () => { update({ shared: false }); return false; });
    return { errors, shared };
};

/** "Later": the reminder comes back after a week */
export const remindLater = () => { configService.set('boatLater', Date.now() + LATER_MS); update({}); };
export const isPostponed = () => (configService.get('boatLater') || 0) > Date.now();
