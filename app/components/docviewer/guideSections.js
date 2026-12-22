/**
 * The Ocearo guide: one section per screen, each a screenshot (public/guide,
 * 16:9) with numbered spots. x / y are the spot's position in percent of the
 * image. Titles and texts live in the locales under guide.<section>.
 */
export const GUIDE_SECTIONS = [
    { id: 'start', steps: ['connect', 'demo', 'views', 'phone', 'settings'] },
    {
        id: 'view',
        image: 'hero.jpg',
        spots: [
            { id: 'toolbar', x: 19.5, y: 3.7 },
            { id: 'speed', x: 8.5, y: 11 },
            { id: 'values', x: 9, y: 21 },
            { id: 'legend', x: 9, y: 38.5 },
            { id: 'sky', x: 82.5, y: 4 },
            { id: 'sails', x: 48.5, y: 24 },
            { id: 'ais', x: 59, y: 27 },
            { id: 'compass', x: 62, y: 61 },
            { id: 'wake', x: 50, y: 75 },
            { id: 'depth', x: 10, y: 80 },
            { id: 'tide', x: 89, y: 78 },
            { id: 'bottom', x: 16.5, y: 96 },
            { id: 'readings', x: 85, y: 96 },
            { id: 'shortcuts', x: 60.5, y: 96 },
        ],
    },
    {
        id: 'route',
        image: 'polars.jpg',
        spots: [
            { id: 'toggles', x: 19.5, y: 3.7 },
            { id: 'waypoint', x: 10.5, y: 41.5 },
            { id: 'route', x: 70, y: 21 },
            { id: 'isochrones', x: 35, y: 56 },
            { id: 'laylines', x: 55.5, y: 12 },
            { id: 'wake', x: 50, y: 64 },
        ],
    },
    {
        id: 'traffic',
        image: 'traffic.jpg',
        spots: [
            { id: 'toggle', x: 19.5, y: 3.7 },
            { id: 'banner', x: 37.5, y: 10 },
            { id: 'yields', x: 30.5, y: 15 },
            { id: 'tags', x: 70, y: 8.7 },
            { id: 'danger', x: 60.5, y: 16 },
            { id: 'advice', x: 32, y: 88 },
        ],
    },
    {
        id: 'anchor',
        image: 'anchor.jpg',
        spots: [
            { id: 'button', x: 19.5, y: 3.7 },
            { id: 'position', x: 21.5, y: 15.5 },
            { id: 'values', x: 10, y: 33 },
            { id: 'alarm', x: 88, y: 56 },
            { id: 'swing', x: 43, y: 67 },
            { id: 'track', x: 68, y: 60 },
            { id: 'anchorPoint', x: 76, y: 71 },
        ],
    },
    {
        id: 'parking',
        image: 'parking.jpg',
        spots: [
            { id: 'button', x: 19.5, y: 3.7 },
            { id: 'berth', x: 53, y: 31 },
            { id: 'path', x: 45, y: 41 },
            { id: 'wind', x: 61, y: 42 },
            { id: 'depth', x: 12.5, y: 80 },
            { id: 'guidance', x: 58, y: 83.5 },
            { id: 'types', x: 71.5, y: 89.5 },
        ],
    },
    {
        id: 'bathymetry',
        image: 'bathymetry.jpg',
        spots: [
            { id: 'button', x: 14.1, y: 8.7 },
            { id: 'coast', x: 20, y: 27 },
            { id: 'soundings', x: 17, y: 34.5 },
            { id: 'seabed', x: 32, y: 66 },
            { id: 'keel', x: 56, y: 70 },
        ],
    },
    {
        id: 'weather',
        image: 'weather.jpg',
        spots: [
            { id: 'button', x: 19.5, y: 3.7 },
            { id: 'slider', x: 66, y: 9 },
            { id: 'wind', x: 43, y: 23 },
            { id: 'current', x: 81, y: 36 },
        ],
    },
    {
        id: 'mob',
        image: 'mob.jpg',
        spots: [
            { id: 'button', x: 16.5, y: 96 },
            { id: 'alert', x: 67.3, y: 10 },
            { id: 'marker', x: 16.5, y: 31 },
            { id: 'drift', x: 28, y: 24 },
            { id: 'return', x: 29.5, y: 40 },
        ],
    },
    {
        id: 'dashboard',
        image: 'dashboard.jpg',
        spots: [
            { id: 'view', x: 20, y: 60 },
            { id: 'radar', x: 52, y: 22 },
            { id: 'range', x: 68.5, y: 5 },
            { id: 'tactical', x: 60, y: 67 },
            { id: 'weather', x: 97.3, y: 14 },
            { id: 'course', x: 90.7, y: 37.3 },
        ],
    },
    {
        id: 'logbook',
        image: 'logbook.jpg',
        spots: [
            { id: 'tabs', x: 69.8, y: 6.3 },
            { id: 'add', x: 86, y: 12 },
            { id: 'entries', x: 69, y: 50 },
        ],
    },
    { id: 'legend', legend: true },
];
