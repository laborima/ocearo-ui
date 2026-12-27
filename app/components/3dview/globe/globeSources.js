import { cachedImage, tileUrl } from '../../utils/offlineCache';
import { OSM_TEMPLATE } from '../ocean/MapPlane3D';

/**
 * Images of the globe.
 *
 * Far out: NASA Blue Marble with shaded relief and bathymetry (public domain).
 * Zooms 2 and 3 ship with the app, so there is a globe without internet.
 *
 * Closer in: OpenStreetMap over the EMODnet world relief, multiplied, so the
 * shelf, the canyons and the abyssal plain show under the coastline.
 */
const BLUE_MARBLE = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
const RELIEF = 'https://tiles.emodnet-bathymetry.eu/2020/baselayer/web_mercator/{z}/{x}/{y}.png';
export const BUNDLED_MAX_ZOOM = 3;
const RELIEF_MAX_ZOOM = 11;
export const SATELLITE_MIN_ZOOM = 2;
export const SATELLITE_MAX_ZOOM = 8;
export const CHART_MIN_ZOOM = 4;
export const CHART_MAX_ZOOM = 17;
export const ATTRIBUTION = { satellite: 'NASA Blue Marble', chart: '© OpenStreetMap · EMODnet' };

const DARK_FILTER = 'invert(1) hue-rotate(180deg) brightness(0.95) saturate(0.9) contrast(0.95)';

export const loadSatellite = async (z, x, y) => {
    if (z <= BUNDLED_MAX_ZOOM) {
        const res = await fetch(`globe/${z}-${x}-${y}.jpg`);
        return res.ok ? createImageBitmap(await res.blob()) : null;
    }
    return cachedImage(tileUrl(BLUE_MARBLE, z, x, y));
};

/** Light map to dark, hues kept */
const drawDark = (ctx, map) => {
    if ('filter' in ctx) {
        ctx.filter = DARK_FILTER;
        ctx.drawImage(map, 0, 0, 256, 256);
        ctx.filter = 'none';
        return;
    }
    // Safari has no canvas filters: the map's colours under its inverted light
    const inverted = document.createElement('canvas');
    inverted.width = 256;
    inverted.height = 256;
    const c = inverted.getContext('2d');
    c.drawImage(map, 0, 0, 256, 256);
    c.globalCompositeOperation = 'difference';
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 256, 256);
    ctx.drawImage(map, 0, 0, 256, 256);
    ctx.globalCompositeOperation = 'luminosity';
    ctx.drawImage(inverted, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
};

// One relief tile covers several map tiles: the last ones stay decoded
const RELIEF_KEPT = 24;

/**
 * @param {boolean} dark - the dark and night themes draw a dark chart
 * @param {number} coarser - zooms between the map and its relief: the relief
 *   weighs six times the map, and 2 divides its tiles by 16
 */
export const chartLoader = (dark, coarser = 0) => {
    const reliefs = new Map();
    const reliefTile = (z, x, y) => {
        const url = tileUrl(RELIEF, z, x, y);
        let image = reliefs.get(url);
        if (!image) {
            image = cachedImage(url, { priority: 'low' });
            // Asked again with the next map tile over it
            image.catch(() => reliefs.delete(url));
        }
        reliefs.delete(url);
        reliefs.set(url, image);
        if (reliefs.size > RELIEF_KEPT) reliefs.delete(reliefs.keys().next().value);
        return image;
    };

    return async (z, x, y, onChange) => {
        const up = z - Math.max(0, Math.min(RELIEF_MAX_ZOOM, z - coarser));
        const relief = reliefTile(z - up, x >> up, y >> up);
        relief.catch(() => { /* no relief: the plain map */ });
        const map = await cachedImage(tileUrl(OSM_TEMPLATE, z, x, y));
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (dark) drawDark(ctx, map);
        else ctx.drawImage(map, 0, 0, 256, 256);
        map.close?.();
        // The map shows at once, its relief when it arrives
        relief.then((image) => {
            // The matching part of the relief tile
            const size = 256 / 2 ** up;
            ctx.globalCompositeOperation = 'multiply';
            ctx.drawImage(image, (x % 2 ** up) * size, (y % 2 ** up) * size, size, size, 0, 0, 256, 256);
            onChange?.();
        }, () => {});
        return canvas;
    };
};
