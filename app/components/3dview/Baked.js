import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { bake, part } from './batch';

/** The geometry baked from the parts `make` returns, made again when `deps` change */
export const useBaked = (make, deps) => {
    const geometry = useMemo(() => bake(make()), deps); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/use-memo
    useEffect(() => () => geometry.dispose(), [geometry]);
    return geometry;
};

/**
 * Small balls in one mesh: compass marks, slider marks.
 *
 * @param {{ position: number[], size: number, color: string|number, opacity: number }[]} dots
 * @param {number} [segments] - roundness of each ball
 */
export const Dots = ({ dots, segments = 8 }) => {
    const geometry = useBaked(() => {
        const balls = new Map();
        // The solid ones first: a see-through one never cuts into them
        return [...dots].sort((a, b) => b.opacity - a.opacity).map(({ position, size, color, opacity }) => {
            if (!balls.has(size)) balls.set(size, new THREE.SphereGeometry(size, segments, segments));
            return part(balls.get(size), { position, color, opacity });
        });
    }, [JSON.stringify(dots), segments]);
    return (
        <mesh geometry={geometry}>
            <meshBasicMaterial vertexColors transparent />
        </mesh>
    );
};
