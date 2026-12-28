/**
 * One entry per day for the days after today, out of an hourly forecast: the
 * hour closest to noon stands for its day. Free of React.
 *
 * @param {Array<{ date: string|null }>} forecasts
 * @returns {Array} at most `days` entries, in order
 */
export const dailyForecast = (forecasts, now = new Date(), days = 3) => {
    const byDay = new Map();
    const noonAt = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
    const today = noonAt(now);
    for (const entry of forecasts || []) {
        const date = new Date(entry.date ?? NaN);
        const noon = noonAt(date);
        if (!(noon > today)) continue;
        const gap = Math.abs(date.getTime() - noon);
        const best = byDay.get(noon);
        if (!best || gap < best.gap) byDay.set(noon, { gap, entry });
    }
    return [...byDay.entries()].sort(([a], [b]) => a - b).slice(0, days).map(([, { entry }]) => entry);
};
