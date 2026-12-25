'use client';
import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { getForecastHour, getSeries, setForecastHour, subscribeForecast, subscribeSeries } from '../3dview/meteo/forecastStore';
import { MAX_HOURS, SailsThen, curve } from '../3dview/meteo/MeteoBar';
import { Chip } from './PhoneParts';

const KN = 1.943844;

/** Forecast hour, and the wind and current at the boat then */
const useForecast = ({ wind, current }) => {
    const { t } = useTranslation();
    const hour = useSyncExternalStore(subscribeForecast, getForecastHour, getForecastHour);
    const series = useSyncExternalStore(subscribeSeries, getSeries, getSeries);
    const windSeries = wind && series.wind?.values.length > 1 ? series.wind : null;
    const currentSeries = current && series.current?.values.length > 1 ? series.current : null;
    const at = new Date();
    at.setHours(at.getHours() + hour);
    return {
        hour, windSeries, currentSeries,
        when: hour === 0 ? t('meteo.now') : `+${hour} h · ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        windText: windSeries && `${Math.round((windSeries.values[hour] ?? 0) * KN)} kn`,
        currentText: currentSeries && `${((currentSeries.values[hour] ?? 0) * KN).toFixed(1)} kn`,
    };
};

/** The forecast, folded: what it says for the hour shown */
export const ForecastChip = ({ onClick, ...layers }) => {
    const { t } = useTranslation();
    const { when, windText, currentText } = useForecast(layers);
    // Nothing forecast (at anchor, docking, no network): nothing to slide, but for the rain on the globe
    if (!windText && !currentText && !layers.rain) return null;
    return <Chip label={t('meteo.forecast')} value={[windText, currentText, when.toLowerCase()].filter(Boolean).join(' · ')} onClick={onClick} />;
};

/** The forecast, open: one line to slide the hour along the curves */
export const ForecastStrip = ({ onClose, ...layers }) => {
    const { t } = useTranslation();
    const { hour, when, windSeries, currentSeries, windText, currentText } = useForecast(layers);
    return (
        <div data-hud-solid className="pointer-events-auto w-full max-w-[23rem] rounded-2xl hud-gauge pl-3 pr-1 py-1.5 select-none">
            <div className="flex items-center gap-3">
                <div className="shrink-0 min-w-[5rem] tabular-nums leading-tight">
                    <div className="text-caption text-hud-secondary whitespace-nowrap">{when}</div>
                    {windText && <div className="text-label font-semibold text-oGreen">{windText}</div>}
                    {currentText && <div className="text-label font-semibold text-oYellow">{currentText}</div>}
                </div>
                <div className="relative flex-1 min-w-0 h-11 rounded-lg focus-within:ring-2 focus-within:ring-oBlue">
                    <svg viewBox={`0 0 ${MAX_HOURS} 1`} preserveAspectRatio="none" className="absolute inset-x-0 inset-y-2 w-full h-7" aria-hidden="true">
                        {windSeries && <polyline points={curve(windSeries.values, windSeries.top)} fill="none" className="stroke-oGreen" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
                        {currentSeries && <polyline points={curve(currentSeries.values, currentSeries.top)} fill="none" className="stroke-oYellow" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
                    </svg>
                    <span aria-hidden="true" className="absolute inset-y-0.5 w-0.5 -ml-px bg-hud-main" style={{ left: `${hour / MAX_HOURS * 100}%`, backgroundColor: 'var(--hud-text-main)' }}>
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-oBlue" />
                    </span>
                    {/* The whole curve is the slider */}
                    <input type="range" min={0} max={MAX_HOURS} step={1} value={hour} aria-label={t('meteo.forecast')} aria-valuetext={when}
                        onChange={(e) => setForecastHour(Number(e.target.value))} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                </div>
                <button type="button" onClick={onClose} aria-label={t('common.close')} className="shrink-0 w-11 h-11 flex items-center justify-center text-hud-main">
                    <FontAwesomeIcon icon={faXmark} />
                </button>
            </div>
            {layers.wind && <div className="pr-2"><SailsThen /></div>}
        </div>
    );
};
