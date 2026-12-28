/** Answers of the Signal K History and Track APIs, in the shape the views use. */

/**
 * Rows of a History API answer with their values in the order asked for. A
 * provider may put them in another one, the position first for instance: its
 * `values` list says which column is which.
 *
 * @param {Object|null} result
 * @param {string[]} paths - as asked, `path` or `path:method`
 * @returns {Array<[string, ...any]>|null}
 */
export const rowsInOrder = (result, paths) => {
    if (!Array.isArray(result?.data)) return null;
    if (!Array.isArray(result.values)) return result.data;
    const columns = paths.map((asked) => {
        const [path, method] = asked.split(':');
        const exact = result.values.findIndex((v) => v.path === path && v.method === method);
        return exact >= 0 ? exact : result.values.findIndex((v) => v.path === path);
    });
    return result.data.map((row) => [row[0], ...columns.map((c) => (c < 0 ? null : row[c + 1] ?? null))]);
};

/**
 * Own boat's points of a Track API answer, in time order. When several plugins
 * record it, the fullest recording: mixed, the line would zigzag between them.
 *
 * @param {Object|null} collection - GeoJSON FeatureCollection
 * @returns {Array<{t, lat, lon}>|null}
 */
export const ownTrackPoints = (collection) => {
    if (!Array.isArray(collection?.features)) return null;
    const tracks = collection.features
        // Tracks imported by hand are another boat's, or not dated
        .filter(({ properties }) => properties?.coordTimes && !properties.imported)
        .map(({ geometry, properties }) => (geometry?.coordinates ?? []).flatMap((segment, i) =>
            segment.map(([lon, lat], j) => ({ t: Date.parse(properties.coordTimes[i]?.[j]), lat, lon }))
                .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.lat) && Number.isFinite(p.lon))));
    return tracks.reduce((best, points) => (points.length > best.length ? points : best), [])
        .sort((a, b) => a.t - b.t);
};
