'use client';
import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getForecastHour, setForecastHour, subscribeForecast, getSeries, subscribeSeries } from './forecastStore';
import { WINDY_SCALE } from './windField';
import { cssGradient } from './colorMaps';
import configService from '../../settings/ConfigService';
import useNow from '../../hooks/useNow';
import useForecastSailWind from '../../hooks/useForecastSailWind';
import { chooseSails } from '../boats/racer/rig';
import { DEFAULT_CURRENT_MAP } from './useCurrentField';
import { WIND_MAP_TOP } from './WindLayer3D';
import { getCurrentScale, subscribeCurrentScale } from './currentField';

const KN = 1.943844;
const DEG = 180 / Math.PI;
// Boats drawn with a sail plan of their own (see SailPlan)
const SAIL_PLAN = ['racer', 'catamaran', 'bomea'];
export const MAX_HOURS = 47;
// The time of the forecast hour is shown to the minute
const CLOCK_MS = 30000;

/** Polyline points of a series over 0..MAX_HOURS (x) and 0..1 (y, top at 0) */
export const curve = (values, top) => values.slice(0, MAX_HOURS + 1)
    .map((v, h) => `${h},${(1 - Math.min(1, v / (top || 1)) * 0.9).toFixed(3)}`).join(' ');

/** The sails drawn are those of the forecast hour: which ones, and for what wind */
export const SailsThen = () => {
    const { t } = useTranslation();
    const wind = useForecastSailWind();
    if (!wind) return null;
    const boat = configService.getSelectedBoat();
    const sails = !boat || SAIL_PLAN.includes(boat.modelPath) ? chooseSails(wind.tws, wind.twa, configService.get('sailPlanOverride')) : null;
    const headsail = sails && (['spi', 'staysail'].includes(sails.headsail) ? t(`meteo.${sails.headsail}`) : sails.headsail);
    return (
        <div role="status" className="flex items-center justify-between gap-2 text-caption text-hud-secondary tabular-nums">
            {sails && <span className="truncate">{t('meteo.sails')} <span className="font-semibold text-hud-main">{headsail} · {sails.reef ? t('meteo.reefs', { n: sails.reef }) : t('meteo.fullMain')}</span></span>}
            <span className="whitespace-nowrap shrink-0">{t('meteo.apparent')} <span className="font-semibold text-hud-main">~{Math.round(Math.abs(wind.awa) * DEG)}° · {Math.round(wind.aws * KN)} kn</span></span>
        </div>
    );
};

/**
 * Forecast controls: the forecast hour (now .. +47 h), shared by the wind and
 * current layers, the speed at the boat over the two days for each layer
 * shown (its own scale: the shape of the tide or of a front, at a glance),
 * and the legend of each layer (knots). `compact` (a phone on its side): the
 * slider, the curves and the sails only, the arrows carry the speeds. `narrow`
 * (over the tide of a large screen): the slider on a row of its own.
 */
