import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import configService from '../../settings/ConfigService';
import { colorMapTexture } from '../meteo/colorMaps';
import FlowMarkers from '../meteo/FlowMarkers';
import { uncrowd } from './gridSample';
import CurrentVeil from '../meteo/CurrentVeil';
import { sameMarkers, onScreenTest } from '../meteo/markerLattice';
import { useCurrentField, currentMarkers, DEFAULT_CURRENT_MAP, CURRENT_ARROW_WIDTH } from '../meteo/useCurrentField';
import { useFieldTexture, FIELD_GLSL } from '../meteo/fieldVolume';

export { DEFAULT_CURRENT_MAP };
const CURRENT_RANGE = 4; // m/s stored in the field texture
const MIN_ARROW_DEPTH = 1.5; // metres of water

/** Water depth (m) at a point of the seabed mesh (local x, y), bilinear; NaN outside */
const depthAt = (geometry, x, y) => {
    const { width, widthSegments: n } = geometry.parameters;
    const fx = (uncrowd(x / (width / 2)) + 1) / 2 * n;
    const fy = (1 - uncrowd(y / (width / 2))) / 2 * n;
    if (fx < 0 || fy < 0 || fx >= n || fy >= n) return NaN;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const a = fx - i;
    const b = fy - j;
    const d = geometry.attributes.aDepth.array;
    const at = (ii, jj) => d[jj * (n + 1) + ii];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
};

const vertexShader = `
    attribute float aDepth;
    attribute vec2 aGround;
    varying float vDepth;
    varying vec2 vGround;
    varying vec3 vLocal;
    varying vec3 vWorld;
    void main() {
        vDepth = aDepth;
        vGround = aGround;
        vLocal = position;
        // Same expression as the seabed's: the same depth, no fighting
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`;

const fragmentShader = `
    uniform vec3 uCam;          // camera in the mesh frame (x east, y north, z up)
    uniform float uScale;       // scene units per metre
    uniform float uMax;         // speed at the top of the colour map, m/s
    uniform float uOpacity;     // opacity of a deep column
    uniform float uDepthScale;  // metres of water for ~63 % of it
    uniform sampler2D uMap;
    varying float vDepth;
    varying vec2 vGround;
    varying vec3 vLocal;
    varying vec3 vWorld;
    ${FIELD_GLSL}

    void main() {
        if (vDepth <= 0.05) discard;
        // Water the view ray crosses from the surface down to this point of
        // the bottom, counted up to twice the depth: grazing rays cross
        // hundreds of metres, and the far seabed would vanish under the colour
        vec3 P = vLocal;
        vec3 C = uCam;
        vec3 E = C.z > 0.0 ? C + (P - C) * (C.z / (C.z - P.z)) : C;
        float L = min(length(P - E) / uScale, vDepth * 2.0);
        // Surface current; the column's mean is ~7/8 of it (1/7 power law)
        vec2 flow = flowAt(vGround);
        float t = clamp(length(flow) * 0.875 / uMax, 0.0, 1.0);
        vec3 col = texture2D(uMap, vec2(t, 0.5)).rgb;
        // Slack water stays light: the tint thickens with the speed too. The
        // surface above it carries the movement (CurrentVeil)
        float alpha = uOpacity * (1.0 - exp(-L / uDepthScale)) * mix(0.2, 1.0, t);
        alpha *= fieldMask(vGround) * (1.0 - smoothstep(1500.0, 2100.0, length(vWorld.xz)));
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        #include <colorspace_fragment>
    }
`;

/**
 * The water column between the surface and the seabed, coloured by the
 * current (Grid Viewer's colour maps): drawn on the seabed mesh, each pixel
 * is as opaque as the water the view ray crosses down to the bottom, so the
 * shallows stay light over the relief and the deep channels take the full
 * colour. The surface above flows with the stream, and a few arrows drawn the
 * way chart plotters draw tidal streams give its direction, its speed in
 * knots and whether it is building or easing. Over the translucent chart,
 * so the colours keep their strength.
 *
 * @param {THREE.BufferGeometry} geometry - the seabed mesh (aDepth, aGround)
 * @param {React.RefObject<{x: number, z: number}>} drift - how far the mesh has slid past the boat
 */
