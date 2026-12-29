/**
 * Right of way for the display. The rules are in collision.cjs, the same file
 * as in ocearo-core, so that the screen and the voice agree; only the names of
 * the reasons change here, to those of the translations.
 */
import { encounterOf, rightOfWay as roleOf } from './collision.cjs';

export { isBeaconTest, isDistressBeacon, targetCategory } from './collision.cjs';

/** 'give_way_to_sail' -> 'giveWayTo_sail', 'port_tack' -> 'portTack' */
const translationKey = (reason) => {
    const [, prefix, category] = /^(give_way_to|stand_on_from)_(.+)$/.exec(reason) || [null, reason, null];
    const camel = prefix.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    return category ? `${camel}_${category}` : camel;
};

/** See rightOfWay in collision.cjs; `reason` is an i18n key suffix */
export const rightOfWay = (own, target, twd, visibility) => {
    const role = roleOf(own, target, twd, visibility);
    return { ...role, reason: translationKey(role.reason) };
};

/** rightOfWay for vessels as they report themselves, a stopped one without a course; null when a motion is not known */
export const encounterRole = (own, target, twd, visibility) => {
    const encounter = encounterOf(own, target);
    return encounter && rightOfWay(encounter.own, encounter.target, twd, visibility);
};
