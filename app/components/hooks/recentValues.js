export const SAMPLE_MS = 5000;
export const WINDOW_MS = 10 * 60 * 1000;

const within = (samples, now) => samples.filter(({ t }) => now - t <= WINDOW_MS);

export const addRecent = (samples, v, now) => within([...samples, { t: now, v }], now);

/** Puts the rows of the History API ([isoTime, value]) before what was sampled here */
export const seedRecent = (samples, rows, now) => {
    const first = samples[0]?.t ?? now;
    const past = (rows ?? []).map(([time, v]) => ({ t: Date.parse(time), v }))
        .filter(({ t, v }) => Number.isFinite(v) && t < first);
    return past.length ? within([...past, ...samples], now) : samples;
};

/** Change per minute over the last minute, null when too little is known */
export const trendPerMinute = (samples) => {
    const last = samples[samples.length - 1];
    const recent = samples.filter(({ t }) => last.t - t <= 60000);
    return recent.length >= 2 && last.t > recent[0].t ? (last.v - recent[0].v) / ((last.t - recent[0].t) / 60000) : null;
};
