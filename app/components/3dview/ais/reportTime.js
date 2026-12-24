/**
 * When an AIS report was really made, on this browser's clock.
 *
 * On a page load or a reconnection the server hands over its whole model,
 * reports of long ago included: stamped with the time they were received, they
 * passed for fresh ones. The server's clock may not agree with ours (a Pi
 * without RTC, a tablet without NTP), so the offset is estimated as in
 * context/StaleData.js: from the hello message, and the smallest (local time −
 * timestamp) seen.
 */
const parse = (timestamp) => (timestamp ? new Date(timestamp).getTime() : NaN);

export const createReportClock = () => {
    let skew = Infinity;

    /** Takes a server timestamp into account */
    const see = (timestamp, now) => {
        const ts = parse(timestamp);
        if (Number.isFinite(ts)) skew = Math.min(skew, now - ts);
    };

    return {
        see,
        /** A connection opened: its hello message gives the server's time now */
        sync(timestamp, now) {
            const ts = parse(timestamp);
            skew = Number.isFinite(ts) ? now - ts : Infinity;
        },
        /** Local time of a report; now when it carries no timestamp */
        at(timestamp, now) {
            const ts = parse(timestamp);
            if (!Number.isFinite(ts)) return now;
            see(timestamp, now);
            return Math.min(now, ts + skew);
        },
    };
};

/**
 * Whether a target has been silent for too long. Its position counts, not a
 * name or a ship type received since.
 */
export const isSilent = ({ positionAt, lastUpdate }, now, timeoutMs) => now - (positionAt || lastUpdate) > timeoutMs;
