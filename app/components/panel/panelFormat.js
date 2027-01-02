/** The first of these paths that gives a number, null without any */
export const firstNumber = (values, paths) => {
    const path = paths.find((candidate) => Number.isFinite(values[candidate]));
    return path ? values[path] : null;
};

/** 7 -> '007°', null without a direction */
export const bearing = (degrees) => (Number.isFinite(degrees) ? `${String((Math.round(degrees) % 360 + 360) % 360).padStart(3, '0')}°` : null);

const coordinate = (value, width, [positive, negative]) => {
    // Rounded first: 59.9996' is the next degree, not 60.000'
    const thousandths = Math.round(Math.abs(value) * 60000);
    const degrees = Math.floor(thousandths / 60000);
    const minutes = ((thousandths - degrees * 60000) / 1000).toFixed(3).padStart(6, '0');
    return `${String(degrees).padStart(width, '0')}°${minutes}' ${value < 0 ? negative : positive}`;
};

/** Latitude and longitude in degrees and minutes, as written on a paper chart */
export const positionLines = (position) => (Number.isFinite(position?.latitude) && Number.isFinite(position?.longitude)
    ? [coordinate(position.latitude, 2, 'NS'), coordinate(position.longitude, 3, 'EW')] : []);
