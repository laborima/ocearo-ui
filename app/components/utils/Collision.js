/**
 * Risk of collision as set on this display, shared by the AIS radar, the 3D
 * view and the avoidance advisor. The geometry is in collision.cjs.
 */

import configService from '../settings/ConfigService';

import { passesWithin } from './collision.cjs';

const NM = 1852;

/** Risk thresholds from settings, with COLREG-minded defaults */
export const getCollisionThresholds = () => ({
    // Closest approach below which a crossing is a risk
    cpaMeters: (Number(configService.get('cpaAlarmNM')) || 0.5) * NM,
    // Only encounters within this horizon matter
    tcpaSeconds: (Number(configService.get('tcpaAlarmMinutes')) || 20) * 60,
});

/**
 * Risk class of a target:
 * - 'danger': risk of collision — it will pass closer than the CPA threshold
 *   within the TCPA horizon, or it is within 100 m and still closing;
 * - 'close': near us (within 30 % of the CPA threshold, at least 200 m) but
 *   not on a collision course (opening, or passing clear);
 * - 'none' otherwise.
 */
export const collisionRisk = (approach, distance, thresholds = getCollisionThresholds()) => {
    const closing = !approach || approach.tcpa > 0;
    if (passesWithin(approach, { cpa: thresholds.cpaMeters, tcpa: thresholds.tcpaSeconds })) return 'danger';
    if (Number.isFinite(distance) && distance < 100 && closing) return 'danger';
    if (Number.isFinite(distance) && distance < Math.max(200, thresholds.cpaMeters * 0.3)) return 'close';
    return 'none';
};
