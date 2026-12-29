import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import Line from '../../Line';
import useTheme from '../../../theme/useTheme';
import configService from '../../../settings/ConfigService';
import { useSignalKPath } from '../../../hooks/useSignalK';
import { part } from '../../batch';
import { useBaked } from '../../Baked';
import SailPlan, { boomAngleWithTraveller } from '../racer/SailPlan';
import DeckTrim, { jibCarSheave, mainCarSheave, trimLayout } from '../racer/DeckTrim';
import { chooseSails } from '../racer/rig';
import { CAT_RIG } from './rig';
import { buildCatParts, catDeckEdgeAt, catDeckHeightAt, catOutline } from './catGeometry';

const DARK = '#262c33';
// The thin parts are seen from both sides
const SOLID = ['hull', 'deck', 'roof', 'rig'];
const THIN = ['glass', 'stripes'];

/**
 * Procedural 14 m performance catamaran: same style, sail plan, telltales
 * and trim hardware as the racer, with a rudder per hull turning with the
 * helm and daggerboards seen through the water.
 */
const CatamaranBoat = ({ hullColor, alert = false, windData, trim, showSail = true }) => {
    const nodes = useMemo(() => buildCatParts(), []);
    const outlines = useMemo(() => catOutline(), []);
    const layout = useMemo(() => trimLayout(CAT_RIG, { edgeAt: catDeckEdgeAt, heightAt: catDeckHeightAt }), []);
    const { scene } = useTheme();

    const colors = useMemo(() => {
        const hull = hullColor || scene.ownHull;
        return { hull, deck: alert ? new THREE.Color(hull).multiplyScalar(0.8).getStyle() : scene.ownDeck, roof: hull, glass: DARK, stripes: DARK, rig: scene.rigging };
    }, [scene, hullColor, alert]);
    const bakedParts = (names) => names.map((name) => part(nodes[name].geometry, { color: colors[name] }));
    const solid = useBaked(() => bakedParts(SOLID), [nodes, colors]);
    const thin = useBaked(() => bakedParts(THIN), [nodes, colors]);

    const materials = useMemo(() => {
        const matte = (look) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...look });
        const out = {
            solid: matte({ vertexColors: true }),
            thin: matte({ vertexColors: true, side: THREE.DoubleSide }),
            net: matte({ color: DARK, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
            boom: matte({ color: scene.rigging }),
        };
        out.underwater = new THREE.MeshStandardMaterial({
            color: scene.vessel, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.45, depthWrite: false,
        });
        return out;
    }, [scene]);
    useEffect(() => () => Object.values(materials).forEach(m => m.dispose()), [materials]);

    const awa = windData?.awa ?? 0.6;
    const leeward = awa >= 0 ? -1 : 1;
    const mainCar = trim?.trimState?.mainCar ?? 0.5;
    const jibCar = trim?.trimState?.jibCar ?? 0.5;
    const travellerX = (mainCar - 0.5) * 2 * CAT_RIG.traveller.halfWidth;
    const boomAngle = boomAngleWithTraveller(awa, travellerX, CAT_RIG.mainsheetOnBoom) * leeward;
    const sails = useMemo(
        () => chooseSails(windData?.tws, windData?.twa, configService.get('sailPlanOverride')),
        [windData?.tws, windData?.twa]
    );
    const rudder = useSignalKPath('steering.rudderAngle', 0) || 0;
    const [gx, gy, gz] = CAT_RIG.gooseneck;

    return (
        <group>
            <mesh geometry={solid} material={materials.solid} />
            <mesh geometry={thin} material={materials.thin} />
            <mesh geometry={nodes.net.geometry} material={materials.net} />
            {outlines.map((points, i) => <Line key={i} points={points} color={scene.rigging} lineWidth={1.5} />)}
            <mesh geometry={nodes.boards.geometry} material={materials.underwater} renderOrder={1} />
            <group position={[gx, gy, gz]} rotation={[0, boomAngle, 0]}>
                <mesh geometry={nodes.boom.geometry} material={materials.boom} position={[-gx, -gy, -gz]} />
            </group>
            {/* A rudder per hull, trailing edge to starboard for + angles */}
            {['port', 'starboard'].map((side) => {
                const { pivot } = CAT_RIG.rudders[side];
                return (
                    <group key={side} position={pivot} rotation={[0, -rudder, 0]}>
                        <mesh geometry={nodes[`rudder_${side}`].geometry} material={materials.underwater} position={pivot.map(v => -v)} renderOrder={1} />
                    </group>
                );
            })}
            {showSail && (
                <SailPlan awa={awa} boomAngle={boomAngle} sails={sails} trim={trim} rig={CAT_RIG}
                    mainCarAt={mainCarSheave(mainCar, layout)} jibCarAt={jibCarSheave(leeward, jibCar, layout)} />
            )}
            <DeckTrim mainCar={mainCar} jibCar={jibCar} leeward={leeward} layout={layout} />
        </group>
    );
};

export default CatamaranBoat;
