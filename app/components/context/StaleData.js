/**
 * StaleData.js — expiry of own-vessel sensor values.
 *
 * When a sensor or gateway stops sending, Signal K simply stops sending deltas:
 * nothing says the last value is no longer live. On (re)connect the server also
 * replays its whole stored model, including the last value of sources that died
 * long ago. Without an expiry the UI would show those values forever.
 *
 * Only fast, continuously broadcast sensor paths expire. Everything else is sent
 * once or on change only (design.*, notifications.*, anchor, course, tanks,
 * batteries, tides…) and stays valid until it is replaced.
 */

/** Default time without an update before a live value is cleared */
export const DEFAULT_STALE_TIMEOUT_MS = 30000;

/** How often the store looks for expired values */
export const STALE_CHECK_INTERVAL_MS = 5000;

const LIVE_PATH_PATTERNS = [
    /^navigation\.(position|speedOverGround|speedThroughWater|courseOverGround(True|Magnetic)|heading(True|Magnetic)|attitude|rateOfTurn|leewayAngle)$/,
    /^environment\.wind\./,
    /^environment\.depth\./,
    /^steering\.rudderAngle$/,
    /^propulsion\.[^.]+\.revolutions$/,
    /^performance\./,
];

/** Whether a path is a continuously broadcast sensor value that should expire */
export const isLivePath = (path) => LIVE_PATH_PATTERNS.some((re) => re.test(path));

/**
 * Timeout from the `staleDataTimeout` setting, in seconds.
 * 0 (or a negative number) disables the expiry.
 */
export const staleTimeoutMs = (seconds) => {
    if (seconds === undefined || seconds === null || seconds === '') return DEFAULT_STALE_TIMEOUT_MS;
    const value = Number(seconds);
    if (!Number.isFinite(value)) return DEFAULT_STALE_TIMEOUT_MS;
    return value > 0 ? value * 1000 : 0;
};

/**
 * Tracks when each live path was last refreshed.
 *
 * Source timestamps come from the server's clock, which may not agree with the
 * browser's (a Pi without RTC, a tablet without NTP). The server's hello message
 * carries its current time, which gives that skew; without it, the smallest
 * (local time − source timestamp) seen since the connection opened bounds it.
 *
 * Not every source uses the server's clock: a GPS stamps its fixes with
 * satellite time. Its readings then seem to come from the future; they count as
 * received now and say nothing about the age of the other instruments. When the
 * server's clock is ahead they seem old instead: a timestamp that moves on between
 * two receptions well apart shows a live source (the replay comes in one burst).
 */
const LIVE_PROOF_MS = 1000;

export const createStaleTracker = (timeoutMs = DEFAULT_STALE_TIMEOUT_MS) => {
    const lastSeen = new Map(); // path -> { ts: source clock or null, receivedAt: local clock }
    const suspects = new Map(); // path -> first reading refused as too old
    let helloSkew = Infinity;
    let smallestSkew = Infinity;

    /** Local time of a reading, never later than its reception */
    const readAt = ({ ts, receivedAt }) => {
        if (ts === null) return receivedAt;
        return Math.min(receivedAt, ts + (Number.isFinite(helloSkew) ? helloSkew : smallestSkew));
    };
    const reset = () => {
        helloSkew = Infinity;
        smallestSkew = Infinity;
        suspects.clear();
    };

    /** Whether a reading that looks too old comes from a live source on another clock */
    const provesLive = (path, { ts, receivedAt }) => {
        const first = suspects.get(path);
        if (!first) {
            suspects.set(path, { ts, receivedAt });
            return false;
        }
        return receivedAt - first.receivedAt >= LIVE_PROOF_MS && ts - first.ts >= LIVE_PROOF_MS;
    };

    return {
        get timeoutMs() { return timeoutMs; },

        /** A new connection: the skew estimate starts over */
        reset,

        /**
         * Server clock reference (timestamp of the hello message)
         * @param {string|number|undefined} timestamp
         * @param {number} now local Date.now()
         */
        syncClock(timestamp, now) {
            const ts = timestamp ? new Date(timestamp).getTime() : NaN;
            if (Number.isFinite(ts)) helloSkew = now - ts;
        },

        /**
         * Records a reading. Returns false when it is already older than the
         * timeout (a value replayed from the server's model) and must not be shown.
         * @param {string} path
         * @param {string|number|undefined} timestamp update.timestamp from the delta
         * @param {number} now local Date.now()
         */
        seen(path, timestamp, now) {
            if (!timeoutMs || !isLivePath(path)) return true;
            const parsed = timestamp ? new Date(timestamp).getTime() : NaN;
            const reading = { ts: Number.isFinite(parsed) ? parsed : null, receivedAt: now };
            if (reading.ts !== null) smallestSkew = Math.min(smallestSkew, now - reading.ts);
            if (now - readAt(reading) > timeoutMs) {
                if (!provesLive(path, reading)) return false;
                reading.ts = null;
            }
            const last = lastSeen.get(path);
            if (!last || readAt(reading) >= readAt(last)) lastSeen.set(path, reading);
            return true;
        },

        /** Stops tracking a path (its value now comes from somewhere else) */
        forget(path) {
            lastSeen.delete(path);
        },

        /** Treats every tracked value as just refreshed (expiry paused) */
        touchAll(now) {
            for (const path of lastSeen.keys()) lastSeen.set(path, { ts: null, receivedAt: now });
        },

        /** Removes and returns the paths not refreshed within the timeout */
        expire(now) {
            const expired = [];
            if (!timeoutMs) return expired;
            for (const [path, reading] of lastSeen) {
                if (now - readAt(reading) > timeoutMs) {
                    lastSeen.delete(path);
                    expired.push(path);
                }
            }
            return expired;
        },

        /** Removes and returns every tracked path (connection lost) */
        clear() {
            const paths = [...lastSeen.keys()];
            lastSeen.clear();
            return paths;
        },
    };
};
