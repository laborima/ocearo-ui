/**
 * The boat on board: her profile (dimensions, draft, polar) checked, and her
 * polar turned into speeds and best angles. Nothing is made up: without a
 * polar or a draft there is no answer, and what depends on it stays silent.
 *
 * The same file in ocearo-core and ocearo-ui, so that the voice and the
 * screens agree: change both.
 *
 * Units: metres, knots, degrees.
 */

const TYPES = ['sail', 'multihull', 'motor'];
const KEELS = ['fixed', 'lifting'];
const POLAR_ORIGINS = ['bomea', 'file', 'template'];
const VALUE_ORIGINS = ['manual', 'signalk', 'bomea', 'template'];
/** Limits past which a value is a typing mistake (feet, centimetres), metres */
const LIMITS = { length: [1, 150], beam: [0.3, 50], draft: [0.05, 15], draftUp: [0.05, 15] };
const MAX_COLUMNS = 40;
const MAX_ANGLES = 90;
const MAX_SPEED_KN = 80;
const RAD = Math.PI / 180;

const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x, max) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
const ascending = (xs) => xs.every((x, i) => i === 0 || x > xs[i - 1]);
const lerp = (a, b, t) => a + (b - a) * t;

/** A number typed by the crew, comma or point; NaN when it is not one, null when empty */
const readNumber = (x) => {
    if (x === null || x === undefined || x === '') return null;
    return typeof x === 'number' ? x : Number(String(x).trim().replace(',', '.') || NaN);
};

// ─────────── POLAR TABLE ───────────

/**
 * An ORC-style table, checked: { speeds: [TWS], angles: [TWA], '52': [speeds],
 * and when known beat_angle, beat_vmg, run_angle, run_vmg }.
 * @returns {object|null} null when it cannot be used
 */
const cleanVpp = (raw) => {
    if (!isObject(raw) || !Array.isArray(raw.speeds) || !Array.isArray(raw.angles)) return null;
    // Many files open with a "no wind" column, which says nothing
    const from = raw.speeds[0] === 0 ? 1 : 0;
    const speeds = raw.speeds.slice(from);
    const { angles } = raw;
    if (speeds.length < 2 || speeds.length > MAX_COLUMNS || angles.length < 2 || angles.length > MAX_ANGLES) return null;
    if (![...speeds, ...angles].every(Number.isFinite) || !ascending(speeds) || !ascending(angles)) return null;
    if (speeds[0] <= 0 || angles[0] < 0 || angles[angles.length - 1] > 180) return null;
    const column = (values, max) => {
        const own = Array.isArray(values) ? values.slice(from) : [];
        return own.length === speeds.length && own.every((x) => Number.isFinite(x) && x >= 0 && x <= max) ? own : null;
    };
    const vpp = { speeds, angles: [...angles] };
    let fastest = 0;
    for (const angle of angles) {
        const row = column(raw[String(angle)], MAX_SPEED_KN);
        if (!row) return null;
        vpp[String(angle)] = row;
        fastest = Math.max(fastest, ...row);
    }
    if (fastest <= 0) return null;
    const best = { beat_angle: column(raw.beat_angle, 89), beat_vmg: column(raw.beat_vmg, MAX_SPEED_KN), run_angle: column(raw.run_angle, 180), run_vmg: column(raw.run_vmg, MAX_SPEED_KN) };
    if (Object.values(best).every(Boolean) && best.beat_angle.every((a) => a > 0) && best.run_angle.every((a) => a > 90)) Object.assign(vpp, best);
    return vpp;
};

/**
 * A polar file: the usual table (first line the wind speeds, then one line per
 * angle; separated by tabs, semicolons, commas or spaces), the Expedition form
 * (one line per wind speed: speed, then pairs of angle and boat speed), or our
 * own JSON.
 * @returns {object|null} a checked table, null when the file is not a polar
 */
