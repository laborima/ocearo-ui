'use client';
import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { patiently } from '../utils/patiently';
import { useTranslation } from 'react-i18next';
import { faCloudRain, faCompress, faEarthEurope, faExpand, faLayerGroup, faMinus, faPlus, faRoute, faSailboat, faTh, faWind } from '@fortawesome/free-solid-svg-icons';
import configService from '../settings/ConfigService';
import { useOcearoContext } from '../context/OcearoContext';
import { useSignalKPaths } from '../hooks/useSignalK';
import useMediaQuery from '../hooks/useMediaQuery';
import useCourseAdvice from '../hooks/useCourseAdvice';
import useTideCurve, { tideNow } from '../hooks/useTideCurve';
import { convertDepthUnit, convertDistanceUnit, getDepthUnitLabel, formatTideHeight, getTideUnitLabel, getDistanceUnitLabel } from '../utils/UnitConversions';
import { canFullscreen, isInstalled, toggleFullscreen, useFullscreen } from '../utils/fullscreen';
import MobButton from '../mob/MobButton';
import ThreeDBoatSpeedIndicator from '../3dview/ThreeDBoatSpeedIndicator';
import { useHudItems } from '../3dview/ModeHud';
import useWrites from '../3dview/useTextDetail';
import { useSceneControls } from '../3dview/ThreeDBoatToolbar';
import ViewButtons from '../3dview/hud/ViewButtons';
import { ATTRIBUTION } from '../3dview/globe/globeSources';
import { useGlobe, useGlobeLayers, useToggleGlobeLayer } from '../3dview/hud/GlobeHud';
import { requestGlobe } from '../3dview/hud/viewStore';
import { formatAdvice } from '../3dview/fsd/adviceText';
import { ForecastChip, ForecastStrip } from './PhoneForecast';
import { Chip, IconButton } from './PhoneParts';
import { InstallSteps, LayersMenu, ModeMenu } from './PhoneMenus';

const AdvicePanel = dynamic(() => patiently(() => import('../3dview/AdvicePanel')));
const ParkingPanel = dynamic(() => patiently(() => import('../3dview/parkassist/ParkingPanel')));
const AnchorPanel = dynamic(() => patiently(() => import('../3dview/anchored/AnchorPanel')));
const ReplayBar = dynamic(() => patiently(() => import('../replay/ReplayBar')));
const SceneLegend = dynamic(() => patiently(() => import('../3dview/hud/SceneLegend')));
const DepthPanel = dynamic(() => patiently(() => import('../3dview/hud/DepthPanel')));
const TidePanel = dynamic(() => patiently(() => import('../3dview/hud/TidePanel')));

const SHALLOW_M = 3;
const ZOOM_STEP = 2.2;
const DEPTH_PATHS = ['environment.depth.belowKeel', 'environment.depth.belowTransducer', 'environment.depth.belowSurface'];
const GLOBE_LAYERS = [['wind', faWind], ['rain', faCloudRain], ['voyages', faRoute]];
const SOLID = 'pointer-events-auto';
// The scene runs under the notch and the home indicator, the values keep clear of them
const SAFE = 'top-[env(safe-area-inset-top)] right-[env(safe-area-inset-right)] bottom-[env(safe-area-inset-bottom)] left-[env(safe-area-inset-left)]';

// Room is short: a name of one word where the mode has a longer one
const SHORT = { tws: 'hud.wind', awa: 'phone.apparent' };

/** Speed, then the values of the mode */
const Values = () => {
    const { t } = useTranslation();
    const items = useHudItems().filter((item) => item.id !== 'depth').slice(0, 3);
    return (
        <div data-hud-solid className={`${SOLID} self-start flex flex-col items-start gap-1.5`}>
            <ThreeDBoatSpeedIndicator inline />
            <dl className="hud-halo grid grid-cols-[auto_auto] gap-x-2 items-baseline select-none tabular-nums">
                {items.map(({ id, label, value, unit, warn }) => (
                    <React.Fragment key={label}>
                        <dt className="text-caption text-hud-secondary">{SHORT[id] ? t(SHORT[id]) : label}</dt>
                        <dd className={`text-lg leading-6 font-semibold ${warn ? 'text-oRed' : 'text-hud-main'}`}>
                            {value}{unit && <span className="ml-1 text-caption font-normal text-hud-secondary">{unit}</span>}
                        </dd>
                    </React.Fragment>
                ))}
            </dl>
        </div>
    );
};

const DepthChip = ({ onClick }) => {
    const { t } = useTranslation();
    const v = useSignalKPaths(DEPTH_PATHS);
    const depth = DEPTH_PATHS.map((path) => v[path]).find(Number.isFinite);
    if (depth === undefined) return null;
    return <Chip label={t('hud.depth')} value={`${Number(convertDepthUnit(depth)).toFixed(1)} ${getDepthUnitLabel()}`} warn={depth < SHALLOW_M} onClick={onClick} />;
};

