import React, { Suspense, useEffect, useRef, useMemo, useState } from 'react';
import { PerspectiveCamera, Html } from '@react-three/drei';
import SceneControls from './SceneControls';
import WaypointPicker from './WaypointPicker';

// Home camera, where the recenter button brings the view back
const HOME = [0, 5, 20];
import SailBoat3D from './SailBoat3D';
import GlobeLayer from './globe/GlobeLayer';
import Ocean3D from './ocean/Ocean3D';
import MapPlane3D from './ocean/MapPlane3D';
import AISView from './ais/AISView';
import Seamarks3D from './seamarks/Seamarks3D';
import ThreeDCompassView from './ThreeDCompassView';
import LayLines3D from './compass/LayLines3D';
import { useOcearoContext } from '../context/OcearoContext';
import PolarProjection from './polar/Polar3D';
import FsdOcean, { SkyDome } from './ocean/FsdOcean';
import WindLayer3D from './meteo/WindLayer3D';
import CurrentMarkers3D from './meteo/CurrentMarkers3D';
import Seabed3D from './ocean/Seabed3D';
import MobMarker3D from '../mob/MobMarker3D';
import { useReplay } from '../replay/ReplayBar';
import SceneSetup from './SceneSetup';
import { ownBoatScale } from './boatScale';
import { DEFAULT_SCENE_SCALE } from './hud/SceneScaleControl';
import DepthRange from './DepthRange';
import useTheme from '../theme/useTheme';
import SeaGround from './fsd/SeaGround';
import RouteRibbon from './fsd/RouteRibbon';
import PerformanceWake from './fsd/PerformanceWake';
import GhostBoat from './fsd/GhostBoat';
import AdvicePath3D from './fsd/AdvicePath3D';
import PolarTargets3D from './compass/PolarTargets3D';
import configService from '../settings/ConfigService';
import useSailTrim from '../hooks/useSailTrim';
import { updateSailTrim } from './sail/SailTrimUtils';
import SailTrimSliders from './sail/SailTrimSliders';
import i18n from '../../i18n/i18n';

