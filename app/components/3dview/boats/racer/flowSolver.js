/**
 * Air around the sails, one horizontal slice at a time. Free of React and
 * three.js. Plan frame of the boat, metres: x starboard, y aft.
 *
 * Each sail section is a thin aerofoil: vortices along its camber line, whose
 * strengths let no air through it (lumped vortex method). Both sails are
 * solved together, so the jib bends the wind the main meets and the slot
 * between them shows. That theory knows no stall: past the angle where the
 * air can no longer follow the sail, the lift is cut and a wide slow wake
 * takes its place. Worked out from the drawn sails and the apparent wind,
 * not measured.
 */
const PANELS = 14;
const CORE = 0.12;          // m, softens a vortex met head-on
const DEG = Math.PI / 180;
const ATTACHED = 28 * DEG;  // chord to wind: the air follows the sail
const STALLED = 48 * DEG;   // fully separated
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Gaussian elimination with partial pivoting, in place */
const solve = (A, b) => {
    const n = b.length;
    for (let i = 0; i < n; i++) {
        let p = i;
        for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
        [A[i], A[p]] = [A[p], A[i]];
        [b[i], b[p]] = [b[p], b[i]];
        for (let r = i + 1; r < n; r++) {
            const f = A[r][i] / A[i][i];
            if (!f) continue;
            for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
            b[r] -= f * b[i];
        }
    }
    for (let i = n - 1; i >= 0; i--) {
        for (let c = i + 1; c < n; c++) b[i] -= A[i][c] * b[c];
        b[i] /= A[i][i];
    }
    return b;
};

/** Where the apparent wind goes, from its angle off the bow (rad, + from starboard) */
export const windVector = (awa) => ({ x: -Math.sin(awa), y: Math.cos(awa) });

/**
 * @param {number} awa  apparent wind angle, rad
 * @param {Array<Array<{x, y}>>} sections  camber line of each sail, luff to
 *   leech, PANELS + 1 evenly spaced points (see sectionPoints)
 */
export const solveFlow = (awa, sections) => {
    const wind = windVector(awa);
    const panels = [];
    const sails = sections.map((line) => {
        const first = panels.length;
        for (let i = 0; i < line.length - 1; i++) {
            const a = line[i];
            const dx = line[i + 1].x - a.x;
            const dy = line[i + 1].y - a.y;
            const l = Math.hypot(dx, dy) || 1e-6;
            panels.push({ vx: a.x + dx / 4, vy: a.y + dy / 4, cx: a.x + dx * 0.75, cy: a.y + dy * 0.75, nx: -dy / l, ny: dx / l });
        }
        const luff = line[0];
        const leech = line[line.length - 1];
        const cx = leech.x - luff.x;
        const cy = leech.y - luff.y;
        const chord = Math.hypot(cx, cy) || 1e-6;
        const incidence = Math.abs(Math.atan2(wind.x * cy - wind.y * cx, wind.x * cx + wind.y * cy));
        return { line, luff, leech, chord, first, last: panels.length, stall: smooth(ATTACHED, STALLED, Math.min(incidence, Math.PI - incidence)) };
    });
    const A = panels.map((p) => panels.map((q) => {
        const dx = p.cx - q.vx;
        const dy = p.cy - q.vy;
        const k = 1 / (2 * Math.PI * (dx * dx + dy * dy));
        return k * (-dy * p.nx + dx * p.ny);
    }));
    const strength = panels.length ? solve(A, panels.map((p) => -(wind.x * p.nx + wind.y * p.ny))) : [];
    sails.forEach((s) => { for (let i = s.first; i < s.last; i++) strength[i] *= 1 - 0.7 * s.stall; });

    /** Air speed at a point, the free wind being 1, without the wakes */
    const potential = (x, y) => {
        let u = wind.x;
        let v = wind.y;
        for (let i = 0; i < panels.length; i++) {
            const dx = x - panels[i].vx;
            const dy = y - panels[i].vy;
            const k = strength[i] / (2 * Math.PI * (dx * dx + dy * dy + CORE * CORE));
            u -= k * dy;
            v += k * dx;
        }
        return { x: u, y: v };
    };

    // The wake follows the air leaving the leech: its place across the wind,
    // every WAKE_STEP metres down the wind
    const along = (p) => p.x * wind.x + p.y * wind.y;
    const across = (p) => p.x * -wind.y + p.y * wind.x;
    const WAKE_STEP = 0.5;
    sails.forEach((s) => {
        const p = { ...s.leech };
        s.from = along(p);
        s.path = [across(p)];
        for (let i = 0; i < 90; i++) {
            const w = potential(p.x, p.y);
            const down = Math.max(0.3, w.x * wind.x + w.y * wind.y);
            p.x += w.x / down * WAKE_STEP;
            p.y += w.y / down * WAKE_STEP;
            s.path.push(across(p));
        }
        s.half = (across(s.luff) - across(s.leech)) / 2;
        s.middle = (along(s.luff) + along(s.leech)) / 2;
    });
    /** Share of its speed the air has lost to the sails, 0..1 */
    const loss = (x, y) => {
        const a = x * wind.x + y * wind.y;
        const c = x * -wind.y + y * wind.x;
        let kept = 1;
        for (const s of sails) {
            const start = s.from + (s.middle - s.from) * s.stall;
            const down = a - start;
            if (down <= -0.3) continue;
            const i = clamp((a - s.from) / WAKE_STEP, 0, s.path.length - 1.001);
            const k = Math.floor(i);
            const centre = s.path[k] + (s.path[k + 1] - s.path[k]) * (i - k) + s.half * s.stall;
            const width = 0.35 + Math.abs(s.half) * s.stall + 0.07 * Math.max(0, down);
            const d = (c - centre) / width;
            kept *= 1 - (0.26 + 0.52 * s.stall) * Math.exp(-d * d) * smooth(-0.3, 1.2, down) * Math.exp(-Math.max(0, down) / 34);
        }
        return 1 - kept;
    };
    return { wind, sails, panels, strength, potential, loss };
};

