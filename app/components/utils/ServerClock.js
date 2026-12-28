import { createReportClock } from '../3dview/ais/reportTime.js';
import { getClockOffsetMs } from './VesselClock';

/**
 * The server stamps its alarms with its own clock, which can be days away from
 * the GPS time shown here (a Pi without a clock battery).
 */
const clock = createReportClock();

/** Time of the server now, from the hello message of a connection */
export const syncServerClock = (timestamp) => clock.sync(timestamp, Date.now());

/** Vessel time (ms) of something the server stamped, NaN without a timestamp */
export const vesselTimeOf = (timestamp) => (Number.isFinite(Date.parse(timestamp))
    ? clock.at(timestamp, Date.now()) + getClockOffsetMs() : NaN);
