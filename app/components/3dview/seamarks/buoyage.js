/**
 * Buoyage region of a position: red to port when coming in from sea (IALA A),
 * or green (IALA B: the Americas, Japan, South Korea and the Philippines).
 * AIS does not tell it. Boxes [south, north, west, east], close enough for the
 * coasts where there are buoys. Free of React and three.js.
 */
const REGION_B = [
    [60, 84, -180, -73], [45, 66, -180, -52], [15, 60, -140, -50], [-60, 15, -120, -34], [18, 29, -179, -154], // Americas, Hawaii
    [4, 21.5, 116.5, 127], [33, 38.6, 125.5, 131], [24, 41, 123, 146], [41, 46, 139, 146], // Philippines, South Korea, Japan
];

export const buoyageAt = (lat, lon) =>
    (REGION_B.some(([south, north, west, east]) => lat >= south && lat <= north && lon >= west && lon <= east) ? 'iala-b' : 'iala-a');

/** Colours of a lateral mark, top down */
export const lateralColours = (category, system) => {
    const port = system === 'iala-b' ? 'green' : 'red';
    const starboard = system === 'iala-b' ? 'red' : 'green';
    if (category.startsWith('preferred_channel_port')) return [starboard, port, starboard];
    if (category.startsWith('preferred_channel_starboard')) return [port, starboard, port];
    return [category === 'starboard' ? starboard : port];
};