const parsePolarFile = (content) => {
    const source = String(content ?? '').replace(/^\uFEFF/, '');
    if (/^\s*\{/.test(source)) {
        try { const json = JSON.parse(source); return cleanVpp(json.vpp ?? json); } catch { return null; }
    }
    const lines = source.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim() && !/^\s*[!#]/.test(l));
    if (lines.length < 2) return null;
    const separator = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : lines[0].includes(',') ? ',' : /\s+/;
    const rows = lines.map((line) => {
        const cells = (separator instanceof RegExp ? line.trim() : line).split(separator).map((c) => c.trim());
        while (cells.length > 1 && cells[cells.length - 1] === '') cells.pop();
        return cells;
    });
    const number = (cell) => { const n = readNumber(cell); return n === null ? NaN : n; };
    const table = (speeds, angles, at) => cleanVpp({ speeds, angles, ...Object.fromEntries(angles.map((a, i) => [String(a), speeds.map((_, col) => at(i, col))])) });

    if (Number.isFinite(number(rows[0][0])) && number(rows[0][0]) > 0) {
        // One line per wind speed, each with its own angles: brought to common ones
        const curves = rows.map((cells) => {
            const [tws, ...rest] = cells.map(number);
            const points = [];
            for (let i = 0; i + 1 < rest.length; i += 2) points.push([rest[i], rest[i + 1]]);
            return { tws, points: points.sort((a, b) => a[0] - b[0]), whole: rest.length >= 4 && rest.length % 2 === 0 };
        }).sort((a, b) => a.tws - b.tws);
        if (!curves.every((c) => c.whole && c.points.flat().every(Number.isFinite))) return null;
        const angles = [...new Set(curves.flatMap((c) => c.points.map((p) => p[0])))].sort((a, b) => a - b);
        return table(curves.map((c) => c.tws), angles, (i, col) => {
            const { points } = curves[col];
            return speedOnCurve(points[0][0] > 0 ? [[0, 0], ...points] : points, angles[i]);
        });
    }
    const speeds = rows[0].slice(1).map(number);
    const body = rows.slice(1).map((cells) => cells.map(number)).sort((a, b) => a[0] - b[0]);
    if (!body.every((r) => r.length === speeds.length + 1)) return null;
    return table(speeds, body.map((r) => r[0]), (i, col) => body[i][col + 1]);
};

// ─────────── POLAR SPEEDS ───────────

/** Index and ratio of `x` in the ascending array `xs`, clamped to its ends */
const locate = (xs, x) => {
    if (x <= xs[0]) return [0, 0];
    const last = xs.length - 1;
    if (x >= xs[last]) return [last - 1, 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    return [i, (x - xs[i]) / (xs[i + 1] - xs[i])];
};

/** Speed at an angle of a curve [[angle, speed], …] */
function speedOnCurve(curve, twa) {
    const [i, t] = locate(curve.map((p) => p[0]), twa);
    return lerp(curve[i][1], curve[i + 1][1], t);
}

/** Usual share of a boat's best speed per angle, to end a table that stops short of the wind */
const USUAL = [[30, 0.4], [40, 0.68], [45, 0.78], [52, 0.86], [60, 0.91], [75, 0.96], [90, 0.98], [110, 1], [120, 0.99], [135, 0.95], [150, 0.87], [165, 0.79], [180, 0.73]];
const usual = (angle) => speedOnCurve(USUAL, angle);

/** Speed curve of one wind speed, from a table that gives its best angles */
const orcCurve = (vpp, col) => {
    const beatAngle = vpp.beat_angle[col];
    const runAngle = vpp.run_angle[col];
    const beatSpeed = vpp.beat_vmg[col] / Math.cos(beatAngle * RAD);
    const runSpeed = vpp.run_vmg[col] / Math.abs(Math.cos(runAngle * RAD));
    const points = [[0, 0], [beatAngle * 0.7, beatSpeed * 0.55], [beatAngle, beatSpeed]];
    for (const angle of vpp.angles) if (angle > beatAngle && angle < runAngle) points.push([angle, vpp[String(angle)][col]]);
    points.push([runAngle, runSpeed]);
    if (runAngle < 180) points.push([180, vpp.run_vmg[col]]);
    return points;
};

/** The same from a plain table, ended where it stops short of the wind's axis */
const plainCurve = (vpp, col) => {
    const points = vpp.angles.map((a) => [a, vpp[String(a)][col]]);
    const [first, firstSpeed] = points[0];
    const [last, lastSpeed] = points[points.length - 1];
    if (first > 45) points.unshift(...USUAL.filter(([a]) => a <= 45).map(([a, share]) => [a, firstSpeed * share / usual(first)]));
    else if (first > 0) points.unshift([first * 0.7, firstSpeed * 0.55]);
    if (points[0][0] > 0) points.unshift([0, 0]);
    if (last < 180) points.push(...USUAL.filter(([a]) => a > last && a >= 165).map(([a, share]) => [a, lastSpeed * share / usual(last)]));
    return points;
};

/** The angle of a curve that gains most to windward (sign 1) or to leeward (-1) */
const bestAngle = (curve, sign) => {
    let best = { twa: null, vmg: 0 };
    for (let twa = sign > 0 ? 20 : 91; twa <= (sign > 0 ? 89 : 180); twa += 0.5) {
        const vmg = sign * speedOnCurve(curve, twa) * Math.cos(twa * RAD);
        if (vmg > best.vmg) best = { twa, vmg };
    }
    return best.twa;
};

/**
 * @param {object|null} vpp  a checked table (cleanVpp)
 * @returns {null|{
 *   speed: (tws: number, twa: number) => number|null,
 *   upwind: (tws: number) => {twa, speed, vmg}|null,
 *   downwind: (tws: number) => {twa, speed, vmg}|null
 * }}
 */
const createPolar = (vpp) => {
    if (!vpp) return null;
    const { speeds } = vpp;
    const curves = speeds.map((_, col) => (vpp.beat_angle ? orcCurve(vpp, col) : plainCurve(vpp, col)));
    const beat = vpp.beat_angle ?? curves.map((c) => bestAngle(c, 1));
    const run = vpp.run_angle ?? curves.map((c) => bestAngle(c, -1));

    /** Below the lightest wind of the table, the speed follows the wind */
    const speed = (tws, twa) => {
        if (!Number.isFinite(tws) || !Number.isFinite(twa) || tws <= 0) return null;
        const angle = Math.min(180, Math.abs(((((twa + 180) % 360) + 360) % 360) - 180));
        if (tws < speeds[0]) return speedOnCurve(curves[0], angle) * (tws / speeds[0]);
        const [i, t] = locate(speeds, tws);
        return lerp(speedOnCurve(curves[i], angle), speedOnCurve(curves[i + 1], angle), t);
    };
    const best = (angles, sign) => (tws) => {
        if (!Number.isFinite(tws) || tws <= 0) return null;
        const [i, t] = locate(speeds, tws);
        // A wind at which the table gives no speed has no best angle
        const from = angles[i] ?? angles[i + 1];
        const to = angles[i + 1] ?? angles[i];
        if (from === null) return null;
        const twa = lerp(from, to, t);
        const at = speed(tws, twa);
        return at > 0 ? { twa, speed: at, vmg: sign * at * Math.cos(twa * RAD) } : null;
    };
    return { speed, upwind: best(beat, 1), downwind: best(run, -1) };
};

// ─────────── PROFILE ───────────

/**
 * The boat's profile, checked. The draft is the only value asked for: the
 * danger zones rest on it. A lifting keel counts down, the most cautious.
 *
 * @param {object} raw
 * @returns {{boat: object|null, errors: string[]}} the fields to correct, no boat while there are any
 */
const cleanBoat = (raw) => {
    if (!isObject(raw)) return { boat: null, errors: ['draft'] };
    const errors = [];
    const metres = (key) => {
        const value = readNumber(raw[key]);
        if (value === null) return null;
        const [min, max] = LIMITS[key];
        if (Number.isFinite(value) && value >= min && value <= max) return Math.round(value * 100) / 100;
        errors.push(key);
        return null;
    };
    const type = TYPES.includes(raw.type) ? raw.type : 'sail';
    const keel = KEELS.includes(raw.keel) ? raw.keel : 'fixed';
    const boat = {
        model: text(raw.model, 120), type, length: metres('length'), beam: metres('beam'),
        keel, draft: metres('draft'), draftUp: keel === 'lifting' ? metres('draftUp') : null,
        polar: null, bomea: null, origins: {},
    };
    if (boat.draft === null && !errors.includes('draft')) errors.push('draft');
    if (boat.draft !== null && boat.draftUp !== null && boat.draftUp > boat.draft) errors.push('draftUp');
    if (type !== 'motor' && raw.polar) {
        const vpp = cleanVpp(raw.polar.vpp);
        if (vpp) {
            boat.polar = {
                origin: POLAR_ORIGINS.includes(raw.polar.origin) ? raw.polar.origin : 'file',
                name: text(raw.polar.name, 120), estimated: raw.polar.estimated === true, vpp,
            };
        } else errors.push('polar');
    }
    const code = text(raw.bomea?.code, 20);
    if (/^[A-Z]-\d{6}$/.test(code)) boat.bomea = { code, slug: text(raw.bomea.slug, 160) };
    if (isObject(raw.origins)) {
        for (const key of ['model', 'type', 'length', 'beam', 'keel', 'draft', 'draftUp']) {
            if (VALUE_ORIGINS.includes(raw.origins[key])) boat.origins[key] = raw.origins[key];
        }
    }
    return errors.length ? { boat: null, errors } : { boat, errors };
};

module.exports = { TYPES, KEELS, readNumber, cleanVpp, parsePolarFile, createPolar, cleanBoat };
