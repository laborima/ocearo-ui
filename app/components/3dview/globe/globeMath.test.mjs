// node --test app/components/3dview/globe/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from './globeMath.js';

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg ?? ''} ${a} vs ${b}`);
const LR = { lat: 46.118, lon: -1.32 };

test('ENU basis is orthonormal and right-handed', () => {
    const { east: e, north: n, up: u } = m.enuBasis(46, -1.3);
    const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
    near(dot(e, n), 0, 1e-12); near(dot(e, u), 0, 1e-12); near(dot(n, n), 1, 1e-12);
    near(e[0] * n[1] - e[1] * n[0], u[2], 1e-12);
});
test('offset and distance agree', () => {
    near(m.distance(LR, m.offsetPosition(LR, 300, 400)), 500, 0.5);
    near(m.distance({ lat: 0, lon: 179.9 }, { lat: 0, lon: -179.9 }), 22239, 5);
});
test('tiles: lat/lon round trip and bounds hold every vertex', () => {
    const t = m.latLonToTile(LR.lat, LR.lon, 9);
    near(m.tileLat(t.y, 9), LR.lat, 1e-9); near(m.tileLon(t.x, 9), LR.lon, 1e-9);
    for (const [z, x, y] of [[2, 1, 0], [2, 3, 3], [3, 3, 2], [9, 254, 182]]) {
        const b = m.tileBounds(z, x, y);
        const { positions, index } = m.tileGeometry(z, x, y, b.center);
        let far = 0;
        for (let i = 0; i < positions.length; i += 3) far = Math.max(far, Math.hypot(positions[i], positions[i + 1], positions[i + 2]));
        assert.ok(far <= b.radius * 1.15 + 1, `${z}/${x}/${y}: ${far} > ${b.radius}`);
        // A middle triangle faces outwards
        const cols = Math.sqrt(positions.length / 3);
        const q = ((cols - 1) * Math.floor(cols / 2) + Math.floor(cols / 2)) * 6;
        const p = (k) => [0, 1, 2].map((a) => positions[index[q + k] * 3 + a] + b.center[a]);
        const [A, B, C] = [p(0), p(1), p(2)];
        const U = B.map((v, i) => v - A[i]);
        const V = C.map((v, i) => v - A[i]);
        const nrm = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]];
        assert.ok(nrm[0] * A[0] + nrm[1] * A[1] + nrm[2] * A[2] > 0, 'outward');
    }
});
test('horizon hides the antipode, not the ground below', () => {
    const cam = m.toEcef(46, -1, m.EARTH_RADIUS + 1e6);
    assert.equal(m.aboveHorizon(cam, m.toEcef(46, -1), 1000), true);
    assert.equal(m.aboveHorizon(cam, m.toEcef(-46, 179), 1000), false);
});
test('great circle Brest - New York goes north of the rhumb line', () => {
    const line = m.greatCircle({ lat: 48.4, lon: -4.5 }, { lat: 40.7, lon: -74 }, 20);
    assert.ok(Math.max(...line.map((p) => p.lat)) > 50);
    near(line[20].lon, -74, 1e-6);
});
test('camera: angles unchanged at the handover, straight down and north up on the globe', () => {
    const a = m.viewAngles(m.ENTER_RANGE, 1.2, 2);
    near(a.tilt, 1.2, 1e-9); near(a.azimuth, 2, 1e-9);
    const g = m.viewAngles(m.GLOBE_RANGE, 1.2, 2);
    near(g.tilt, 0, 1e-9); near(g.azimuth, 0, 1e-9);
    const pose = m.cameraPose(LR, 1e6, 0, 0);
    near(Math.hypot(...pose.position), m.EARTH_RADIUS + 1e6, 1);
    m.enuBasis(LR.lat, LR.lon).north.forEach((v, i) => near(pose.top[i], v, 1e-12));
});
