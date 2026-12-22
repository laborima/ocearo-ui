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
const BUNDLED_MAX_ZOOM = 3;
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

/** @param {boolean} dark - the dark and night themes draw a dark chart */
export const chartLoader = (dark) => async (z, x, y) => {
    const up = Math.max(0, z - RELIEF_MAX_ZOOM);
    const [map, relief] = await Promise.all([
        cachedImage(tileUrl(OSM_TEMPLATE, z, x, y)),
        cachedImage(tileUrl(RELIEF, z - up, x >> up, y >> up)).catch(() => null),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.filter = dark ? DARK_FILTER : 'none';
    ctx.drawImage(map, 0, 0, 256, 256);
    ctx.filter = 'none';
    if (relief) {
        // Past the relief's last zoom, the matching part of its parent
        const size = 256 / 2 ** up;
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(relief, (x % 2 ** up) * size, (y % 2 ** up) * size, size, size, 0, 0, 256, 256);
    }
    return canvas;
};
