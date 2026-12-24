/** Normalise an angle to (-PI, PI] */
export const wrapPi = (a) => {
    let x = (a + Math.PI) % (2 * Math.PI);
    if (x < 0) x += 2 * Math.PI;
    return x - Math.PI;
};
