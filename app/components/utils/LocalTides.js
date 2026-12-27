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
