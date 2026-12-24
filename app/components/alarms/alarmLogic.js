import { isBeaconTest, isDistressBeacon } from '../utils/Colregs.js';

const LOUD_STATES = ['alarm', 'emergency'];

/**
 * Distress beacons (SART, MOB, EPIRB) on the AIS, nearest first, those with
 * no position last. `test`: somebody trying their beacon, not a distress.
 */
export const distressBeacons = (targets) => targets
    .filter(isDistressBeacon)
    .map((target) => ({ target, key: `distress.${target.mmsi}`, test: isBeaconTest(target) }))
    .sort((a, b) => (a.target.distanceMeters ?? Infinity) - (b.target.distanceMeters ?? Infinity));

/** 'sart' | 'mob' | 'epirb', from the first digits of the MMSI */
export const beaconKind = (mmsi) => {
    const digits = /97([024])\d{6}$/.exec(String(mmsi || ''))?.[1];
    return digits === '2' ? 'mob' : digits === '4' ? 'epirb' : 'sart';
};

const answered = (value) => !!(value.status?.acknowledged || value.status?.silenced);

/**
 * What must be heard on this display, most serious first.
 *
 * A person overboard and a distress beacon always sound here. The rest is
 * ocearo-core's job, which speaks on board: this display only takes over when
 * it is not there.
 *
 * @param {Object} input
 * @param {Array} input.mobs - active MOB notifications, each with its `path`
 * @param {Array} input.beacons - see distressBeacons
 * @param {Object} input.notifications - path -> notification value
 * @param {Array} input.giveWay - encounters where we must keep clear
 * @param {boolean} input.coreSpeaks - ocearo-core answers
 * @param {Object} input.muted - key -> anything true, silenced on this display
 * @returns {Array<{key, level: 'distress'|'alarm', kind, message}>}
 */
export const soundingAlarms = ({ mobs, beacons, notifications, giveWay, coreSpeaks, muted }) => {
    const all = [
        ...mobs.filter((mob) => !answered(mob))
            .map((mob) => ({ key: `${mob.path}@${mob.createdAt ?? ''}`, level: 'distress', kind: 'mob', message: mob.message })),
        ...beacons.filter((beacon) => !beacon.test)
            .map(({ key, target }) => ({ key, level: 'distress', kind: 'beacon', message: target.name })),
    ];
    if (!coreSpeaks) {
        for (const [path, value] of Object.entries(notifications)) {
            // The two above, already there
            if (/^notifications\.(mob(\.|$)|ocearo-core\.distress\.)/.test(path)) continue;
            if (!LOUD_STATES.includes(value?.state) || answered(value)) continue;
            // A method list without 'sound': its sender wants it silent
            if (Array.isArray(value.method) && !value.method.includes('sound')) continue;
            // Another state is another alarm: it sounds again
            all.push({ key: `${path}@${value.state}`, level: 'alarm', kind: 'notification', message: value.message || path.replace(/^notifications\./, '') });
        }
        giveWay.forEach(({ target }) => all.push({ key: `collision.${target.mmsi}`, level: 'alarm', kind: 'collision', message: target.name }));
    }
    return all.filter(({ key }) => !muted[key]);
};
