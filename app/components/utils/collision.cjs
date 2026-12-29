/**
 * Collision geometry and right of way: the ONE calculation behind both the
 * voice (ocearo-core) and the screen (ocearo-ui).
 *
 * This file exists in both projects, byte for byte the same:
 *   ocearo-core  plugin/src/analyses/collision.cjs
 *   ocearo-ui    app/components/utils/collision.cjs
 * Change both together; the tests of each project compare them.
 * No dependency, no I/O: it runs in Node and in the browser alike.
 *
 * Right of way follows COLREG / RIPAM rules 12 to 19, from what AIS and our
 * instruments tell. Simplified on purpose: no narrow channels or traffic
 * separation schemes (rules 9-10). An aid to the watch, never a decision.
 *
 * Units: metres, seconds, m/s, radians from true north. Positions are
 * { x: east, y: north } with our boat at the origin.
 */
'use strict';

const DEG = Math.PI / 180;

/** Below this (0.3 kn) a vessel is stopped: many then send no course at all */
const STOPPED_MS = 0.3 * 1852 / 3600;

/** Rule 19 applies under this visibility (2 nautical miles) */
const RESTRICTED_VISIBILITY_M = 2 * 1852;

/** Rule 18: a vessel keeps out of the way of any vessel ranked above it */
const CATEGORY_RANK = { power: 1, sail: 2, fishing: 3, restricted: 4 };

/** Wraps an angle to -PI..PI (PI itself becomes -PI) */
const wrapPi = (a) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

/** Velocity vector (east, north) of a speed and a course */
const velocity = (sog, cog) => ({ x: sog * Math.sin(cog), y: sog * Math.cos(cog) });

/**
 * Speed and course for the geometry, or null when they are not known: a
 * missing value is not a zero. A stopped vessel without a course stays put.
 */
const motionOf = (sog, cog) => {
    if (!Number.isFinite(sog)) return null;
    if (Number.isFinite(cog)) return { sog, cog };
    return sog < STOPPED_MS ? { sog: 0, cog: 0 } : null;
};

/**
 * The true course to judge a vessel on, or null. Some instruments only give
 * the magnetic course. Without any, a vessel that moves goes about where she
 * points; for a stopped one the heading says nothing.
 * @param {{ sog?: number, cogTrue?: number, cogMagnetic?: number,
 *           variation?: number, heading?: number }} p
 */
const courseOf = ({ sog, cogTrue, cogMagnetic, variation, heading }) => {
    if (Number.isFinite(cogTrue)) return cogTrue;
    if (Number.isFinite(cogMagnetic)) return cogMagnetic + (Number.isFinite(variation) ? variation : 0);
    return sog >= STOPPED_MS && Number.isFinite(heading) ? heading : null;
};

/**
 * Closest point of approach between our boat (at the origin) and a target.
 *
 * @param {{ rx: number, ry: number, ownSog: number, ownCog: number,
 *           targetSog: number, targetCog: number }} p
 *   rx, ry: where the target is, east and north of us
 * @returns {{ cpa: number, tcpa: number, own: {x,y}, target: {x,y} }|null}
 *   tcpa negative: the closest point is behind us, cpa is then the distance
 *   now; own / target: both positions at the closest point. Null when a motion
 *   is unknown (see motionOf): an unknown CPA must stay unknown.
 */
const closestApproach = ({ rx, ry, ownSog, ownCog, targetSog, targetCog }) => {
    const ownMotion = motionOf(ownSog, ownCog);
    const targetMotion = motionOf(targetSog, targetCog);
    if (!Number.isFinite(rx) || !Number.isFinite(ry) || !ownMotion || !targetMotion) return null;

    const own = velocity(ownMotion.sog, ownMotion.cog);
    const tgt = velocity(targetMotion.sog, targetMotion.cog);
    const vx = tgt.x - own.x;
    const vy = tgt.y - own.y;
    const vv = vx * vx + vy * vy;

    // Same course and speed: the range never changes
    const tcpa = vv < 1e-9 ? 0 : -(rx * vx + ry * vy) / vv;
    const t = Math.max(0, tcpa);
    return {
        cpa: Math.hypot(rx + vx * t, ry + vy * t),
        tcpa,
        own: { x: own.x * t, y: own.y * t },
        target: { x: rx + tgt.x * t, y: ry + tgt.y * t },
    };
};

