import Connection from '@signalk/client/dist/lib/connection';
import session from './session';

/**
 * Gives the session's token to the Signal K client, for its requests and for
 * its delta stream. It goes in the address of the stream: a browser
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

const plainFetch = ConnectionClass.prototype.fetch;

ConnectionClass.prototype.fetch = function fetchWithToken(path, options) {
    const token = session.token();
    if (!token) return plainFetch.call(this, path, options);
    return plainFetch.call(this, path, {
        method: 'GET',
        // Without cookies: the server reads its cookie before the token
        credentials: 'omit',
        ...options,
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...options?.headers,
            Authorization: `Bearer ${token}`,
        },
    });
};
