/**
 * Signed-in session with the Signal K server, without keeping the password.
 *
 * The password is sent once to the server, which answers with a token; only
 * the token is stored, with the address of the server that issued it, and it
 * is never sent to another one. Settings saved by an older version hold the
 * password itself: it is exchanged for a token at the first start, then erased.
 */
const LOGIN_PATH = '/signalk/v1/auth/login';
/** Any path that needs a session: refused with a 401 when the token is not valid */
const CHECK_PATH = '/signalk/v1/api/self';
const TIMEOUT_MS = 10000;

/** Settings of a display that is not signed in */
export const SIGNED_OUT = { username: '', password: '', authToken: '', authServer: '' };

/**
 * @param {Object} config - ConfigService: getAll(), saveConfig(), getSignalKUrl()
 * @param {Function} [fetchFn]
 */
export const createSession = (config, fetchFn = (...args) => fetch(...args)) => {
    let preparing = null;

    const request = async (url, options) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
            // Without cookies: the server reads its cookie before the token
            return await fetchFn(url, { credentials: 'omit', ...options, signal: controller.signal });
        } finally {
            clearTimeout(timer);
        }
    };

    /** Token for the server in use, or null */
    const token = () => {
        const { useAuthentication, authToken, authServer } = config.getAll();
        return useAuthentication && authToken && authServer === config.getSignalKUrl() ? authToken : null;
    };

    /** The server refused this token: back to an anonymous connection */
    const expire = (refused) => {
        // One refused late must not drop the token obtained since
        if (refused && refused === config.getAll().authToken) config.saveConfig({ authToken: '', authServer: '' });
    };

    /**
     * @throws {Error} `refused` is true when the server said no, absent when it
     *         could not be reached
     */
    const signIn = async (username, password) => {
        const server = config.getSignalKUrl();
        const response = await request(`${server}${LOGIN_PATH}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        if (!response.ok) {
            const error = new Error(`Signal K sign-in failed (${response.status})`);
            error.refused = response.status === 400 || response.status === 401 || response.status === 403;
            throw error;
        }
        const body = await response.json();
        if (!body?.token) throw new Error('Signal K sign-in: no token in the answer');
        config.saveConfig({ useAuthentication: true, username, password: '', authToken: body.token, authServer: server });
    };

    const signOut = () => config.saveConfig(SIGNED_OUT);

    const prepare = async () => {
        const { useAuthentication, username, password } = config.getAll();
        if (password) {
            if (!useAuthentication || !username) {
                config.saveConfig({ password: '' });
                return;
            }
            try {
                await signIn(username, password);
            } catch (error) {
                // Server not reached: the only copy is kept for the next start
                if (error.refused) config.saveConfig({ password: '' });
            }
            return;
        }
        const current = token();
        if (!current) return;
        try {
            const response = await request(`${config.getSignalKUrl()}${CHECK_PATH}`, { headers: { Authorization: `Bearer ${current}` } });
            if (response.status === 401) expire(current);
        } catch {
            // Server not reached: nothing known about the token
        }
    };

    /** Resolves, once per page, when the session is ready to be used */
    const ready = () => {
        preparing ??= prepare();
        return preparing;
    };

    return { token, expire, signIn, signOut, ready };
};