const CurrentVolume = ({ geometry, drift }) => {
    const { field, hour, top, lat, lon } = useCurrentField();
    const scale = configService.get('aisLengthScalingFactor') || 0.7;
    const mapName = configService.get('currentColorMap') || DEFAULT_CURRENT_MAP;

    const fieldTexture = useFieldTexture(field, hour, CURRENT_RANGE);
    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uCam: { value: new THREE.Vector3() },
            uScale: { value: scale },
            uMax: { value: 1 },
            uOpacity: { value: Number(configService.get('currentOpacity')) || 0.6 },
            uDepthScale: { value: 8 },
            uMap: { value: null },
            uField: { value: null },
            uFieldHalf: { value: 1 },
            uFieldRange: { value: CURRENT_RANGE },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
    }), [scale]);
    useEffect(() => () => material.dispose(), [material]);
    const mapTexture = useMemo(() => colorMapTexture(mapName), [mapName]);
    useEffect(() => () => mapTexture.dispose(), [mapTexture]);
    useEffect(() => {
        const u = material.uniforms;
        u.uMap.value = mapTexture; // eslint-disable-line react-hooks/immutability
        u.uField.value = fieldTexture;
        u.uFieldHalf.value = field?.half ?? 1;
        u.uMax.value = top;
    }, [material, mapTexture, fieldTexture, field, top]);

    const meshRef = useRef();
    const ground = useRef();
    const cam = useMemo(() => new THREE.Vector3(), []);
    const [markers, setMarkers] = useState([]);
    const tick = useRef(1);
    useFrame(({ camera, gl }, delta) => {
        const mesh = meshRef.current;
        if (!mesh) return;
        ground.current.position.set(drift.current.x, 0, drift.current.z);
        mesh.updateWorldMatrix(true, false);
        const camLocal = mesh.worldToLocal(cam.copy(camera.position));
        material.uniforms.uCam.value.copy(camLocal);

        // Markers fixed to the ground, about evenly spread on screen,
        // refreshed once a second
        tick.current += delta;
        if (tick.current < 1 || !field) return;
        tick.current = 0;
        const p = geometry.attributes.position;
        const g = geometry.attributes.aGround;
        // Ground metres of the mesh's origin (the boat when it was built)
        const refE = g.getX(0) - p.getX(0) / scale;
        const refN = g.getY(0) - p.getY(0) / scale;
        const next = currentMarkers({
            field, hour, top, mapName, refE, refN, scale, radius: 1450, z: 0.3,
            onScreen: onScreenTest(meshRef.current, camera, gl.domElement),
            cx: refE + camLocal.x / scale, cy: refN + camLocal.y / scale, heightM: Math.max(5, camLocal.z / scale),
            isWater: (x, y) => depthAt(geometry, x, y) > MIN_ARROW_DEPTH,
        });
        setMarkers((prev) => (sameMarkers(prev, next) ? prev : next));
    });

    if (!field) return null;
    return (
        <>
            <group ref={ground}>
                <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} geometry={geometry} material={material} renderOrder={2} />
                {/* Same frame as the mesh: x east, y north, z up */}
                <group rotation={[-Math.PI / 2, 0, 0]}>
                    <FlowMarkers items={markers} width={CURRENT_ARROW_WIDTH} screen={1} />
                </group>
            </group>
            {/* The surface follows the boat and slides by itself */}
            <group rotation={[-Math.PI / 2, 0, 0]}>
                <CurrentVeil field={field} hour={hour} top={top} lat={lat} lon={lon} z={0.12} mass={false} />
            </group>
        </>
    );
};

export default CurrentVolume;
