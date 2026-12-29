const FIRST_WAIT_MS = 1000;
const MAX_WAIT_MS = 15000;

/** Wait before the nth new attempt (from 0) */
export const downloadDelay = (attempt) => Math.min(MAX_WAIT_MS, FIRST_WAIT_MS * 2 ** attempt);

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** The server answers and no longer has the file: Ocearo was updated meanwhile, only a reload helps */
const isGone = async (error) => {
    const file = /^Failed to load chunk (\S+)/.exec(error?.message || '')?.[1];
    return Boolean(file) && fetch(file, { method: 'HEAD' }).then(({ status }) => status === 404, () => false);
};

/**
 * Downloads again until it succeeds. React and the 3D loaders keep a failure
 * for good: one cut of the network, and a view stayed empty until a reload.
 * An error of the program itself is not a download, and is thrown at once.
 *
 * @param {() => Promise} download
 * @param {Object} [options]
 * @param {(error) => boolean} [options.lost] - whether the error is a download that failed
 * @param {(ms: number) => Promise} [options.wait]
 */
export const patiently = async (download, { lost = (error) => error?.name === 'ChunkLoadError', wait = sleep } = {}) => {
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await download();
        } catch (error) {
            if (!lost(error) || await isGone(error)) throw error;
            await wait(downloadDelay(attempt));
        }
    }
};