const TideChip = ({ onClick }) => {
    const { t } = useTranslation();
    const curve = useTideCurve();
    const level = tideNow(curve);
    if (level === null) return null;
    return <Chip label={t('hud.tide')} value={`${formatTideHeight(level)} ${getTideUnitLabel()} ${curve.isRising ? '▲' : '▼'}`} onClick={onClick} />;
};

/** The advice in one line; a collision to avoid has its own banner (PhoneCollision) */
const AdviceChip = ({ onClick }) => {
    const { t } = useTranslation();
    const advice = useCourseAdvice();
    const writesVmg = useWrites('vmgAdvice');
    if (!advice || advice.kind === 'avoid' || (advice.kind === 'vmg' && !writesVmg)) return null;
    return (
        <button type="button" onClick={onClick} data-hud-solid
            className={`${SOLID} min-h-9 px-3 py-1 rounded-2xl hud-gauge text-label font-semibold text-left ${advice.kind === 'standOn' ? 'text-oGreen' : 'text-oYellow'}`}>
            {formatAdvice(advice, t)}
        </button>
    );
};

const GlobeHeight = () => {
    const { t, i18n } = useTranslation();
    const { range } = useGlobe();
    const value = Number(convertDistanceUnit(range));
    return (
        <div className="hud-halo select-none tabular-nums">
            <div className="text-caption text-hud-secondary">{t('globe.height')}</div>
            <div className="text-value font-semibold text-hud-main">
                {Number.isFinite(value) ? Number(value.toPrecision(3)).toLocaleString(i18n.language) : '--'}
                <span className="ml-1 text-caption font-normal text-hud-secondary">{getDistanceUnitLabel()}</span>
            </div>
        </div>
    );
};

/**
 * The boat view on a telephone: the boat first. The values stand in the top
 * corner, the rest is folded in small chips at the bottom, and the buttons
 * are a column on the right (phone on its side) or a bar at the bottom.
 * Tablets and computers keep the layout of ThreeDMainView.
 */
