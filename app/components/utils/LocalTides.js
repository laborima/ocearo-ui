/**
 * The tide tables that can be put next to the app are those of La Rochelle:
 * anywhere else they would give the tide of another port.
 */
const STATION = { latitude: 46.16, longitude: -1.22 };
// The Pertuis and the islands of Ré, Aix and Oléron
const RANGE_KM = 50;

const toRad = (deg) => deg * Math.PI / 180;

/** Whether the La Rochelle tables hold at this position (unknown: no) */
export const localTidesApply = (position) => {
    if (!Number.isFinite(position?.latitude) || !Number.isFinite(position?.longitude)) return false;
    const north = toRad(position.latitude - STATION.latitude);
    const east = toRad(position.longitude - STATION.longitude) * Math.cos(toRad(STATION.latitude));
    return Math.hypot(north, east) * 6371 <= RANGE_KM;
};
