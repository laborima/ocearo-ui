/**
 * Heights computed by the tides plugin, read from its `tides` resource. Free of React.
 *
 * Off La Rochelle the tide is up to a metre away from a cosine between high and
 * low water: these heights are preferred to estimateTideHeight when there are some.
 */

/**
 * @param {Object} collection  one feature per day, whose properties.heights is
 *   { start: ISO, step: seconds, values: metres[] }
 * @returns {{at: number, height: number}[]}  sorted by time (ms); empty when the
 *   plugin gives no heights
 */
export const tideHeightsFrom = (collection) => Object.values(collection ?? {})
    .flatMap((day) => {
        const { start, step, values } = day?.properties?.heights ?? {};
        const from = Date.parse(start);
        if (!Array.isArray(values) || !(step > 0) || !Number.isFinite(from)) return [];
        return values.map((height, i) => ({ at: from + i * step * 1000, height }));
    })
    .filter(({ height }) => Number.isFinite(height))
    .sort((a, b) => a.at - b.at);

/** Height (m) at a time, null outside the known heights */
export const tideHeightAt = (heights, time) => {
    const t = time.getTime();
    const next = heights.findIndex(({ at }) => at >= t);
    if (next === -1) return null;
    if (heights[next].at === t) return heights[next].height;
    if (next === 0) return null;
    const [from, to] = [heights[next - 1], heights[next]];
    return parseFloat((from.height + (to.height - from.height) * (t - from.at) / (to.at - from.at)).toFixed(2));
};
