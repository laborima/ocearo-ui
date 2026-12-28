/**
 * The boat's voyages, whichever recorded them: the server when it keeps
 * tracks (Track API: every display sees the same voyages, those sailed with
 * the display off too), and this display (voyageStore) otherwise.
 */
import signalKService from '../services/SignalKService';
import configService from '../settings/ConfigService';
import { getSamples, listVoyages } from './voyageStore';
import { REPLAY_PATHS, buildSamples, findVoyages, historySamples, mergeVoyages } from './voyages';

const DAY = 24 * 3600 * 1000;
const PAGE_MS = 30 * DAY;
const LIST_STEP_S = 60;
const SAMPLE_STEP_S = 5;
const MAX_SAMPLES = 5000;
const FRESH_MS = 60000;
// Winters ashore: this many empty pages before the recording is taken to end
const EMPTY_PAGES = 12;

let latest = null; // { baseUrl, at, page }

/**
 * A page of the server's voyages.
 * @returns {Promise<{voyages, since, next}|null>} `since`: its first point,
 *          `next`: where the page before it ends, null at the beginning
 */
const serverPage = async (before) => {
    let to = before;
    for (let i = 0; i < EMPTY_PAGES; i++) {
        const from = to - PAGE_MS;
        const points = await signalKService.getOwnTrack({ from, to, stepS: LIST_STEP_S });
        if (!points) return null;
        if (points.length) {
            const voyages = findVoyages(points);
            const oldest = voyages.at(-1);
            // Cut by the start of the page: left whole to the page before
            if (voyages.length > 1 && oldest.start - from < PAGE_MS / 100 && oldest.start === points[0].t) {
                voyages.pop();
                return { voyages, since: oldest.end + 1, next: oldest.end + 1 };
            }
            return { voyages, since: points[0].t, next: from };
        }
        to = from;
    }
    return { voyages: [], since: before, next: null };
};

/**
 * Voyages, newest first: the last weeks of the server's, and all of this
 * display's. `earlier()` adds the page before, and is null when there is none.
 *
 * @returns {Promise<{voyages: Array, fromServer: boolean, earlier: Function|null}>}
 */
export const loadVoyages = async () => {
    const local = await listVoyages().catch(() => []);
    // The demo has no voyages of ours
    if (configService.get('debugMode')) return { voyages: local, fromServer: false, earlier: null };

    const baseUrl = signalKService.getBaseUrl();
    if (latest?.baseUrl !== baseUrl || Date.now() - latest.at > FRESH_MS) {
        const page = await serverPage(Date.now());
        latest = page && { baseUrl, at: Date.now(), page };
    }
    if (!latest) return { voyages: local, fromServer: false, earlier: null };

    const listFrom = ({ voyages, since, next }) => ({
        voyages: mergeVoyages(voyages, local, since),
        fromServer: true,
        earlier: next === null ? null : async () => {
            const page = await serverPage(next);
            // No answer: what is there stays, and can be asked again
            if (!page) return listFrom({ voyages, since, next });
            return listFrom({ voyages: [...voyages, ...page.voyages], since: page.voyages.length ? page.since : since, next: page.next });
        },
    });
    return listFrom(latest.page);
};

/** Samples to replay or draw a voyage of loadVoyages */
export const loadSamples = async ({ start, end, source }) => {
    const local = await getSamples(start, end).catch(() => []);
    const seconds = (end - start) / 1000;
    // This display followed all of it: its samples have every instrument
    if (source !== 'server' || local.length >= 0.9 * seconds / SAMPLE_STEP_S) return local;

    const stepS = Math.max(SAMPLE_STEP_S, Math.ceil(seconds / MAX_SAMPLES));
    const [points, rows] = await Promise.all([
        signalKService.getOwnTrack({ from: start, to: end, stepS }),
        // The value at the time: an average makes no sense across north
        signalKService.getHistoryValues({ paths: REPLAY_PATHS.map(([path]) => `${path}:first`), from: start, to: end, resolution: `${stepS}s` }),
    ]);
    return points?.length ? buildSamples(points, [historySamples(rows), local]) : local;
};

/** The shape of a voyage, for a chart: at most `maxPoints` positions */
export const loadShape = async (voyage, maxPoints) => {
    const samples = voyage.source === 'server'
        ? await signalKService.getOwnTrack({ from: voyage.start, to: voyage.end, maxPoints }) ?? []
        : await getSamples(voyage.start, voyage.end);
    const step = Math.max(1, Math.ceil(samples.length / maxPoints));
    return samples.filter((s, i) => (i % step === 0 || i === samples.length - 1) && Number.isFinite(s.lat) && Number.isFinite(s.lon));
};