/** `n` + 1 points of a camber line given by its function of 0..1 */
export const sectionPoints = (at, n = PANELS) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

/** Keeps a step from going through a sail: slides along the face it is on */
const GAP = 0.1;
const slide = (sails, a, b) => {
    for (const { line } of sails) {
        for (let i = 0; i < line.length - 1; i++) {
            const p = line[i];
            const q = line[i + 1];
            const ex = q.x - p.x;
            const ey = q.y - p.y;
            const side = (o) => ex * (o.y - p.y) - ey * (o.x - p.x);
            const sa = side(a);
            const sb = side(b);
            if (sa * sb >= 0) continue;
            const t = sa / (sa - sb);
            const l2 = ex * ex + ey * ey;
            const u = ((a.x + (b.x - a.x) * t - p.x) * ex + (a.y + (b.y - a.y) * t - p.y) * ey) / l2;
            if (u < 0 || u > 1) continue;
            // Back on its own face, as far along the sail as the step went
            const f = ((b.x - p.x) * ex + (b.y - p.y) * ey) / l2;
            const g = GAP * Math.sign(sa) / Math.sqrt(l2);
            return { x: p.x + ex * f - ey * g, y: p.y + ey * f + ex * g };
        }
    }
    return b;
};

/**
 * A streamline through a point, `up` steps against the wind and `down` with it.
 * @returns {Array<{x, y, speed: number, loss: number, time: number}>}  speed:
 *   1 is the free wind; time: metres the free wind goes meanwhile
 */
export const traceLine = (flow, seed, { up = 24, down = 76, step = 0.4 } = {}) => {
    const walk = (count, sign) => {
        const out = [];
        let p = { ...seed };
        for (let i = 0; i < count; i++) {
            const w = flow.potential(p.x, p.y);
            const l = Math.hypot(w.x, w.y) || 1e-6;
            const m = flow.potential(p.x + sign * w.x / l * step / 2, p.y + sign * w.y / l * step / 2);
            const ml = Math.hypot(m.x, m.y) || 1e-6;
            p = slide(flow.sails, p, { x: p.x + sign * m.x / ml * step, y: p.y + sign * m.y / ml * step });
            out.push(p);
        }
        return out;
    };
    const points = [...walk(up, -1).reverse(), { ...seed }, ...walk(down, 1)];
    let time = 0;
    return points.map((p, i) => {
        const w = flow.potential(p.x, p.y);
        const loss = flow.loss(p.x, p.y);
        const speed = clamp(Math.hypot(w.x, w.y) * (1 - loss), 0.15, 2.2);
        if (i) time += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) / speed;
        return { x: p.x, y: p.y, speed, loss, time };
    });
};

/**
 * Where the drawn threads pass: both faces of each sail, then the open air on
 * either side. Few of them: the sails have to stay readable. Always the same number for the same
 * sails, so one drawing can melt into the next.
 */
const OFFSETS = [0.2];
const OPEN_AIR = [1.5];
export const seedPoints = (flow) => {
    const seeds = [];
    const normal = { x: -flow.wind.y, y: flow.wind.x };
    let low = Infinity;
    let high = -Infinity;
    flow.sails.forEach(({ line, luff, leech, chord }) => {
        const mid = line[Math.floor(line.length * 0.45)];
        const nx = -(leech.y - luff.y) / chord;
        const ny = (leech.x - luff.x) / chord;
        OFFSETS.forEach((d) => [1, -1].forEach((s) => seeds.push({ x: mid.x + nx * d * s, y: mid.y + ny * d * s })));
        line.forEach((p) => {
            const c = p.x * normal.x + p.y * normal.y;
            low = Math.min(low, c);
            high = Math.max(high, c);
        });
    });
    if (!Number.isFinite(low)) return seeds;
    const centre = flow.sails[0].luff;
    const c0 = centre.x * normal.x + centre.y * normal.y;
    OPEN_AIR.forEach((d) => [high + d, low - d].forEach((c) => seeds.push({ x: centre.x + normal.x * (c - c0), y: centre.y + normal.y * (c - c0) })));
    return seeds;
};