/** Whether an approach comes closer than `cpa` metres within `tcpa` seconds */
const passesWithin = (approach, { cpa, tcpa }) =>
    !!approach && approach.tcpa > 0 && approach.tcpa <= tcpa && approach.cpa < cpa;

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
 * @param {{ navState?: string, shipType?: number|string }} target
 * @returns {'power'|'sail'|'fishing'|'restricted'|'unknown'}
 */
const targetCategory = (target) => {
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
const isDistressBeacon = ({ mmsi, navState }) =>
    /(^|:)97[024]\d{6}$/.test(String(mmsi || '')) || /ais-sart/i.test(String(navState || ''));

/**
 * A beacon being tested sends its own MMSI with an undefined status (15)
 * instead of 14, AIS-SART active (ITU-R M.1371). Without a status, it is real.
 */
const isBeaconTest = ({ navState }) => /^(default|undefined|not defined)/i.test(String(navState || ''));

/** Relative bearing (-PI..PI) of `to` seen from a vessel at `from` steering `course` */
const relativeBearing = (from, to, course) => wrapPi(Math.atan2(to.x - from.x, to.y - from.y) - course);

/**
 * Who gives way between us and one target.
 *
 * @param {{ course: number, speed: number, category: string }} own
 * @param {{ x: number, y: number, course: number, speed: number, category: string }} target
 * @param {number|null} twd  true wind direction (from), for sailing vessels
 * @param {number|null} [visibility]  outside visibility (rule 19 below 2 NM)
 * @returns {{ ownRole: 'give-way'|'stand-on'|'both', rule: string, reason: string,
 *             targetTurn: number, neverPort?: boolean, slowDown?: boolean }}
 *   targetTurn: side the give-way target is expected to turn to (+1 starboard,
 *   -1 port, 0 none); neverPort: she may turn to starboard too, do not avoid
 *   her by turning to port; slowDown: she is abaft the beam, a turn to
 *   starboard may bring us towards her
 */
const rightOfWay = (own, target, twd, visibility = null) => {
    const origin = { x: 0, y: 0 };
    const targetFromOwn = relativeBearing(origin, target, own.course);
    const ownFromTarget = relativeBearing(target, origin, target.course);
    const caution = { ownRole: 'give-way', targetTurn: 0, neverPort: true, slowDown: Math.abs(targetFromOwn) >= 90 * DEG };

    // Rule 19: in restricted visibility there is no stand-on vessel
    if (Number.isFinite(visibility) && visibility < RESTRICTED_VISIBILITY_M) {
        return { ...caution, rule: '19', reason: 'restricted_visibility' };
    }

    // A give-way target passes astern of us by turning towards our side
    const passAstern = Math.sign(ownFromTarget) || 1;

    // Rule 13: overtaking — coming up from more than 22.5° abaft the beam
    const abaft = (b) => Math.abs(b) > 112.5 * DEG;
    if (abaft(targetFromOwn) && target.speed > own.speed) {
        return { ownRole: 'stand-on', rule: '13', reason: 'overtaken_by_target', targetTurn: 0 };
    }
    if (abaft(ownFromTarget) && own.speed > target.speed) {
        return { ownRole: 'give-way', rule: '13', reason: 'overtaking', targetTurn: 0 };
    }

    // Who she is decides who gives way, and nobody knows: assume it is us
    if (target.category === 'unknown') return { ...caution, rule: '2', reason: 'unknown_vessel' };

    // Rule 18: different categories
    const ownRank = CATEGORY_RANK[own.category] ?? 1;
    const targetRank = CATEGORY_RANK[target.category] ?? 1;
    if (ownRank !== targetRank) {
        return ownRank < targetRank
            ? { ownRole: 'give-way', rule: '18', reason: `give_way_to_${target.category}`, targetTurn: 0 }
            : { ownRole: 'stand-on', rule: '18', reason: `stand_on_from_${target.category}`, targetTurn: passAstern };
    }

    // Rule 12: two sailing vessels. The wind decides; rules 14 and 15 are for
    // power-driven vessels, so without it nobody can be told to stand on
    if (own.category === 'sail' && !Number.isFinite(twd)) {
        return { ...caution, rule: '12', reason: 'sail_wind_unknown' };
    }
    if (own.category === 'sail') {
        // Wind on the port side = port tack
        const ownTack = wrapPi(twd - own.course) >= 0 ? 'starboard' : 'port';
        const targetTack = wrapPi(twd - target.course) >= 0 ? 'starboard' : 'port';
        if (ownTack !== targetTack) {
            return ownTack === 'port'
                ? { ownRole: 'give-way', rule: '12a-i', reason: 'port_tack', targetTurn: 0 }
                : { ownRole: 'stand-on', rule: '12a-i', reason: 'target_port_tack', targetTurn: passAstern };
        }
        // Same tack: the windward boat keeps clear. > 0: target upwind of us
        const upwind = target.x * Math.sin(twd) + target.y * Math.cos(twd);
        return upwind > 0
            ? { ownRole: 'stand-on', rule: '12a-ii', reason: 'target_windward', targetTurn: passAstern }
            : { ownRole: 'give-way', rule: '12a-ii', reason: 'own_windward', targetTurn: 0 };
    }

    // Rule 14: head-on — reciprocal courses, each sees the other ahead
    const reciprocal = Math.abs(wrapPi(target.course - own.course - Math.PI)) < 10 * DEG;
    if (reciprocal && Math.abs(targetFromOwn) < 6 * DEG) {
        return { ownRole: 'both', rule: '14', reason: 'head_on', targetTurn: 1 };
    }

    // Rule 15: crossing — the vessel with the other on her starboard side gives way
    return targetFromOwn > 0
        ? { ownRole: 'give-way', rule: '15', reason: 'crossing_starboard', targetTurn: 0 }
        : { ownRole: 'stand-on', rule: '15', reason: 'crossing_port', targetTurn: passAstern };
};

/**
 * The two vessels as the rules can judge them: a stopped one sends no course.
 * No side can be told from a made-up one, so both face each other and nobody
 * counts on the other to keep clear. Null when a motion is not known.
 *
 * @param {{ course?: number, speed: number, category: string }} own
 * @param {{ x: number, y: number, course?: number, speed: number, category: string }} target
 * @returns {{ own: object, target: object }|null}
 */
const encounterOf = (own, target) => {
    if (!motionOf(own.speed, own.course) || !motionOf(target.speed, target.course)) return null;
    const bearing = Math.atan2(target.x, target.y);
    const bothCourses = Number.isFinite(own.course) && Number.isFinite(target.course);
    return {
        own: { ...own, course: Number.isFinite(own.course) ? own.course : bearing },
        target: {
            ...target,
            course: Number.isFinite(target.course) ? target.course : wrapPi(bearing + Math.PI),
            category: bothCourses || target.category === 'restricted' ? target.category : 'unknown',
        },
    };
};

module.exports = {
    CATEGORY_RANK,
    RESTRICTED_VISIBILITY_M,
    closestApproach,
    courseOf,
    encounterOf,
    isBeaconTest,
    isDistressBeacon,
    motionOf,
    passesWithin,
    relativeBearing,
    rightOfWay,
    targetCategory,
    velocity,
    wrapPi,
};
