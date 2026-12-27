import configService from '../settings/ConfigService';
import { createSession } from './signalkSession.js';

/** The display's session with its Signal K server */
const session = createSession(configService);

export default session;

/**
 * fetch() to the Signal K server with the session's token. A token the server
 * no longer accepts is dropped and the request sent again without it, as the
 * server may still let everyone read.
 */
export const sessionFetch = async (url, options = {}) => {
    await session.ready();
    const token = session.token();
    if (!token) return fetch(url, options);
    const response = await fetch(url, {
        ...options,
        credentials: 'omit',
        headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });
    if (response.status !== 401) return response;
    session.expire(token);
    return fetch(url, options);
};