const MeteoBar = ({ wind = true, current = false, compact = false, narrow = false }) => {
    const { t } = useTranslation();
    const hour = useSyncExternalStore(subscribeForecast, getForecastHour, getForecastHour);
    const currentTop = useSyncExternalStore(subscribeCurrentScale, getCurrentScale, getCurrentScale);
    const series = useSyncExternalStore(subscribeSeries, getSeries, getSeries);
    // A curve needs a forecast: not the boat's own single value when offline
    const windSeries = wind && series.wind?.values.length > 1 ? series.wind : null;
    const currentSeries = current && series.current?.values.length > 1 ? series.current : null;
    const at = new Date(useNow(CLOCK_MS) + hour * 3600000);
    // Windy's scale, or the colour map chosen for the wind (0 .. WIND_MAP_TOP)
    const windMap = configService.get('windColorMap') || 'windy';
    const windTop = windMap === 'windy' ? 25 : WIND_MAP_TOP;
    const gradient = windMap === 'windy'
        ? `linear-gradient(to right, ${WINDY_SCALE.filter(([s]) => s <= 25).map(([s, [r, g, b]]) => `rgb(${r},${g},${b}) ${(s / 25) * 100}%`).join(', ')})`
        : cssGradient(windMap);

    return (
        <div className={`flex flex-col gap-1 px-3 rounded-2xl backdrop-blur select-none w-full ${compact ? 'py-1' : 'py-2'}`}
            // Nearly opaque: the arrows' speeds and the vessels' names showed through
            style={{ background: 'color-mix(in srgb, var(--background) 88%, transparent)' }}>
            <div className={narrow ? 'flex flex-wrap items-center justify-between gap-x-3' : 'flex items-center gap-3'}>
                <span className="text-caption font-semibold uppercase tracking-widest text-hud-muted shrink-0">{t('meteo.forecast')}</span>
                <input type="range" min={0} max={MAX_HOURS} step={1} value={hour}
                    onChange={(e) => setForecastHour(Number(e.target.value))}
                    aria-label={t('meteo.forecast')} className={`min-w-0 accent-oBlue ${narrow ? 'order-last w-full h-4' : 'flex-1'}`} />
                <span className="text-label font-semibold tabular-nums text-hud-main shrink-0">
                    {hour === 0 ? t('meteo.now') : `+${hour} h · ${at.toLocaleTimeString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`}
                </span>
            </div>
            {(windSeries || currentSeries) && (
                <div className="flex items-center gap-2">
                    <svg viewBox={`0 0 ${MAX_HOURS} 1`} preserveAspectRatio="none" className={`flex-1 min-w-0 ${compact || narrow ? 'h-5' : 'h-8'}`} aria-hidden="true">
                        {windSeries && <polyline points={curve(windSeries.values, windSeries.top)} fill="none" className="stroke-oGreen" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
                        {currentSeries && <polyline points={curve(currentSeries.values, currentSeries.top)} fill="none" className="stroke-oYellow" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
                        <line x1={hour} x2={hour} y1="0" y2="1" className="stroke-hud-main" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                    </svg>
                    <div className="flex flex-col items-end shrink-0 text-caption font-semibold tabular-nums leading-tight">
                        {windSeries && <span className="text-oGreen">{t('toolbar.layerWind')} {Math.round((windSeries.values[hour] ?? 0) * KN)} kn</span>}
                        {currentSeries && <span className="text-oYellow">{t('toolbar.layerCurrent')} {((currentSeries.values[hour] ?? 0) * KN).toFixed(1)} kn</span>}
                    </div>
                </div>
            )}
            {wind && <SailsThen />}
            {wind && !compact && (
                <div className="flex items-center gap-2">
                    {current && <span className="text-caption text-hud-muted w-14 shrink-0">{t('toolbar.layerWind')}</span>}
                    <div className={`flex-1 ${narrow ? 'h-1' : 'h-2'} rounded-full`} style={{ background: gradient }} />
                    <span className="text-caption text-hud-muted tabular-nums shrink-0 min-w-14 text-right whitespace-nowrap">0 – {Math.round(windTop * KN)} kn</span>
                </div>
            )}
            {current && currentTop && !compact && (
                <div className="flex items-center gap-2">
                    {wind && <span className="text-caption text-hud-muted w-14 shrink-0">{t('toolbar.layerCurrent')}</span>}
                    <div className={`flex-1 ${narrow ? 'h-1' : 'h-2'} rounded-full`} style={{ background: cssGradient(configService.get('currentColorMap') || DEFAULT_CURRENT_MAP) }} />
                    <span className="text-caption text-hud-muted tabular-nums shrink-0 min-w-14 text-right whitespace-nowrap">0 – {Number((currentTop * KN).toFixed(2))} kn</span>
                </div>
            )}
        </div>
    );
};

export default MeteoBar;
