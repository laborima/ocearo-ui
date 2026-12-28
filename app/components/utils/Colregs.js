/**
 * Right of way between two vessels on a collision course (COLREG / RIPAM,
 * rules 12 to 19), from what AIS and our instruments tell us. The same rules
 * as ocearo-core (plugin/src/analyses/colregs.js): colregs-cases.json holds
 * the cases both must agree on.
 *
 * Simplified on purpose: it ignores narrow channels and traffic separation
 * schemes (rules 9-10). A vessel whose status and type say nothing is
 * `unknown`: never counted on to keep clear. It is a display aid, never a
 * decision.
 *
 * Angles in radians from true north, positions in East/North metres with our
 * boat at the origin, speeds in m/s.
 */
import { wrapPi } from './angles.js';
import { motionOf } from './approach.js';

const DEG = Math.PI / 180;

// Rule 18 hierarchy: a vessel keeps out of the way of any vessel ranked above it
export const CATEGORY_RANK = { power: 1, sail: 2, fishing: 3, restricted: 4 };

/** Rule 19 applies under this visibility (metres) */
export const RESTRICTED_VISIBILITY_M = 2 * 1852;

// Ship types (AIS) that are power-driven unless the status says otherwise:
// WIG, towing, military, high-speed craft, special craft, passenger, cargo, tanker
const isPowerType = (type) =>
    (type >= 20 && type <= 29) || [31, 32, 35].includes(type) || (type >= 40 && type <= 89);

/**
 * Category of an AIS target from its navigation status (most reliable) or its
 * ship type. A pleasure craft (37) or a vessel without a type that reports no
 * status may be under sail, under power or fishing: unknown. A vessel at
 * anchor, moored or aground does not get out of the way: we keep clear of her
 * as of one that cannot manoeuvre.
 */
export const targetCategory = (target) => {
    const state = String(target.navState || '').toLowerCase();
    if (/not under command|restricted|constrained|aground|anchored|moored/.test(state)) return 'restricted';
    if (/fishing|trawling/.test(state)) return 'fishing';
    if (/sailing/.test(state)) return 'sail';
    if (/motoring|engine|under way using/.test(state)) return 'power';
    const type = Number(target.shipType);
    if (type === 36) return 'sail';
    if (type === 30) return 'fishing';
    if (type === 33) return 'restricted'; // dredging / underwater operations
    return isPowerType(type) ? 'power' : 'unknown';
};

/**
 * AIS-SART (970), man overboard (972) and EPIRB (974) beacons are filed among
 * the vessels, but they are people in distress: no right of way applies.
 */
export const isDistressBeacon = ({ mmsi, navState }) =>
    /(^|:)97[024]\d{6}$/.test(String(mmsi || '')) || /ais-sart/i.test(String(navState || ''));

/**
 * A beacon being tested sends its own MMSI with an undefined status (15)
 * instead of 14, AIS-SART active (ITU-R M.1371). Without a status, it is real.
 */
export const isBeaconTest = ({ navState }) => /^(default|undefined|not defined)/i.test(String(navState || ''));

/** Relative bearing of `to` seen from a vessel at `from` heading `course` (-PI..PI) */
const relativeBearing = (from, to, course) => wrapPi(Math.atan2(to.x - from.x, to.y - from.y) - course);

/**
 * Who gives way between us and one target.
 *
 * @param {Object} own - { course, speed, category: 'sail'|'power', twa? }
 * @param {Object} target - { x, y, course, speed, category }
 * @param {number|null} twd - true wind direction (from), for sailing vessels
 * @param {number|null} [visibility] - outside visibility, metres (rule 19 below 2 NM)
 * @returns {{ ownRole: 'give-way'|'stand-on'|'both', rule: string,
 *            reason: string, targetTurn: number, neverPort?: boolean, slowDown?: boolean }}
 *   reason: i18n key suffix; targetTurn: suggested alteration side for the
 *   give-way target (+1 starboard, -1 port, 0 none); neverPort: she may turn
 *   to starboard too, do not avoid her by turning to port; slowDown: she is
 *   abaft the beam, a turn to starboard may bring us towards her
 */
