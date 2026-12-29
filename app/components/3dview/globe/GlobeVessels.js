'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import useTheme from '../../theme/useTheme';
import { useOcearoContext } from '../../context/OcearoContext';
import useColregs from '../../hooks/useColregs';
import { useReplay } from '../../replay/ReplayBar';
import { useAIS } from '../ais/AISContext';
import { VesselLabel } from '../ais/AISBoat';
import { useGlobeActive } from '../hud/GlobeHud';
import useWrites from '../useTextDetail';
import { isDistressBeacon } from '../../utils/Colregs';
import { distance, mixPosition, offsetPosition, toEcef } from './globeMath';
import { facingMatrix, lineMatrix, markMatrix } from './markMatrix';
import { isUnderWay, lookOf, minutesAhead, pickMark } from './vesselMarks';

const MAX_VESSELS = 200;
// A course each, then two more lines and two rings for a collision
const MAX_LINES = 320;
const MAX_RINGS = 24;
const MAX_LABELS = 10;
// Sizes follow the camera, positions the AIS: both change little between two frames
const REFRESH_MS = 250;

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _color = new THREE.Color();

const instanced = (geometry, count, order, root) => {
    const material = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, precision: 'highp', side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // There from the start: the program is compiled with or without them
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    mesh.count = 0;
    mesh.matrixAutoUpdate = false;
    mesh.matrixWorldAutoUpdate = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    root.add(mesh);
    return mesh;
};

/** The meshes of the traffic: one draw call for all the vessels, one for all the courses… */
const createMarks = (root, arrow, order) => {
    const line = new THREE.PlaneGeometry(1, 1);
    const dot = new THREE.CircleGeometry(0.5, 20);
    const meshes = {
        lines: instanced(line, MAX_LINES, order, root),
        rings: instanced(new THREE.RingGeometry(0.36, 0.5, 32), MAX_RINGS, order, root),
        dots: instanced(dot, MAX_VESSELS * 2, order + 0.1, root),
        arrows: instanced(arrow, MAX_VESSELS * 2, order + 0.2, root),
    };
    const all = Object.values(meshes);
    // Small numbers near the boat: the graphics card counts in 32 bits
    let origin = [0, 0, 0];
    /** `_m` is where it goes, in the frame of the Earth */
    const add = (mesh, color) => {
        if (mesh.count >= mesh.instanceMatrix.count) return;
        for (let k = 0; k < 3; k++) _m.elements[12 + k] -= origin[k];
        mesh.setMatrixAt(mesh.count, _m);
        mesh.setColorAt(mesh.count, _color.set(color));
        mesh.count += 1;
    };
    return {
        ...meshes,
        add,
        start: (from) => { origin = from; all.forEach((mesh) => { mesh.count = 0; }); },
        end: () => all.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }),
        place: (worldFromEcef, opacity) => {
            _m.makeTranslation(...origin).premultiply(worldFromEcef);
            all.forEach((mesh) => {
                mesh.matrixWorld.copy(_m);
                mesh.material.opacity = opacity;
                mesh.visible = opacity > 0 && mesh.count > 0;
            });
        },
        dispose: () => all.forEach((mesh) => { root.remove(mesh); if (mesh.geometry !== arrow) mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }),
    };
};

/** `velocity` in m/s, east and north */
const later = (position, velocity, seconds) => offsetPosition(position, velocity.east * seconds, velocity.north * seconds);

/**
 * The AIS vessels once the view is zoomed out: marks of a constant size, their
 * course for the next minutes with ours, and where a collision would be. A tap
 * on one opens her card, as on her 3D model.
 *
 * Drawn by the frame of the globe (`frameRef.current`), once it has placed the
 * camera; `pickRef.current` gives the vessel at a point of the screen.
 */
