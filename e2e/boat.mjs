/**
 * A boat to try the display on: the built app and just enough of a Signal K
 * server (data stream, notifications, ocearo-core) on one local port. Nothing
 * to install: the WebSocket side only has to send text and see a client leave.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../out/', import.meta.url));
const SELF = 'vessels.urn:mrn:signalk:uuid:c0d79334-4e25-4245-8892-54e8ccc8021d';
const TYPES = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png',
};
export const HERE = { latitude: 46.1, longitude: -1.4 };

/** The boat on board, known to ocearo-core; null in `state.boat`: nobody entered her, undefined: an older plugin */
const BOAT = {
    model: 'Trial 31', type: 'sail', length: 9.5, beam: 3.25, keel: 'fixed', draft: 1.9,
    polar: { origin: 'file', name: 'trial.pol', estimated: false, vpp: { speeds: [6, 12, 20], angles: [40, 60, 90, 120, 150, 180], 40: [4, 5.6, 6], 60: [5.2, 6.7, 6.8], 90: [5.7, 7.2, 7.7], 120: [5.3, 7.4, 8.6], 150: [4.1, 6.6, 7.9], 180: [3.3, 5.6, 7.3] } },
};

/** One unmasked text frame (RFC 6455) */
const frame = (text) => {
    const body = Buffer.from(text);
    const head = body.length < 126 ? Buffer.from([0x81, body.length]) : Buffer.from([0x81, 126, body.length >> 8, body.length & 255]);
    return Buffer.concat([head, body]);
};

export const startBoat = async () => {
    const sockets = new Set();
    const state = { files: {}, values: {}, vessels: {}, speaks: { alarms: false, collisions: false }, posts: [], mode: 'sailing', boat: BOAT };

    const delta = (context, values, at = Date.now()) => JSON.stringify({
        context, updates: [{ $source: 'trial', timestamp: new Date(at).toISOString(), values: Object.entries(values).map(([path, value]) => ({ path, value })) }],
    });
    // As a server does: our own boat to everyone, the others to the AIS connection
    const send = (text, others = false) => sockets.forEach((socket) => { if (!others || socket.wantsOthers) socket.write(frame(text)); });

    const answer = async (req, res) => {
        const { pathname } = new URL(req.url, 'http://boat');
        // The network goes in the middle of a download
        if (state.drops?.(pathname)) return req.socket.destroy();
        const json = (body, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
        if (state.bomea && pathname.startsWith('/api/ocearo/')) return state.bomea(pathname, req, json);
        if (pathname === '/plugins/ocearo-core/boat') {
            if (state.boat === undefined) return json({ message: 'Not found' }, 404);
            if (req.method === 'PUT') state.boat = JSON.parse(Buffer.concat(await req.toArray()).toString());
            return json({ boat: state.boat });
        }
        if (req.method !== 'GET') {
            state.posts.push(pathname);
            state.onPost?.(pathname);
            return json({ state: 'COMPLETED', statusCode: 200 });
        }
        if (pathname === '/signalk') {
            const base = `http://${req.headers.host}/signalk/v1`;
            return json({ endpoints: { v1: { version: '2.37.0', 'signalk-http': `${base}/api/`, 'signalk-ws': `${base.replace('http', 'ws')}/stream` } }, server: { id: 'trial', version: '2.37.0' } });
        }
        if (pathname === '/plugins/ocearo-core/health') return json({ status: 'ok', components: { voice: true }, speaks: state.speaks });
        if (pathname === '/plugins/ocearo-core/status') return json({ mode: state.mode, started: true });
        if (pathname.replace(/\/$/, '') === '/signalk/v1/api/vessels') return json(state.vessels);
        // A pilot of the v2 API, with the modes of the Signal K emulator
        if (state.pilot && pathname === '/signalk/v2/api/vessels/self/autopilots') return json({ pilot: { provider: 'trial', isDefault: true } });
        if (state.pilot && pathname.startsWith('/signalk/v2/api/vessels/self/autopilots/')) return json(state.pilot);
        if (pathname === '/signalk/v2/features') return json({ apis: ['notifications', 'course'], plugins: [] });
        if (state.files[pathname]) {
            res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
            return res.end(state.files[pathname]);
        }
        const file = normalize(pathname.replace(/^\/ocearo-ui/, '')).replace(/\/$/, '/index.html');
        try {
            const body = await readFile(join(OUT, file));
            res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
            res.end(body);
        } catch {
            json({ message: 'Not found' }, 404);
        }
    };

    let server;
    let ticking;
    const listen = (port) => new Promise((resolve) => {
        server = createServer(answer);
        server.on('upgrade', (req, socket) => {
            const key = createHash('sha1').update(`${req.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
            socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${key}\r\n\r\n`);
            const leave = () => { sockets.delete(socket); socket.destroy(); };
            // Its own subscriptions, instead of the usual one to our boat only: the AIS
            socket.wantsOthers = /subscribe=none/.test(req.url);
            // The subscriptions themselves are not read. 8: the client closes
            socket.on('data', (data) => { if ((data[0] & 15) === 8) leave(); });
            socket.on('error', leave).on('close', leave);
            socket.write(frame(JSON.stringify({ name: 'trial', version: '2.37.0', self: SELF, roles: ['master'], timestamp: new Date().toISOString() })));
            if (Object.keys(state.values).length) socket.write(frame(delta(SELF, state.values)));
            sockets.add(socket);
        });
        server.listen(port, '127.0.0.1', () => resolve(server.address().port));
        // Instruments go on talking: the display clears what falls silent
        ticking = setInterval(() => {
            const live = Object.fromEntries(Object.entries(state.values).filter(([path]) => !path.startsWith('notifications.')));
            if (Object.keys(live).length) send(delta(SELF, live));
        }, 1000);
    });
    const cut = () => new Promise((resolve) => {
        clearInterval(ticking);
        sockets.forEach((socket) => socket.destroy());
        server.close(resolve);
        server.closeAllConnections();
    });

    const port = await listen(0);
    return {
        url: `http://127.0.0.1:${port}/ocearo-ui/`,
        state,
        /** Values of our own boat: { path: value } */
        set(values) {
            Object.assign(state.values, values);
            send(delta(SELF, values));
        },
        /**
         * A vessel on the AIS. Many send only their position, for minutes or
         * for good: without a `name`, none is sent.
         * @param {Object} [design] - { type, length, beam }
         * @param {number} [at] - when she reported, now by default
         */
        vessel(mmsi, { name, design, ...navigation }, at) {
            const values = Object.fromEntries(Object.entries(navigation).map(([key, value]) => [`navigation.${key}`, value]));
            if (name) values.name = name;
            if (design) Object.assign(values, { 'design.aisShipType': { id: design.type }, 'design.length': { overall: design.length }, 'design.beam': design.beam });
            send(delta(`vessels.urn:mrn:imo:mmsi:${mmsi}`, values, at), true);
        },
        /** The server goes down, and comes back at the same address */
        cut,
        back: () => listen(port),
        stop: cut,
    };
};