export const rightOfWay = (own, target, twd, visibility = null) => {
    const origin = { x: 0, y: 0 };
    const targetFromOwn = relativeBearing(origin, target, own.course);
    const ownFromTarget = relativeBearing(target, origin, target.course);
    const caution = { ownRole: 'give-way', targetTurn: 0, neverPort: true, slowDown: Math.abs(targetFromOwn) >= 90 * DEG };

    // Rule 19: in restricted visibility there is no stand-on vessel
    if (Number.isFinite(visibility) && visibility < RESTRICTED_VISIBILITY_M) {
        return { ...caution, rule: '19', reason: 'restrictedVisibility' };
    }

    // A give-way target passes astern of us by turning towards our side
    const passAstern = Math.sign(ownFromTarget) || 1;

    // Rule 13: overtaking — coming up from more than 22.5° abaft the beam
    const abaft = (b) => Math.abs(b) > 112.5 * DEG;
    if (abaft(targetFromOwn) && target.speed > own.speed) {
        return { ownRole: 'stand-on', rule: '13', reason: 'overtakenByTarget', targetTurn: 0 };
    }
    if (abaft(ownFromTarget) && own.speed > target.speed) {
        return { ownRole: 'give-way', rule: '13', reason: 'overtaking', targetTurn: 0 };
    }

    // Who she is decides who gives way, and nobody knows: assume it is us
    if (target.category === 'unknown') {
        return { ...caution, rule: '2', reason: 'unknownVessel' };
    }

    // Rule 18: different categories
    const ownRank = CATEGORY_RANK[own.category] ?? 1;
    const targetRank = CATEGORY_RANK[target.category] ?? 1;
    if (ownRank !== targetRank) {
        return ownRank < targetRank
            ? { ownRole: 'give-way', rule: '18', reason: `giveWayTo_${target.category}`, targetTurn: 0 }
            : { ownRole: 'stand-on', rule: '18', reason: `standOnFrom_${target.category}`, targetTurn: passAstern };
    }

    // Rule 12: two sailing vessels. The wind decides; rules 14 and 15 are for
    // power-driven vessels, so without it nobody can be told to stand on
    if (own.category === 'sail' && !Number.isFinite(twd)) {
        return { ...caution, rule: '12', reason: 'sailWindUnknown' };
    }
    if (own.category === 'sail') {
        // Wind on the port side (TWA < 0) = port tack
        const ownTack = wrapPi(twd - own.course) >= 0 ? 'starboard' : 'port';
        const targetTack = wrapPi(twd - target.course) >= 0 ? 'starboard' : 'port';
        if (ownTack !== targetTack) {
            return ownTack === 'port'
                ? { ownRole: 'give-way', rule: '12a-i', reason: 'portTack', targetTurn: 0 }
                : { ownRole: 'stand-on', rule: '12a-i', reason: 'targetPortTack', targetTurn: passAstern };
        }
        // Same tack: the windward boat is the one further towards the wind
        const windward = target.x * Math.sin(twd) + target.y * Math.cos(twd); // > 0: target upwind of us
        return windward > 0
            ? { ownRole: 'stand-on', rule: '12a-ii', reason: 'targetWindward', targetTurn: passAstern }
            : { ownRole: 'give-way', rule: '12a-ii', reason: 'ownWindward', targetTurn: 0 };
    }

    // Rule 14: head-on (power) — each sees the other dead ahead, reciprocal courses
    const reciprocal = Math.abs(wrapPi(target.course - own.course - Math.PI)) < 10 * DEG;
    if (reciprocal && Math.abs(targetFromOwn) < 6 * DEG) {
        return { ownRole: 'both', rule: '14', reason: 'headOn', targetTurn: 1 };
    }

    // Rule 15: crossing — the vessel with the other on her starboard side gives way
    return targetFromOwn > 0
        ? { ownRole: 'give-way', rule: '15', reason: 'crossingStarboard', targetTurn: 0 }
        : { ownRole: 'stand-on', rule: '15', reason: 'crossingPort', targetTurn: passAstern };
};

/**
 * rightOfWay for vessels as they report themselves: a stopped one sends no
 * course. No side can be told from a made-up one, so both face each other and
 * nobody counts on the other to keep clear. Null when a motion is not known.
 *
 * @param {Object} own - { course, speed, category }, the course may be missing
 * @param {Object} target - { x, y, course, speed, category }, likewise
 */
export const encounterRole = (own, target, twd, visibility = null) => {
    if (!motionOf(own.speed, own.course) || !motionOf(target.speed, target.course)) return null;
    const bearing = Math.atan2(target.x, target.y);
    const bothCourses = Number.isFinite(own.course) && Number.isFinite(target.course);
    return rightOfWay(
        { ...own, course: Number.isFinite(own.course) ? own.course : bearing },
        {
            ...target,
            course: Number.isFinite(target.course) ? target.course : wrapPi(bearing + Math.PI),
            category: bothCourses || target.category === 'restricted' ? target.category : 'unknown',
        },
        twd,
        visibility,
    );
};
