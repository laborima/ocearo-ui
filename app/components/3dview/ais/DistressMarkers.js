import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import useTheme from '../../theme/useTheme';
import { beaconKind, distressBeacons } from '../../alarms/alarmLogic';

const PULSE_S = 1.6;
const PULSE_RADIUS = 14;

const Marker = ({ x, z, color, background, label, range }) => {
    const pulse = useRef(null);
    useFrame(({ clock }) => {
        if (!pulse.current) return;
        const phase = (clock.elapsedTime % PULSE_S) / PULSE_S;
        pulse.current.scale.setScalar(1 + phase * PULSE_RADIUS);
        pulse.current.material.opacity = 0.9 * (1 - phase);
    });
    // The label keeps a readable size out to the edge of the view
    const size = Math.max(1.8, Math.hypot(x, z) * 0.025);
    return (
        <group position={[x, 0.3, z]}>
            <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.85, 1, 48]} />
                <meshBasicMaterial color={color} transparent depthWrite={false} />
            </mesh>
            {/* The chart symbol of an AIS-SART: a circle with a cross */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[size * 1.5, size * 1.75, 48]} />
                <meshBasicMaterial color={color} depthWrite={false} />
            </mesh>
            {[Math.PI / 4, -Math.PI / 4].map((angle) => (
                <mesh key={angle} rotation={[-Math.PI / 2, 0, angle]}>
                    <planeGeometry args={[size * 3, size * 0.25]} />
                    <meshBasicMaterial color={color} depthWrite={false} />
                </mesh>
            ))}
            <Billboard position={[0, size * 2.2, 0]}>
                <Text fontSize={size} color={color} anchorX="center" anchorY="bottom"
                    font="fonts/Roboto-Bold.ttf" outlineWidth={size * 0.08} outlineColor={background}>
                    {`${label} · ${Math.round(range)} m`}
                </Text>
            </Billboard>
        </group>
    );
};

/** Distress beacons in the north-up AIS layer, in place of a boat */
const DistressMarkers = ({ targets }) => {
    const { t } = useTranslation();
    const { scene } = useTheme();
    // Targets are mutated in place by the AIS store: copy what we draw
    const beacons = useMemo(() => distressBeacons(targets)
        .filter(({ target }) => target.visible)
        .map(({ key, test, target }) => ({ key, test, mmsi: target.mmsi, x: target.sceneX, z: target.sceneZ, range: target.distanceMeters })), [targets]);

    return beacons.map(({ key, test, mmsi, x, z, range }) => (
        <Marker key={key} x={x} z={z} range={range} background={scene.background}
            color={test ? scene.vessel : scene.vesselDanger}
            label={test ? `${t(`distress.${beaconKind(mmsi)}`)} (${t('distress.test')})` : t(`distress.${beaconKind(mmsi)}`)} />
    ));
};

export default DistressMarkers;
