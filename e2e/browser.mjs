/**
 * A real Chrome, driven over its DevTools protocol with what Node has. Without
 * internet: only the simulated boat can be reached.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NAMES = [process.env.CHROME_PATH, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);

/** The command of an installed Chrome or Chromium, or undefined */
export const findBrowser = () => NAMES.find((name) => spawnSync(name, ['--version'], { stdio: 'ignore' }).status === 0);

// Every note the page plays, by its frequency
const LISTEN = `window.__notes = [];
const create = AudioContext.prototype.createOscillator;
AudioContext.prototype.createOscillator = function () {
    const note = create.call(this);
    const start = note.start.bind(note);
    note.start = (at) => { window.__notes.push(note.frequency.value); start(at); };
    return note;
};`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {boolean} kiosk  sound allowed without a touch, as on a boat's own screen */
export const openBrowser = async (command, { kiosk }) => {
    const profile = mkdtempSync(join(tmpdir(), 'ocearo-trial-'));
    const chrome = spawn(command, [
        '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1000,700', '--mute-audio',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
        `--autoplay-policy=${kiosk ? 'no-user-gesture-required' : 'document-user-activation-required'}`, 'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    const address = await new Promise((resolve, reject) => {
        let said = '';
        chrome.on('exit', () => reject(new Error(`The browser did not start: ${said}`)));
        chrome.stderr.on('data', (data) => {
            said += data;
            const found = /ws:\/\/\S+/.exec(said);
            if (found) resolve(found[0]);
        });
    });
    const socket = new WebSocket(address);
    await new Promise((resolve) => { socket.onopen = resolve; });
    const waiting = new Map();
    const crashes = [];
    let last = 0;
    socket.onmessage = ({ data }) => {
        const { id, result, error, method, params, sessionId } = JSON.parse(data);
        if (method === 'Runtime.exceptionThrown') crashes.push({ sessionId, text: params.exceptionDetails.exception?.description ?? params.exceptionDetails.text });
        if (!waiting.has(id)) return;
        const { resolve, reject } = waiting.get(id);
        waiting.delete(id);
        if (error) reject(new Error(error.message)); else resolve(result);
    };
    const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        last += 1;
        waiting.set(last, { resolve, reject });
        socket.send(JSON.stringify({ id: last, method, params, sessionId }));
    });

    /**
     * A page of its own: no setting or answer left by another trial.
     * @param {Object} [config] - settings of the display (see ConfigService)
     * @param {{width, height, mobile}} [size] - of the screen
     * @param {string} [before] - program run in the page before the display's own
     */
    const open = async (url, config, size, before) => {
        const { browserContextId } = await call('Target.createBrowserContext');
        const { targetId } = await call('Target.createTarget', { url: 'about:blank', browserContextId });
        const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
        const page = (method, params) => call(method, params, sessionId);
        await page('Page.enable');
        await page('Runtime.enable');
        if (size) await page('Emulation.setDeviceMetricsOverride', { deviceScaleFactor: 1, mobile: false, ...size });
        // The display knows a telephone by its name and its screen (utils/phone.js)
        if (size?.mobile) await page('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36' });
        await page('Page.addScriptToEvaluateOnNewDocument', { source: LISTEN });
        if (config) {
            await page('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('ocearoConfig', ${JSON.stringify(JSON.stringify(config))}); localStorage.setItem('ocearo-language', ${JSON.stringify(config.language ?? 'en')})` });
        }
        if (before) await page('Page.addScriptToEvaluateOnNewDocument', { source: before });
        await page('Page.navigate', { url });
        const run = async (expression) => {
            const { result, exceptionDetails } = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
            if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
            return result.value;
        };
        const text = () => run('document.body?.innerText ?? ""');
        const until = async (what, check, timeout = 15000) => {
            const end = Date.now() + timeout;
            while (Date.now() < end) {
                if (await check()) return;
                await sleep(100);
            }
            throw new Error(`Not seen in ${timeout / 1000} s: ${what}\nOn screen:\n${await text()}`);
        };
        return {
            run,
            text,
            sees: (expected, timeout) => until(expected, async () => expected.test(await text()), timeout),
            noLongerSees: (expected, timeout) => until(`the end of ${expected}`, async () => !expected.test(await text()), timeout),
            /** Errors of the program nobody caught */
            crashes: () => crashes.filter((crash) => crash.sessionId === sessionId).map(({ text: what }) => what),
            /** The notes played during the next `ms`, without repeats */
            hears: async (ms = 2500) => {
                await run('window.__notes.length = 0');
                await sleep(ms);
                return [...new Set(await run('window.__notes'))].sort((a, b) => a - b);
            },
            /** Waits for exactly these notes, whatever the pace of a busy computer */
            sounds: async (notes, timeout = 12000) => {
                await run('window.__notes.length = 0');
                await until(`the notes ${notes}`, async () => String([...new Set(await run('window.__notes'))].sort((a, b) => a - b)) === String(notes), timeout);
            },
            until,
            /** A click of the mouse */
            tap: async (x, y) => {
                for (const type of ['mousePressed', 'mouseReleased']) await page('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
            },
            /** A tap of the finger, which a browser counts when it is lifted */
            touch: async (x, y) => {
                await page('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                await page('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            },
            tapButton: async function tapButton(label) {
                const at = await run(`(() => {
                    const button = [...document.querySelectorAll('[role=alert] button, .z-40 button')].find((b) => b.innerText.trim().toLowerCase() === ${JSON.stringify(label.toLowerCase())});
                    const r = button?.getBoundingClientRect();
                    return r && [r.x + r.width / 2, r.y + r.height / 2];
                })()`);
                if (!at) throw new Error(`No button "${label}"\nOn screen:\n${await text()}`);
                await this.tap(...at);
            },
            picture: async () => Buffer.from((await page('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
            close: () => call('Target.disposeBrowserContext', { browserContextId }),
        };
    };

    const close = async () => {
        const gone = new Promise((resolve) => { chrome.removeAllListeners('exit'); chrome.on('exit', resolve); });
        await call('Browser.close').catch(() => {});
        await gone;
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    };
    return { open, close };
};