const GlobeVessels = ({ root, arrow, order, frameRef, pickRef, selection }) => {
    const { scene: palette, id: themeId } = useTheme();
    const { states } = useOcearoContext();
    const replaying = useReplay().active;
    const { targetsRef, motionRef } = useAIS();
    const { statuses } = useColregs();
    const active = useGlobeActive();
    const namesWritten = useWrites('vesselNames');
    const timesWritten = useWrites('timesAhead');
    const shown = states.ais && !replaying;
    const selected = selection?.kind === 'ais' ? selection.mmsi : null;

    const marks = useMemo(() => createMarks(root, arrow, order), [root, arrow, order]);
    useEffect(() => () => marks.dispose(), [marks]);

    const [labels, setLabels] = useState([]);
    const labelRefs = useRef({});
    const vessels = useRef([]);
    const last = useRef({ at: 0 });
    // Another choice, colour or right of way is drawn at once
    useEffect(() => { last.current = { at: 0 }; }, [marks, statuses, selected, shown, palette, namesWritten, timesWritten]);

    useEffect(() => {
        const outline = themeId === 'night' ? '#1a0503' : '#0d1620';
        // Lighter than her 3D model: over a chart, not over the sea
        const colorOf = (look) => (look.color === 'vessel' && themeId !== 'night' ? '#e3e8ec' : palette[look.color]);

        const rebuild = ({ boat, range, metresPerPx, over, pose }) => {
            const minutes = minutesAhead(range);
            const motion = motionRef.current;
            const own = { east: motion.vx, north: motion.vy };
            const line = (from, to, px, color) => {
                lineMatrix(_m, from, to, px * metresPerPx(mixPosition(from, to, 0.5)), pose.position);
                marks.add(marks.lines, color);
            };
            const ring = (position, px, color) => {
                markMatrix(_m, position, 0, px * metresPerPx(position));
                marks.add(marks.rings, color);
            };
            const mark = (mesh, position, heading, px, color) => {
                facingMatrix(_m, position, heading, px * metresPerPx(position), pose);
                marks.add(mesh, color);
            };
            const course = (from, to, px, color) => {
                line(from, to, px + 2, outline);
                line(from, to, px, color);
            };

            marks.start(toEcef(boat.lat, boat.lon));
            const list = [];
            if (shown) {
                for (const mmsi in targetsRef.current) {
                    const target = targetsRef.current[mmsi];
                    if (list.length >= MAX_VESSELS || !Number.isFinite(target.latitude) || isDistressBeacon(target)) continue;
                    const position = { lat: target.latitude, lon: target.longitude };
                    if (!over(position)) continue;
                    const status = statuses[mmsi];
                    list.push({ mmsi, target, position, status, look: lookOf(target, status, mmsi === selected) });
                }
                list.sort((a, b) => a.look.rank - b.look.rank);
            }

            const underWay = Math.hypot(own.east, own.north) > 0.25;
            if (shown && underWay) course(boat, later(boat, own, minutes * 60), 2.5, palette.route);
            // The outlines of the moored ones first, or a full harbour is a dark stain
            for (const { position, look } of list) if (look.size < 20) mark(marks.dots, position, 0, look.size + 6, outline);
            for (const { mmsi, target, position, status, look } of list) {
                const color = colorOf(look);
                const moving = isUnderWay(target);
                const collision = (status === 'giveWay' || status === 'yields') && target.tcpaSeconds > 0;
                const velocity = moving ? { east: target.sog * Math.sin(target.course), north: target.sog * Math.cos(target.course) } : { east: 0, north: 0 };
                if (moving) course(position, later(position, velocity, collision ? Math.max(minutes * 60, target.tcpaSeconds) : minutes * 60), collision ? 4 : 2.5, color);
                if (collision) {
                    // Where she and we will be closest, and the gap between the two
                    const hers = later(position, velocity, target.tcpaSeconds);
                    const ours = later(boat, own, target.tcpaSeconds);
                    course(boat, ours, 4, color);
                    line(hers, ours, 2, color);
                    ring(hers, 34, color);
                    ring(ours, 34, color);
                }
                if (mmsi === selected) ring(position, 60, palette.route);
                const heading = target.heading ?? target.course;
                const mesh = look.size < 20 || !Number.isFinite(heading) ? marks.dots : marks.arrows;
                const size = mesh === marks.dots ? Math.min(look.size, 16) : look.size;
                if (look.size >= 20) mark(mesh, position, heading ?? 0, size + 6, outline);
                mark(mesh, position, heading ?? 0, size, color);
            }
            marks.end();
            vessels.current = list;

            // Names: a collision and the chosen one always, then who is under way, the nearest first
            const written = list
                .filter(({ look, target, mmsi }) => look.rank >= 3 || (namesWritten && (isUnderWay(target) || mmsi === selected)))
                .sort((a, b) => (b.look.rank >= 3) - (a.look.rank >= 3) || a.target.distanceMeters - b.target.distanceMeters)
                .slice(0, MAX_LABELS)
                .map(({ mmsi, target, look }) => ({ key: mmsi, name: target.name, sog: target.sog, color: look.rank >= 4 ? palette[look.color] : null }));
            if (shown && underWay && timesWritten) written.push({ key: 'ahead', name: `${minutes} min`, color: null });
            setLabels((before) => (JSON.stringify(before) === JSON.stringify(written) ? before : written));
            last.current.ahead = later(boat, own, minutes * 60);
        };

        frameRef.current = (frame) => {
            const l = last.current;
            const now = performance.now();
            if (now - l.at > REFRESH_MS || Math.abs(frame.range / l.range - 1) > 0.01 || distance(frame.focus, l.focus) > frame.range * 0.02) {
                Object.assign(l, { at: now, range: frame.range, focus: frame.focus });
                rebuild(frame);
            }
            marks.place(frame.worldFromEcef, frame.opacity);
            for (const key in labelRefs.current) {
                const group = labelRefs.current[key];
                const target = targetsRef.current[key];
                const at = key === 'ahead' ? l.ahead : target && { lat: target.latitude, lon: target.longitude };
                if (!group || !at) continue;
                group.position.set(...toEcef(at.lat, at.lon)).applyMatrix4(frame.worldFromEcef);
            }
        };
        pickRef.current = (x, y, { projection, width, height }) => pickMark(vessels.current.map((vessel) => {
            _v.set(...toEcef(vessel.position.lat, vessel.position.lon)).applyMatrix4(projection);
            return { mmsi: vessel.mmsi, look: vessel.look, x: (_v.x + 1) / 2 * width, y: (1 - _v.y) / 2 * height };
        }), x, y)?.mmsi ?? null;
        return () => { frameRef.current = null; pickRef.current = null; };
    }, [marks, palette, themeId, shown, selected, statuses, namesWritten, timesWritten, targetsRef, motionRef, frameRef, pickRef]);

    if (!active) return null;
    return labels.map(({ key, name, sog, color }, i) => (
        <group key={key} ref={(group) => { if (group) labelRefs.current[key] = group; else delete labelRefs.current[key]; }}>
            <Html center wrapperClass="globe-label" zIndexRange={[12, 6]} style={{ pointerEvents: 'none' }}>
                <div style={{ marginTop: key === 'ahead' ? 0 : -52 }}>
                    <VesselLabel name={name} sog={sog} rank={key === 'ahead' ? 90 : i} color={color} />
                </div>
            </Html>
        </group>
    ));
};

export default GlobeVessels;
