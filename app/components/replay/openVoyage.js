/**
 * Opens a voyage named by its start, from a link (?voyage=<ms>, as Bomea's
 * logbook makes them): replayed from what the server or this display
 * recorded, else from the track Bomea keeps.
 */
import { api, isConnected, linkedBoat } from '../services/BomeaService';
import { startReplay } from './replayEngine';
import { loadSamples, loadVoyages } from './voyageSource';
import { tripReplay, voyageAround } from './voyages';

// Voyages come by pages of a month: five years back at most
const MAX_PAGES = 60;

/** Start of the voyage asked for in the page's address, taken out of it; null when there is none */
export const takeVoyageLink = () => {
    const url = new URL(window.location.href);
    const start = Number(url.searchParams.get('voyage'));
    if (!url.searchParams.has('voyage')) return null;
    url.searchParams.delete('voyage');
    window.history.replaceState(null, '', url);
    return Number.isSafeInteger(start) && start > 0 ? start : null;
};

const recorded = async (start) => {
    let list = await loadVoyages();
    for (let i = 0; i < MAX_PAGES; i++) {
        const voyage = voyageAround(list.voyages, start);
        if (voyage) return { voyage, samples: await loadSamples(voyage) };
        if (!list.earlier || list.voyages.some((v) => v.end < start)) return null;
        list = await list.earlier();
    }
    return null;
};

const keptByBomea = async (start) => {
    if (!isConnected()) return null;
    const { boat } = await linkedBoat();
    const { trips = [] } = boat ? await api(`/boats/${encodeURIComponent(boat.id)}/sync`) : {};
    return tripReplay(trips, start);
};

/** Replays the voyage that started then. False when nobody has it. */
export const openVoyage = async (start) => {
    for (const source of [recorded, keptByBomea]) {
        const found = await source(start).catch(() => null);
        if (found?.samples.length > 1) {
            startReplay(found.voyage, found.samples);
            return true;
        }
    }
    return false;
};
