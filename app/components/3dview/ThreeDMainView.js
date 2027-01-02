import { Canvas, useThree } from '@react-three/fiber';
import { getRenderProfile } from '../utils/RenderProfile';
import dynamic from 'next/dynamic';
import { patiently } from '../utils/patiently';
import { useOcearoContext } from '../context/OcearoContext';
import * as THREE from 'three';
import { useEffect, useState } from 'react';
import configService from '../settings/ConfigService';

// Basic UI components loaded synchronously
import ThreeDBoatToolbar from './ThreeDBoatToolbar';
import ThreeDBoatThanksIndicator from './ThreeDBoatThanksIndicator';
import SceneScaleControl, { DEFAULT_SCENE_SCALE } from './hud/SceneScaleControl';
import PanelSwitcher, { useHudPanels } from './hud/PanelSwitcher';
import ViewButtons from './hud/ViewButtons';
import PhoneHud from '../phone/PhoneHud';
import useCanvasStart from '../hooks/useCanvasStart';
import GlobeHud, { GlobeZoom, useGlobeActive, useGlobeLayers } from './hud/GlobeHud';

// Heavy 3D components loaded dynamically
const ThreeDBoatView = dynamic(() => patiently(() => import('./ThreeDBoatView')), { ssr: false });
const ThreeDParkAssistBoat = dynamic(() => patiently(() => import('./parkassist/ThreeDParkAssistBoat')), { ssr: false });
const ThreeDAnchoredBoat = dynamic(() => patiently(() => import('./anchored/ThreeDAnchoredBoat')), { ssr: false });

// Secondary UI components loaded dynamically
const ThreeDBoatSpeedIndicator = dynamic(() => patiently(() => import('./ThreeDBoatSpeedIndicator')));
const ThreeDBoatRudderIndicator = dynamic(() => patiently(() => import('./ThreeDBoatRudderIndicator')));
const ThreeDBoatTideLevelIndicator = dynamic(() => patiently(() => import('./ThreeDBoatTideLevelIndicator')));
const ThreeDBoatPositionDateIndicator = dynamic(() => patiently(() => import('./ThreeDBoatPositionDateIndicator')));
const ThreeDBoatSeaLevelIndicator = dynamic(() => patiently(() => import('./ThreeDBoatSeaLevelIndicator')));
const ThreeDBoatAttitudeIndicator = dynamic(() => patiently(() => import('./ThreeDBoatAttitudeIndicator')));
const InfoPanel = dynamic(() => patiently(() => import('./InfoPanel')));
const ModeHud = dynamic(() => patiently(() => import('./ModeHud')));
const AdvicePanel = dynamic(() => patiently(() => import('./AdvicePanel')));
const ParkingPanel = dynamic(() => patiently(() => import('./parkassist/ParkingPanel')));
const AnchorPanel = dynamic(() => patiently(() => import('./anchored/AnchorPanel')));
const ReplayBar = dynamic(() => patiently(() => import('../replay/ReplayBar')));
const MeteoBar = dynamic(() => patiently(() => import('./meteo/MeteoBar')));
const GiveWayBanner = dynamic(() => patiently(() => import('./hud/GiveWayBanner')));
import { useReplay } from '../replay/ReplayBar';
import useMediaQuery from '../hooks/useMediaQuery';
// Full-screen HUD panels (translucent, Tesla-style)
const DepthPanel = dynamic(() => patiently(() => import('./hud/DepthPanel')));
const TidePanel = dynamic(() => patiently(() => import('./hud/TidePanel')));
const WindPanel = dynamic(() => patiently(() => import('./hud/WindPanel')));
const SpeedPanel = dynamic(() => patiently(() => import('./hud/SpeedPanel')));
const SkyClock = dynamic(() => patiently(() => import('./hud/SkyClock')));
const SceneLegend = dynamic(() => patiently(() => import('./hud/SceneLegend')));

// Component to expose Three.js renderer and info for performance monitoring
const RendererExposer = () => {
  const { gl, scene } = useThree();
  
  useEffect(() => {
    // Expose the renderer to the window for performance monitoring
    if (window && gl) {
      window.__OCEARO_RENDERER = gl;
      
      // Setup info tracking interval
      const trackInfoInterval = setInterval(() => {
        if (gl && gl.info) {
          window.__OCEARO_RENDER_INFO = gl.info;
        }
      }, 1000);
      
      return () => {
        // Cleanup
        delete window.__OCEARO_RENDERER;
        delete window.__OCEARO_RENDER_INFO;
        clearInterval(trackInfoInterval);
      };
    }
  }, [gl, scene]);
  
  return null;
};

