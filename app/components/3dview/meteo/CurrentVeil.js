import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import configService from '../../settings/ConfigService';
import { SCENE_SCALE } from '../../utils/sceneScale';
import useTheme from '../../theme/useTheme';
import useGroundMotion from '../fsd/useGroundMotion';
import { colorMapTexture } from './colorMaps';
import { useFieldTexture } from './fieldVolume';
import { sampleWind } from './windField';
import { DEFAULT_CURRENT_MAP } from './useCurrentField';
import FlowVeil from './FlowVeil';

const RANGE = 4;    // m/s stored in the field texture
const R = 6371000;
// Water flows in broad skeins, slowly: one sheet, sped up so it shows
const SHEETS = [{ z: 0, opacity: 1.2, rate: 1, thread: 4, mass: 0.16 }];
const HASTE = 8;
const LIGHT = { day: '#ffffff', dark: '#d8f0f5', night: '#ff9a80' };

/**
 * The surface of the water moving with the current, in the colours of the
 * current scale. In a north-up frame with the boat at its origin.
 */
const CurrentVeil = ({ field, hour, top, lat, lon, z = 0, mass = true }) => {
    const { id: themeId } = useTheme();
    const { step } = useGroundMotion();
    const scale = SCENE_SCALE;
    const mapName = configService.get('currentColorMap') || DEFAULT_CURRENT_MAP;
    const map = useMemo(() => colorMapTexture(mapName), [mapName]);
    useEffect(() => () => map.dispose(), [map]);
    const fieldTexture = useFieldTexture(field, hour, RANGE);
    const sheets = useMemo(() => (mass ? SHEETS : [{ ...SHEETS[0], mass: 0 }]), [mass]);

    const boat = useRef({ east: 0, north: 0 });
    useEffect(() => {
        if (!field || !Number.isFinite(lat)) return;
        boat.current = {
            east: (lon - field.origin.lon) * Math.PI / 180 * R * Math.cos(field.origin.lat * Math.PI / 180),
            north: (lat - field.origin.lat) * Math.PI / 180 * R,
        };
    }, [field, lat, lon]);
    const sample = useCallback(() => ({ ...sampleWind(field, boat.current.east, boat.current.north, hour), ...boat.current }), [field, hour]);

    if (!field) return null;
    return (
        <group position={[0, 0, z]}>
            <FlowVeil fieldTexture={fieldTexture} map={map} half={field.half} range={RANGE} maxSpeed={top} sample={sample} step={step}
                sheets={sheets} scale={scale} light={LIGHT[themeId] ?? LIGHT.dark} tint={0.55} haste={HASTE} renderOrder={2} />
        </group>
    );
};

export default CurrentVeil;
