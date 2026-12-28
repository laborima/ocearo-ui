import { tideShare } from './Tide.js';

/**
 * The tide tables that can be put next to the app are those of La Rochelle:
 * anywhere else they would give the tide of another port.
 */
const STATION = { latitude: 46.16, longitude: -1.22 };
// The Pertuis and the islands of Ré, Aix and Oléron
const RANGE_KM = 50;

const toRad = (deg) => deg * Math.PI / 180;

/**
 * Whether the La Rochelle tables hold at this position. A lost position (GPS
 * dropout, server disconnected) says nothing new: the last answer stands.
 * @param {{latitude: number, longitude: number}|null} position
 * @param {boolean} [previous]  the last answer; no until a first position is known
 */
export const localTidesApply = (position, previous = false) => {
    if (!Number.isFinite(position?.latitude) || !Number.isFinite(position?.longitude)) return previous;
    const north = toRad(position.latitude - STATION.latitude);
    const east = toRad(position.longitude - STATION.longitude) * Math.cos(toRad(STATION.latitude));
    return Math.hypot(north, east) * 6371 <= RANGE_KM;
};

const pad = (n) => String(n).padStart(2, '0');

/** Local date of a moment, as written in the tables */
export const tableDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Months whose tables cover yesterday, today and tomorrow, as MM_YYYY */
export const tableMonths = (now) => [...new Set([-1, 0, 1].map((shift) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift);
    return `${pad(day.getMonth() + 1)}_${day.getFullYear()}`;
}))];

/**
 * The tide now, between the turn before and the turn after: either may be on
 * another day.
 * @param {Object} tables  day (YYYY-MM-DD) -> [type, HH:MM local, height, coefficient][]
 * @param {Date} now
 * @returns {null|{ heightNow, heightHigh, heightLow, timeHigh, timeLow, coeffNow }}
 *   metres and ISO times; null when the tables do not give both turns
 */
export const tideFromTables = (tables, now) => {
    const turns = [-1, 0, 1].flatMap((shift) => {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift);
        return (tables[tableDay(day)] ?? []).map(([type, time, height, coef]) => {
            const [hours, minutes] = time.split(':').map(Number);
            return {
                high: type === 'tide.high',
                at: new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes),
                height: parseFloat(height),
                coef,
            };
        });
    }).sort((a, b) => a.at - b.at);
    const next = turns.findIndex((turn) => turn.at > now);
    if (next < 1) return null;
    const [from, to] = [turns[next - 1], turns[next]];
    // Two highs or two lows in a row: a turn is missing from the tables
    if (from.high === to.high || !Number.isFinite(from.height) || !Number.isFinite(to.height)) return null;
    const [high, low] = from.high ? [from, to] : [to, from];
    return {
        heightNow: from.height + (to.height - from.height) * tideShare((now - from.at) / (to.at - from.at)),
        heightHigh: high.height,
        heightLow: low.height,
        timeHigh: high.at.toISOString(),
        timeLow: low.at.toISOString(),
        coeffNow: high.coef,
    };
};