// Caps the frame rate: the canvas runs on demand and this asks for a frame at
// a fixed pace. Interactions (orbit controls) still request frames themselves.
const FrameLimiter = ({ fps }) => {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const timer = setInterval(() => invalidate(), 1000 / fps);
    return () => clearInterval(timer);
  }, [fps, invalidate]);
  return null;
};

// The full-screen corner cards, in the order a tap goes through them
const HUD_PANELS = { depth: DepthPanel, wind: WindPanel, speed: SpeedPanel, tide: TidePanel };
// A HUD block: taps reach it, though its containers let them through
const SOLID = 'pointer-events-auto';
const HUD_PANEL_DEFAULTS = { left: 'depth', right: 'tide' };

const ThreeDMainView = ({ active = true, fullscreen = false, phoneHud = false, onApps }) => {
    const [hudPanels, setHudPanel] = useHudPanels(HUD_PANEL_DEFAULTS);
    // Read once: changing it in settings takes effect on reload
    const [renderProfile] = useState(getRenderProfile);
    // CSS hook for the profile (globals.css drops the HUD backdrop blur on a Pi)
    useEffect(() => {
        document.documentElement.dataset.renderProfile = renderProfile.id;
    }, [renderProfile.id]);
    const limited = renderProfile.fps < 60;
    const { states, theme } = useOcearoContext(); // Access global context
    const replaying = useReplay().active;
    const [canvasBox, canvasKey] = useCanvasStart();
    // The tapped vessel: null, { kind: 'own' } or { kind: 'ais', mmsi }
    const [selection, setSelection] = useState(null);
    // World scale around the boat: the 3D components read it from the config
    // when they mount, so the scene is mounted again (key) when it changes
    const [sceneScale, setSceneScale] = useState(() => configService.get('aisLengthScalingFactor') || DEFAULT_SCENE_SCALE);
    const changeSceneScale = (scale) => {
        configService.set('aisLengthScalingFactor', scale);
        setSceneScale(scale);
    };
    const [showAttitudeIndicator] = useState(() => configService.get('showAttitudeIndicator') !== false);
    // 'minimal' (FSD-like: speed + four values per mode) or 'classic' gauges
    const [hudStyle] = useState(() => configService.get('hudStyle') || 'minimal');
    const classic = hudStyle === 'classic';
    // Full screen on a tablet or a computer has room for the detailed panels;
    // split view and phones (either way round) keep the compact gauges
    const roomy = useMediaQuery('(min-width: 1024px) and (min-height: 600px)');
    const rich = fullscreen && !classic && roomy;
    // Phone on its side: the HUD values fill the left edge down to the bar
    const short = useMediaQuery('(max-height: 500px)');
    // Zoomed out to the chart and the Earth
    const globe = useGlobeActive();
    const globeLayers = useGlobeLayers();
    const showAdvice = !globe && !states.anchorWatch && !states.parkingMode && !states.moored && !replaying;

    // The 3D chart and the sea are light by day only (the dark and night themes
    // draw them dark): flip the HUD overlay text to the light-theme palette then
    const isLightScene = theme === 'day' && (states.oceanMode === 'depth' || states.oceanMode === 'water');
    // Over the Earth and the black of space the text is white in every theme
    const sceneTone = globe && theme === 'day' ? 'space' : isLightScene ? 'light' : theme === 'dark' ? 'dark' : undefined;

    // Upright phone and split view: a column too narrow for anything to sit
    // beside anything else
    const stacked = !rich && !classic && !short;
    const hasLegend = !states.parkingMode && !globe;
    const [legendOpen, setLegendOpen] = useState(() => configService.get('sceneLegendOpen') === true);
    const toggleLegend = () => {
        configService.set('sceneLegendOpen', !legendOpen);
        setLegendOpen(!legendOpen);
    };
    // A narrow column shows the vessel's card or the legend instead of the gauges
    const coveredCorners = stacked && (selection || (hasLegend && legendOpen));
    const card = selection && <InfoPanel content={selection} onClose={() => setSelection(null)} />;
    const showMeteo = globe ? globeLayers.wind || globeLayers.rain : states.showWind || states.showCurrent;

    const forecast = showMeteo && (
        <div data-hud-solid className={`${rich ? 'w-[19rem]' : 'w-full max-w-[30rem]'} ${SOLID}`}>
            <MeteoBar compact={short || stacked} narrow={rich} wind={globe ? !!globeLayers.wind : !!states.showWind} current={!globe && !!states.showCurrent} />
        </div>
    );

    // What we must do first, then the forecast hour and its legends. A large
    // screen has them over the tide, out of the way of the boat
    const notices = (
        <div className={`flex flex-col items-center gap-2 min-w-0 ${stacked ? 'shrink-0' : 'flex-1'}`}>
            {/* We must keep clear: unmistakable banner (the hull turns the same colour) */}
            {!replaying && <div className={`empty:hidden max-w-full ${SOLID}`} data-hud-solid><GiveWayBanner /></div>}
            {!rich && forecast}
        </div>
    );

    // Globe, replay, harbour or course advice: bottom centre
    const messages = (
        <>
            {globe && <GlobeHud />}
            <div className="empty:hidden shrink-0 max-w-full"><ReplayBar /></div>
            {states.parkingMode && <div className={`empty:hidden shrink-0 max-w-full ${rich || classic ? '' : 'tesla-card !p-3 !rounded-2xl'}`}><ParkingPanel /></div>}
            {states.anchorWatch && !globe && !replaying && <div className={`empty:hidden shrink-0 max-w-full ${rich || classic ? '' : 'tesla-card !p-3 !rounded-2xl'}`}><AnchorPanel /></div>}
            {showAdvice && <div className="empty:hidden shrink-0 max-w-full"><AdvicePanel /></div>}
            {classic && !states.anchorWatch && <ThreeDBoatRudderIndicator />}
        </>
    );

    const gauges = {
        depth: <div className={SOLID} data-hud-solid><ThreeDBoatSeaLevelIndicator /></div>,
        tide: <div className={SOLID} data-hud-solid><ThreeDBoatTideLevelIndicator /></div>,
    };
    // One card per corner, changed with a tap (depth, wind, speed, tide), or
    // the vertical gauges where these cards have no room
    const panel = (side) => (
        <div className={SOLID} data-hud-solid>
            <PanelSwitcher side={side} panels={HUD_PANELS} defaults={HUD_PANEL_DEFAULTS} shown={hudPanels} onChange={setHudPanel} />
        </div>
    );
    const corners = rich ? { left: panel('left'), right: <div className="flex flex-col items-end gap-2">{forecast}{panel('right')}</div> } : { left: gauges.depth, right: gauges.tide };

    return (
        <div className="w-full h-full relative overflow-hidden" data-scene={sceneTone} data-globe={globe || undefined}>

            {/* The HUD is one flow, not a pile of absolute boxes: every block takes
                its own room, so none can cover another whatever the screen size,
                the layers on and the length of a translation. The containers let
                the taps through to the scene; `data-hud-solid` marks what the
                labels of the scene must keep clear of. */}
            {phoneHud ? (
                <PhoneHud onApps={onApps} card={card} replaying={replaying} showMeteo={showMeteo} showAdvice={showAdvice}
                    sceneScale={sceneScale} onSceneScale={changeSceneScale} />
            ) : <div className="absolute inset-0 z-20 flex flex-col gap-1 p-2 pointer-events-none">
                {/* Above the rest: its menus (layers) open over the values */}
                <div className={`relative z-40 flex items-center justify-between shrink-0 ${SOLID}`} data-hud-solid>
                    <ThreeDBoatToolbar />
                    {/* Phones: the toolbar takes the whole width */}
                    <div className="hidden sm:flex items-center space-x-4 min-w-0 shrink-0">
                        {/* Split view: only the time, sun and UV need the full width */}
                        <SkyClock compact={!fullscreen} />
                        <ThreeDBoatThanksIndicator />
                    </div>
                </div>

                {/* Upright phone and split view: the notices have a row of their own */}
                {stacked && notices}

                <div className="flex-1 min-h-0 flex gap-3">
                    <div className="flex flex-col min-h-0 max-h-full shrink-0 overflow-hidden">
                        <div className={SOLID} data-hud-solid>
                            {states.anchorWatch ? <ThreeDBoatPositionDateIndicator /> : <ThreeDBoatSpeedIndicator />}
                            {!classic && <ModeHud omitDepth maxItems={rich ? 4 : 3} />}
                        </div>
                        {hasLegend && !(stacked && legendOpen) && (
                            <div className={`mt-2 min-h-0 flex flex-col items-start ${SOLID}`} data-hud-solid>
                                <SceneLegend open={legendOpen} onToggle={toggleLegend} />
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0 min-h-0 flex flex-col">
                        <div className="flex-1 min-h-0 flex justify-end items-start gap-3">
                            {!stacked && notices}
                            {/* Tapped vessel: beside the view buttons */}
                            {selection && !stacked && !short && (
                                <div data-hud-solid className={`hud-stack w-96 min-w-0 max-h-full flex flex-col ${SOLID}`}>{card}</div>
                            )}
                            {classic && showAttitudeIndicator && <div className={SOLID} data-hud-solid><ThreeDBoatAttitudeIndicator /></div>}
                            {/* Phones: no room over the boat, but the globe needs its way back */}
                            <div className={`shrink-0 max-h-full overflow-hidden gap-2 ${short ? 'flex-row-reverse items-start' : 'flex-col items-end'} ${globe ? 'flex' : 'hidden sm:flex'} ${SOLID}`} data-hud-solid>
                                {globe ? <GlobeZoom /> : <SceneScaleControl value={sceneScale} onChange={changeSceneScale} />}
                                <ViewButtons row={short} canPlace={!states.parkingMode && !states.anchorWatch} />
                            </div>
                        </div>
                        {/* Phone on its side: the values fill the left edge, the
                            rest of the bottom belongs to the messages and gauges */}
                        {short && (
                            <div className="shrink-0 flex items-end justify-end gap-2">
                                <div data-hud-solid className={`hud-stack flex-1 min-w-0 flex flex-col items-center gap-2 max-h-[11rem] ${SOLID}`}>
                                    {selection ? card : messages}
                                </div>
                                {gauges.depth}
                                {gauges.tide}
                            </div>
                        )}
                    </div>
                </div>

                {!short && (
                    // `@container`: the messages sit between the two corners where the
                    // pane is wide enough, under them otherwise
                    <div className="shrink-0 max-h-[60%] min-h-0 flex flex-col gap-2 @container">
                        {stacked && (selection || (hasLegend && legendOpen)) && (
                            <div data-hud-solid className={`hud-stack min-h-0 flex flex-col ${SOLID}`}>
                                {selection ? card : <SceneLegend wide open onToggle={toggleLegend} />}
                            </div>
                        )}
                        <div className="shrink-0 flex flex-wrap items-end justify-between gap-2">
                            {!coveredCorners && corners.left}
                            <div data-hud-solid className={`hud-stack order-last w-full flex flex-col items-center gap-2 ${coveredCorners ? '' : '@[30rem]:order-none @[30rem]:w-0 @[30rem]:flex-1'} min-w-0 ${SOLID}`}>
                                {messages}
                            </div>
                            {!coveredCorners && corners.right}
                        </div>
                    </div>
                )}
            </div>}

            {/* Under the values (z-20 and above), over the canvas */}
            <div className="hud-scrim absolute inset-0 z-10 pointer-events-none" />

            {/* 3D Canvas — always visible; chart/meteo rendered as 3D planes inside the scene */}
            <div ref={canvasBox} className="absolute left-1/2 transform -translate-x-1/2 w-full h-full">
                <Canvas
                key={canvasKey}
                style={{ width: '100%', height: '100%' }}
                shadows={false}
                frameloop={active ? (limited ? 'demand' : 'always') : 'never'}
                dpr={renderProfile.dpr}
                performance={{ min: 0.5 }}
                gl={{
                    antialias: renderProfile.antialias,
                    powerPreference: 'low-power',
                    physicallyCorrectLights: false,
                    toneMapping: THREE.NoToneMapping,
                    toneMappingExposure: 1,
                    shadowMap: { enabled: false },
                    precision: 'lowp'
                }}>
                    <RendererExposer />
                    {active && limited && <FrameLimiter fps={renderProfile.fps} />}
                    {states.parkingMode ? (
                        <ThreeDParkAssistBoat key={sceneScale} onUpdateInfoPanel={setSelection} />
                    ) : states.anchorWatch ? (
                        <ThreeDAnchoredBoat key={sceneScale} onUpdateInfoPanel={setSelection} />
                    ) : (
                        <ThreeDBoatView key={sceneScale} onUpdateInfoPanel={setSelection} selection={selection} />
                    )}
                </Canvas>
            </div>

        </div>
    );
};

export default ThreeDMainView;
