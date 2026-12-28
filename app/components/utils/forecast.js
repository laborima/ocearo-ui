const MAX_GAP_MS = 3 * 60 * 60 * 1000;

/**
 * The forecast of a list for a moment: the nearest one, null when the list
 * does not cover it (downloaded days ago, and no internet since).
 * @param {Array<{date: string|null}>} forecasts
 * @param {Date} now
 */
export const forecastAt = (forecasts, now) => {
    let best = null;
    let bestGap = MAX_GAP_MS;
    for (const forecast of forecasts ?? []) {
        const gap = Math.abs(Date.parse(forecast.date) - now.getTime());
        if (gap <= bestGap) {
            best = forecast;
            bestGap = gap;
        }
    }
    return best;
};
