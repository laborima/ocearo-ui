import Connection from '@signalk/client/dist/lib/connection';
import session from './session';

/**
 * Adds the session's token to the address of the delta stream: a browser
 * cannot set headers on a WebSocket and the Signal K client has no option for
 * it. Read at each connection, so a reconnection follows a sign-in or a
 * token that is no longer accepted.
 */
const ADDRESS = Symbol('address');

const ConnectionClass = Connection.default ?? Connection;

Object.defineProperty(ConnectionClass.prototype, 'wsURI', {
    configurable: true,
    get() {
        const address = this[ADDRESS];
        const token = session.token();
        if (!address || !token) return address;
        return `${address}${address.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
    },
    set(address) {
        this[ADDRESS] = address;
    },
});
