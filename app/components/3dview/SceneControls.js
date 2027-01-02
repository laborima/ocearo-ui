'use client';
import React, { useEffect, useRef } from 'react';
import { MathUtils, Vector3 } from 'three';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { onCameraRequest, onRecenter, onZoomRequest, setCameraMoved } from './hud/viewStore';

/**
 * OrbitControls that tell the HUD when the crew moves the view (so the
 * recenter button can show) and go back to the view's home camera on request.
 *
 * @param {{ home: number[], homeTarget?: number[] }} props  plus OrbitControls props
 *   (homeTarget: the view's fixed orbit target, the origin when absent)
 */
const ORIGIN = [0, 0, 0];
// Around the boat a notch of the wheel is a small step; further out each one
// goes further, or reaching the globe would take a hundred of them
const FAST_ZOOM = 3.5;

const GLIDE_S = 1.6;
const ZOOM_S = 0.35;
// Closer, the view would be inside the boat
const NEAREST = 9;

const SceneControls = ({ home, homeTarget, zoomSpeed = 0.5, ...props }) => {
    const ref = useRef();
    const { camera, invalidate } = useThree();

    // A layer may ask for the view it needs (see requestCamera)
    const glide = useRef(null);
    useEffect(() => onCameraRequest(({ position, target }) => {
        // The globe has the camera: gliding from up there would go back to it
        if (ref.current && !ref.current.enabled) return;
        const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        glide.current = {
            t: 0, duration: still ? 0.01 : GLIDE_S, from: camera.position.clone(), to: new Vector3(...position),
            fromTarget: ref.current?.target.clone() ?? new Vector3(), toTarget: new Vector3(...target),
        };
        invalidate();
    }), [camera, invalidate]);

    // Several taps in a row add up
    useEffect(() => onZoomRequest((factor) => {
        const controls = ref.current;
        if (!controls?.enabled) return;
        const { to = camera.position, toTarget = controls.target } = glide.current ?? {};
        const away = to.clone().sub(toTarget);
        away.setLength(Math.max(Math.min(NEAREST, away.length()), away.length() * factor));
        glide.current = {
            t: 0, duration: ZOOM_S, from: camera.position.clone(), to: away.add(toTarget),
            fromTarget: controls.target.clone(), toTarget: toTarget.clone(),
        };
        invalidate();
    }), [camera, invalidate]);

    useEffect(() => onRecenter(() => {
        glide.current = null;
        const controls = ref.current;
        camera.position.set(...home);
        const target = homeTarget || ORIGIN;
        if (controls) {
            controls.target.set(...target);
            controls.update();
        } else {
            camera.lookAt(...target);
        }
        invalidate();
    }), [camera, invalidate, home, homeTarget]);

    useFrame((_, delta) => {
        const controls = ref.current;
        if (!controls) return;
        const g = glide.current;
        if (g && controls.enabled) {
            g.t = Math.min(1, g.t + Math.min(delta, 0.1) / g.duration);
            const k = g.t * g.t * (3 - 2 * g.t);
            camera.position.lerpVectors(g.from, g.to, k);
            controls.target.lerpVectors(g.fromTarget, g.toTarget, k);
            controls.update();
            if (g.t >= 1) { glide.current = null; setCameraMoved(true); }
            invalidate();
        }
        const far = MathUtils.smoothstep(Math.log(camera.position.distanceTo(controls.target)), Math.log(25), Math.log(160));
        controls.zoomSpeed = zoomSpeed + (FAST_ZOOM - zoomSpeed) * far;
    });

    // A new view starts centred
    useEffect(() => () => setCameraMoved(false), []);

    // `target` only when the view had one: drei applies it on every render,
    // which would undo the crew's panning
    // Moved only when the camera changes during a gesture: a tap (to select a
    // boat) starts a gesture too, and the recenter itself changes the camera
    const gesture = useRef(false);
    return (
        <OrbitControls ref={ref} makeDefault {...(homeTarget ? { target: homeTarget } : {})}
            onStart={() => { gesture.current = true; glide.current = null; }}
            onChange={() => { if (gesture.current) setCameraMoved(true); }}
            onEnd={() => { gesture.current = false; }}
            {...props} />
    );
};

export default SceneControls;
