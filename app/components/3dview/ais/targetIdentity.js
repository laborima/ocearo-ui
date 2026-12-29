/**
 * What an AIS target is: her name, type and size. They come in their own
 * messages, minutes after a position, and some vessels or gateways never send
 * them. Free of React.
 */

/** Her MMSI (or other identifier), without the URN around it */
export const stripUrn = (id) => String(id).replace(/^urn:mrn:(imo:mmsi|signalk:uuid):/, '');

/** Named by her MMSI until her name is received */
export const unnamed = (id) => ({ name: stripUrn(id), shipType: null, length: null, beam: null, callsign: null });

/** What to keep of a target that has gone silent, for when she is heard again */
export const identityOf = ({ name, shipType, length, beam, callsign }) => ({ name, shipType, length, beam, callsign });
