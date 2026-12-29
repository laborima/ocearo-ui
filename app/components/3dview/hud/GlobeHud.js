'use client';
import React, { useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCloudRain, faMinus, faPlus, faRoute, faWind } from '@fortawesome/free-solid-svg-icons';
import { convertDistanceUnit, getDistanceUnitLabel } from '../../utils/UnitConversions';
import { useOcearoContext } from '../../context/OcearoContext';
import { ATTRIBUTION } from '../globe/globeSources';
import { getGlobeForecast, getGlobeLayers, getGlobeState, requestGlobe, subscribeView, toggleGlobeLayer } from './viewStore';

const ZOOM_STEP = 2.2;

export const useGlobe = () => useSyncExternalStore(subscribeView, getGlobeState, getGlobeState);
export const useGlobeActive = () => useSyncExternalStore(subscribeView, () => getGlobeState().active, () => false);

/** Zoom of the globe, where the boat view has its scene scale */
export const GlobeZoom = () => {
    const { t } = useTranslation();
    const button = 'w-11 h-11 flex items-center justify-center rounded-lg text-hud-main hover:bg-hud-elevated/60';
    return (
        <div className="flex items-center gap-1 rounded-xl hud-gauge backdrop-blur-sm px-1 py-1">
            <button type="button" className={button} onClick={() => requestGlobe({ type: 'zoom', factor: ZOOM_STEP })} aria-label={t('globe.zoomOut')} title={t('globe.zoomOut')}>
                <FontAwesomeIcon icon={faMinus} />
            </button>
            <button type="button" className={button} onClick={() => requestGlobe({ type: 'zoom', factor: 1 / ZOOM_STEP })} aria-label={t('globe.zoomIn')} title={t('globe.zoomIn')}>
                <FontAwesomeIcon icon={faPlus} />
            </button>
        </div>
    );
};

const LAYERS = [['wind', faWind], ['rain', faCloudRain], ['voyages', faRoute]];
const serverLayers = {};
/** What the crew has chosen to see over the maps; the wind is the same choice as in the boat view */
export const useGlobeLayers = () => {
    const extras = useSyncExternalStore(subscribeView, getGlobeLayers, () => serverLayers);
    const wind = !!useOcearoContext().states.showWind;
    return useMemo(() => ({ ...extras, wind }), [extras, wind]);
};
export const useToggleGlobeLayer = () => {
    const { toggleState } = useOcearoContext();
    return (key) => (key === 'wind' ? toggleState('showWind') : toggleGlobeLayer(key));
};

/** What is drawn over the maps: forecast wind and rain, recorded voyages */
const GlobeLayers = () => {
    const { t } = useTranslation();
    const layers = useGlobeLayers();
    const toggle = useToggleGlobeLayer();
    const forecast = useSyncExternalStore(subscribeView, getGlobeForecast, () => null);
    return (
        <>
            <div className="flex items-center gap-1" role="group">
                {LAYERS.map(([key, icon]) => (
                    <button key={key} type="button" aria-pressed={!!layers[key]} onClick={() => toggle(key)}
                        className={`h-11 px-3 flex items-center gap-2 rounded-lg text-label font-medium ${layers[key] ? 'bg-hud-elevated text-hud-main' : 'text-hud-secondary hover:bg-hud-elevated/60'}`}>
                        <FontAwesomeIcon icon={icon} className={layers[key] ? 'text-oBlue' : ''} />
                        <span>{t(`globe.${key}`)}</span>
                    </button>
                ))}
            </div>
            {forecast === false && (layers.wind || layers.rain) && <div role="status" className="text-caption text-oYellow">{t('globe.noForecast')}</div>}
        </>
    );
};

/** Height of the view and the map credits, which their licences ask for */
const GlobeHud = () => {
    const { t, i18n } = useTranslation();
    const { active, range, satellite } = useGlobe();
    const layers = useGlobeLayers();
    if (!active) return null;
    const value = Number(convertDistanceUnit(range));
    // Three significant figures: the height of a view, not a measurement
    const shown = Number.isFinite(value) ? Number(value.toPrecision(3)).toLocaleString(i18n.language) : '--';
    return (
        <div className="flex flex-col items-center gap-0.5 rounded-xl hud-gauge backdrop-blur-sm px-4 py-2 text-hud-main select-none">
            <div className="flex items-baseline gap-1.5">
                <span className="text-caption text-hud-secondary">{t('globe.height')}</span>
                <span className="text-value font-semibold tabular-nums">{shown}</span>
                <span className="text-caption text-hud-secondary">{getDistanceUnitLabel()}</span>
            </div>
            <GlobeLayers />
            <div className="text-caption text-hud-muted">{satellite ? ATTRIBUTION.satellite : ATTRIBUTION.chart}{(layers.wind || layers.rain) && ' · Open-Meteo'}</div>
        </div>
    );
};

export default GlobeHud;