const PhoneHud = ({ onApps, card, replaying, showMeteo, showAdvice, sceneScale, onSceneScale }) => {
    const { t } = useTranslation();
    const { states } = useOcearoContext();
    const landscape = useMediaQuery('(orientation: landscape)');
    const globe = useGlobe();
    const globeLayers = useGlobeLayers();
    const toggleGlobeLayer = useToggleGlobeLayer();
    const isFullscreen = useFullscreen();
    const [installed] = useState(isInstalled);
    const { modes } = useSceneControls();
    // One menu and one unfolded chip at a time
    const [menu, setMenu] = useState(null);
    const [open, setOpen] = useState(null);
    const toggleOpen = (what) => setOpen((o) => (o === what ? null : what));
    const toggleMenu = (what) => setMenu((m) => (m === what ? null : what));

    const mode = modes.find((m) => m.on) ?? modes[0];
    const sailing = !states.parkingMode && !states.anchorWatch;
    const config = configService.getAll();
    const appsBadge = config.debugMode ? 'bg-oYellow' : !config.signalKUrlSet ? 'bg-oBlue' : null;
    const forecast = { wind: globe.active ? globeLayers.wind : !!states.showWind, current: !globe.active && !!states.showCurrent, rain: globe.active && globeLayers.rain };

    const plain = !landscape;
    const mob = <div data-hud-solid className={`${SOLID} empty:hidden shrink-0 w-11 h-11 flex items-center justify-center rounded-xl ${plain ? '' : 'hud-gauge'}`}><MobButton /></div>;
    const full = !installed && (
        <IconButton icon={isFullscreen ? faCompress : faExpand} label={t(isFullscreen ? 'common.exitFullscreen' : 'common.fullscreen')}
            onClick={() => (canFullscreen() ? toggleFullscreen() : toggleMenu('install'))} />
    );
    const buttons = (
        <>
            {globe.active
                ? <IconButton plain={plain} icon={faSailboat} color="text-oBlue" label={t('globe.boat')} onClick={() => requestGlobe({ type: 'boat' })} />
                : <IconButton plain={plain} icon={sailing ? faSailboat : mode.icon} color={mode.color} label={mode.label} aria-expanded={menu === 'mode'} onClick={() => toggleMenu('mode')} />}
            {mob}
            {globe.active ? (
                <>
                    <IconButton plain={plain} icon={faPlus} label={t('globe.zoomIn')} onClick={() => requestGlobe({ type: 'zoom', factor: 1 / ZOOM_STEP })} />
                    <IconButton plain={plain} icon={faMinus} label={t('globe.zoomOut')} onClick={() => requestGlobe({ type: 'zoom', factor: ZOOM_STEP })} />
                </>
            ) : (
                <>
                    <IconButton plain={plain} icon={faLayerGroup} label={t('toolbar.layers')} aria-expanded={menu === 'layers'} onClick={() => toggleMenu('layers')} />
                    {sailing && <IconButton plain={plain} icon={faEarthEurope} label={t('globe.open')} onClick={() => requestGlobe({ type: 'globe' })} />}
                </>
            )}
            <IconButton plain={plain} icon={faTh} label={t('nav.apps')} badge={appsBadge} onClick={() => { setMenu(null); onApps(); }} />
        </>
    );

    // What was asked for takes the place above the chips
    const panel = replaying ? <ReplayBar />
        : card ? card
            : open === 'legend' ? <SceneLegend wide open onToggle={() => setOpen(null)} />
                : open === 'tide' || open === 'depth' ? <div className="tesla-card !p-3 !rounded-2xl w-fit" onClick={() => setOpen(null)}>{open === 'tide' ? <TidePanel compact /> : <DepthPanel compact />}</div>
                    : open === 'advice' && showAdvice ? <AdvicePanel />
                        : states.parkingMode ? <ParkingPanel />
                            : states.anchorWatch && !globe.active ? <AnchorPanel /> : null;

    const advice = showAdvice && !card && <AdviceChip onClick={() => toggleOpen('advice')} />;

    return (
        <div className={`absolute z-20 pointer-events-none ${SAFE}`}>
            <div className={`absolute top-3 flex flex-col justify-between gap-2 ${landscape ? 'left-4 right-[4.25rem] bottom-3' : 'left-3 right-3 bottom-[4.25rem]'}`}>
                <div className="shrink-0 flex justify-between items-start">
                    {globe.active ? <GlobeHeight /> : <Values />}
                    <div className={`${SOLID} flex flex-col items-end gap-2`} data-hud-solid>
                        {!landscape && full}
                        <ViewButtons phone canPlace={sailing} />
                    </div>
                </div>
                <div className="min-h-0 flex flex-col gap-2">
                    {panel && (
                        <div data-hud-solid className={`hud-stack empty:hidden ${SOLID} min-h-0 overflow-y-auto flex flex-col ${landscape ? 'items-start max-w-[23rem]' : 'items-center'}`}>{panel}</div>
                    )}
                    {!landscape && <div className="self-center empty:hidden">{advice}</div>}
                    {open === 'forecast' && showMeteo ? <ForecastStrip {...forecast} onClose={() => setOpen(null)} /> : (
                        <div className={`shrink-0 flex items-end gap-2 ${landscape ? '' : 'justify-between'}`}>
                            {globe.active ? (
                                <div data-hud-solid className={`${SOLID} flex gap-2`} role="group">
                                    {GLOBE_LAYERS.map(([key, icon]) => (
                                        <IconButton key={key} icon={icon} label={t(`globe.${key}`)} aria-pressed={!!globeLayers[key]}
                                            color={globeLayers[key] ? 'text-oBlue' : 'text-hud-secondary'} onClick={() => toggleGlobeLayer(key)} />
                                    ))}
                                </div>
                            ) : (
                                <>
                                    <DepthChip onClick={() => toggleOpen('depth')} />
                                    <TideChip onClick={() => toggleOpen('tide')} />
                                </>
                            )}
                            {showMeteo && <ForecastChip {...forecast} onClick={() => setOpen('forecast')} />}
                            {landscape && <div className="ml-auto empty:hidden max-w-[13rem]">{advice}</div>}
                        </div>
                    )}
                    {globe.active && <div className="text-caption text-hud-secondary">{globe.satellite ? ATTRIBUTION.satellite : ATTRIBUTION.chart}{(globeLayers.wind || globeLayers.rain) && ' · Open-Meteo'}</div>}
                </div>
            </div>

            {landscape ? (
                <nav data-hud-solid className={`${SOLID} absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2`}>{buttons}{full}</nav>
            ) : (
                <nav data-hud-solid className={`${SOLID} absolute inset-x-0 -bottom-[env(safe-area-inset-bottom)] h-[calc(3.5rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] px-5 flex items-center justify-between hud-gauge`}>{buttons}</nav>
            )}

            {menu && (
                <>
                    <div className={`${SOLID} fixed inset-0`} onClick={() => setMenu(null)} />
                    <div data-hud-solid role={menu === 'install' ? 'dialog' : 'menu'}
                        className={`${SOLID} absolute z-10 bg-hud-menu border border-hud rounded-2xl shadow-2xl p-2 overflow-y-auto ${landscape ? `right-[4.25rem] top-1/2 -translate-y-1/2 max-h-[calc(100%-1.5rem)] ${menu === 'layers' ? 'w-[30rem]' : 'w-72'}` : 'inset-x-3 bottom-[4.25rem] max-h-[70%]'}`}>
                        {menu === 'mode' && <ModeMenu onClose={() => setMenu(null)} />}
                        {menu === 'layers' && <LayersMenu onClose={() => setMenu(null)} onLegend={() => { setMenu(null); setOpen('legend'); }} canPlace={sailing} sceneScale={sceneScale} onSceneScale={onSceneScale} />}
                        {menu === 'install' && <InstallSteps onClose={() => setMenu(null)} />}
                    </div>
                </>
            )}
        </div>
    );
};

export default PhoneHud;
