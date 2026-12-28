const FIRST_RETRY_MS = 5000;
const MAX_RETRY_MS = 60000;

/** Wait before the nth new attempt (from 0): sooner first, then once a minute */
export const retryDelay = (attempt) => Math.min(MAX_RETRY_MS, FIRST_RETRY_MS * 2 ** attempt);

/** File named by a 3D loader error, or null: its failure stays in the cache until cleared */
export const failedAsset = (error) => /^Could not load (.+?): /.exec(error?.message || '')?.[1] ?? null;