const ThreeDBoatView = ({ onUpdateInfoPanel, selection = null }) => {
    const { states } = useOcearoContext(); // Application state from context
    const { scene, id: themeId } = useTheme();
    const [boatScale] = useState(ownBoatScale);
    // Smaller, she sits lower: her waterline stays on the water (0.3 under her origin)
    const waterline = -0.3 * (1 - boatScale / DEFAULT_SCENE_SCALE);
    const isCompassLayerVisible = true; // Compass visibility
    const sailBoatRef = useRef();
    // The boat scene, no longer drawn once the globe covers it
    const localRef = useRef();
    // Meteo: the camera pulls far out over the wind field
    const far = states.showWind ? 60000 : 6000;
    // On since the start: the usual view; switched on now: the view climbs to it
    const [polarAtStart] = useState(states.showPolar);
    const [polarSeen, setPolarSeen] = useState(false);
    useEffect(() => { if (!states.showPolar) setPolarSeen(true); }, [states.showPolar]); // eslint-disable-line react-hooks/set-state-in-effect
    const replaying = useReplay().active;
    const showAxes = configService.get('debugShowAxes');

    const sailTrim = useSailTrim();

    const sailTrimData = useMemo(() => {
        const computed = updateSailTrim({
            tws: sailTrim.windData.tws,
            twa: sailTrim.windData.twa,
            awa: sailTrim.windData.awa,
            mainCar: sailTrim.trimState.mainCar,
            jibCar: sailTrim.trimState.jibCar,
            tension: sailTrim.trimState.tension,
        });
        return { ...computed, trimState: sailTrim.trimState, windData: sailTrim.windData };
    }, [sailTrim.windData, sailTrim.trimState]);


    return (
        <Suspense fallback={<Html>{i18n.t('common.loading')}</Html>}>
            {/* PerspectiveCamera */}
            <PerspectiveCamera
                makeDefault
                fov={60}
                near={5}
                far={far}
                position={HOME}
            />
            <DepthRange />
            {/* Orbit controls */}
            <SceneControls
                home={HOME}
                enableZoom={true}
                enableRotate={true}
                maxPolarAngle={Math.PI / 2}
                minPolarAngle={Math.PI / 4}
                enableDamping={false}
                zoomSpeed={0.5}
                rotateSpeed={0.5}
            />

            {/* Background, fog and lights; the realistic ocean draws its own sky */}
            <SceneSetup backdrop={states.oceanMode === 'black' || states.oceanMode === 'water'} fogNear={600} fogFar={4200}
                fogColor={states.oceanMode === 'water' ? scene.skyHorizon : undefined} />

            {/* Zoomed out: the chart, then the whole Earth */}
            <GlobeLayer localRef={localRef} y={-3.2} far={far} selection={selection} onSelect={onUpdateInfoPanel} />

            <group ref={localRef} position={[0, -3, 0]}>
                {/* What loads a model or a font waits on its own (Suspense): a slow
                    label must not take the boat off the screen */}
                {/* Sailboat — the map plane (-0.1) sits 0.2 above the water
                    plane (-0.3), so lift the hull by the same amount in map
                    modes or it floats visibly below the chart surface */}
                <SailBoat3D
                    position={[0, waterline + (states.oceanMode === 'depth' ? 0.2 : 0), 0]}
                    scale={boatScale}
                    ref={sailBoatRef} 
                    showSail={true} 
                    onUpdateInfoPanel={onUpdateInfoPanel}
                    sailTrimData={sailTrimData}
                    heave={states.oceanMode === 'water'}
                />

                {/* Boat sailing at the polar speed: ahead of us = we are under the polar */}
                {configService.get('showGhostBoat') !== false && (
                    <Suspense fallback={null}><GhostBoat scale={boatScale} /></Suspense>
                )}

                {/* Base: the sea, the plain grid, or the 3D chart */}
                {/* Water: FSD faceted sea and gradient sky */}
                {states.oceanMode === 'water' && <FsdOcean />}
                {/* 3D chart: seabed relief coloured by depth, the chart laid over it in transparency */}
                {states.oceanMode === 'depth' && (
                    <>
                        <SkyDome />
                        <Ocean3D lite sky={false} horizon={scene.skyHorizon} liteColor={themeId === 'day' ? 0xb4cbd1 : scene.sea}
                            fogDensity={states.showWind ? 0.00003 : undefined} water={false} />
                        <Seabed3D current={!!states.showCurrent} />
                        <MapPlane3D mode="chart" opacity={0.2} />
                    </>
                )}
                {/* Wind layer: the air as a moving mass, just above the waves over the sea */}
                {states.showWind && (
                    states.oceanMode === 'water' ? <WindLayer3D sheet={false} y={1.1} />
                        : <WindLayer3D y={states.oceanMode === 'black' ? -0.25 : 0.05} />
                )}

                {/* Current: the moving water over the sea and the grid (the 3D
                    chart colours the water column too, in Seabed3D) */}
                {states.showCurrent && states.oceanMode !== 'depth' && (
                    <CurrentMarkers3D y={states.oceanMode === 'water' ? 0.6 : -0.25} />
                )}

                {/* FSD view: neutral ground with a sea-anchored grid */}
                {states.oceanMode === 'black' && <SeaGround />}

                {/* Planned route to the next waypoint */}
                <RouteRibbon />
                <WaypointPicker y={states.oceanMode === 'depth' ? -0.1 : -0.3} />

                {/* Wake coloured by the share of the polar reached */}
                <PerformanceWake />

                {/* Laylines */}
                {states.showLaylines3D && <LayLines3D y={states.oceanMode === 'water' ? 1 : 0.2} />}

                {/* Suggested course change (avoidance or VMG), advisory only */}
                <AdvicePath3D />

                {/* Where we will be in 5 to 20 minutes, laid on the sea */}
                {states.showPolar && <PolarProjection y={states.oceanMode === 'water' ? 0.9 : 0.12} climb={!polarAtStart || polarSeen} />}

                {/* AIS Boats */}
                {/* Person overboard: drop point, drift and estimated position */}
                <MobMarker3D />

                {/* Buoys and beacons (OpenSeaMap), on the water */}
                {states.showSeamarks && <Suspense fallback={null}><Seamarks3D waterLevel={-0.3} /></Suspense>}

                {/* Live AIS makes no sense around a replayed voyage */}
                {states.ais && !replaying && (
                    <Suspense fallback={null}>
                        <AISView onUpdateInfoPanel={onUpdateInfoPanel} selectedMmsi={selection?.kind === 'ais' ? selection.mmsi : null} />
                    </Suspense>
                )}

                {/* Compass */}
                <Suspense fallback={null}>
                    <ThreeDCompassView visible={isCompassLayerVisible} />
                    <PolarTargets3D />
                </Suspense>

                {/* Sail trim car indicators at compass level (also on deck for the racer) */}
                {configService.get('showSailTrimSliders') !== false && <Suspense fallback={null}><SailTrimSliders /></Suspense>}
            </group>

            {/* Debug 3D axes */}
            {showAxes && <axesHelper args={[100]} />}
        </Suspense>
    );
};

export default ThreeDBoatView;
