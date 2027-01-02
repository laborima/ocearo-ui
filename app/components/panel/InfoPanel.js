'use client';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useOcearoContext } from '../context/OcearoContext';
import { boatAlarms } from '../alarms/alarmLogic';
import Sparkline from '../3dview/hud/Sparkline';
import { useSignalKPrefix } from '../hooks/useSignalK';
import useSlowValues from '../hooks/useSlowValues';
import useTideCurve, { formatTideTime, tideNow } from '../hooks/useTideCurve';
import {
    convertDepthUnit, convertPressure, convertSpeedUnit, formatTideHeight,
    getDepthUnitLabel, getSpeedUnitLabel, getTideUnitLabel, toDegrees,
} from '../utils/UnitConversions';
import { vesselNow } from '../utils/VesselClock';
import { bearing, firstNumber, positionLines } from './panelFormat';

const PERIOD_MS = 2000;
const DEPTHS = ['environment.depth.belowKeel', 'environment.depth.belowTransducer', 'environment.depth.belowSurface'];
// Alongside, the course over the ground is noise: the heading first
const COURSES = ['navigation.headingTrue', 'navigation.courseOverGroundTrue'];
const BATTERIES = ['electrical.batteries.house.voltage', 'electrical.batteries.1.voltage', 'electrical.batteries.0.voltage'];
const PATHS = [
    ...DEPTHS, ...COURSES, ...BATTERIES,
    'navigation.position', 'navigation.speedOverGround',
    'environment.wind.speedTrue', 'environment.wind.directionTrue', 'environment.outside.pressure',
];

const Value = ({ label, value, unit, note }) => (
    <div className="min-w-0">
        <div className="text-[2.1vw] font-semibold uppercase tracking-widest text-hud-secondary truncate">{label}</div>
        <div className="flex items-baseline gap-[0.8vw] whitespace-nowrap">
            <span className="text-[5.2vw] leading-none font-semibold text-hud-main">{value ?? '--'}</span>
            <span className="text-[1.9vw] text-hud-secondary">{unit}</span>
            {note && <span className="text-[2.6vw] font-semibold text-hud-main">{note}</span>}
        </div>
    </div>
);

const Tide = () => {
    const { t } = useTranslation();
    const tide = useTideCurve();
    const level = tideNow(tide);
    if (level === null || tide.chartData.length < 2) return null;
    const { chartData, isRising, high, low, timeHigh, timeLow, coefficient } = tide;
    const start = chartData[0].ms;
    const marker = Math.min(1, Math.max(0, (vesselNow().getTime() - start) / (chartData[chartData.length - 1].ms - start)));
    const turn = (label, time, height) => (
        <span className="whitespace-nowrap">{label} <b className="text-hud-main">{formatTideTime(time) || '--:--'}</b>{Number.isFinite(height) ? ` ${formatTideHeight(height)} ${getTideUnitLabel()}` : ''}</span>
    );
    return (
        <div>
            <div className="flex items-baseline gap-[1.4vw] text-[2.1vw] text-hud-secondary">
                <span className="font-semibold uppercase tracking-widest">{t('hud.tide')}</span>
                <span className="text-[3.4vw] leading-none font-semibold text-hud-main">{formatTideHeight(level)} {getTideUnitLabel()}</span>
                <span className={`font-semibold uppercase ${isRising ? 'text-oGreen' : 'text-oBlue'}`}>{isRising ? t('widgets.rising') : t('widgets.ebb')}</span>
                {coefficient ? <span className="ml-auto font-semibold">C{Math.round(coefficient)}</span> : null}
            </div>
            <Sparkline fluid values={chartData.map((point) => point.height)} height={64} marker={marker} color={isRising ? 'var(--color-oGreen)' : 'var(--color-oBlue)'} />
            <div className="flex justify-between text-[2.1vw] text-hud-secondary">
                {turn(t('widgets.high'), timeHigh, high)}
                {turn(t('widgets.low'), timeLow, low)}
            </div>
        </div>
    );
};

/**
 * A still picture of the boat and what the chart table wants to know, for a
 * second screen that must leave the computer to the 3D of the first one: no
 * 3D, no animation, values read every two seconds. Alarms are shown without a
 * sound, the main display and the voice give it.
 */
const InfoPanel = () => {
    const { t, i18n } = useTranslation();
    const { theme } = useOcearoContext();
    const values = useSlowValues(PATHS, PERIOD_MS);
    const alarms = boatAlarms(useSignalKPrefix('notifications.'));
    const now = vesselNow();
    const wind = values['environment.wind.speedTrue'];
    const from = bearing(toDegrees(values['environment.wind.directionTrue']));
    const pressure = values['environment.outside.pressure'];
    const voltage = firstNumber(values, BATTERIES);
    const depth = firstNumber(values, DEPTHS);

    return (
        <main className="relative h-[100dvh] w-screen overflow-hidden bg-leftPaneBg select-none"
            style={{ backgroundImage: `url(panel/${theme === 'day' ? 'day' : 'dark'}.webp)`, backgroundSize: 'cover', backgroundPosition: 'right center' }}>
            <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, var(--color-leftPaneBg) 30%, color-mix(in srgb, var(--color-leftPaneBg) 80%, transparent) 50%, transparent 68%)' }} />
            {theme === 'night' && <div className="absolute inset-0 bg-black/50" />}
            <div className="relative h-full w-[60%] p-[3vw] flex flex-col justify-between">
                <div className="flex items-end justify-between gap-[2vw]">
                    <div>
                        <div className="text-[11vw] leading-[0.9] font-semibold text-hud-main tabular-nums">
                            {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[2.3vw] text-hud-secondary first-letter:uppercase">
                            {now.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                        </div>
                    </div>
                    <div className="text-[2.3vw] leading-snug font-semibold text-hud-main tabular-nums whitespace-nowrap">
                        {positionLines(values['navigation.position']).map((line) => <div key={line}>{line}</div>)}
                    </div>
                </div>
                <div className="grid grid-cols-[1fr_1.15fr_0.85fr] gap-x-[2.4vw] gap-y-[2.6vw] tabular-nums">
                    <Value label={t('hud.depth')} value={convertDepthUnit(depth)?.toFixed(1)} unit={getDepthUnitLabel()} />
                    <Value label={t('hud.speed')} value={convertSpeedUnit(values['navigation.speedOverGround'])?.toFixed(1)} unit={getSpeedUnitLabel()} />
                    <Value label={t('hud.heading')} value={bearing(toDegrees(firstNumber(values, COURSES)))} />
                    <Value label={t('hud.tws')} value={Number.isFinite(wind) ? Math.round(convertSpeedUnit(wind)) : null} unit={getSpeedUnitLabel()} note={from} />
                    <Value label={t('hud.pressure')} value={Number.isFinite(pressure) ? Math.round(convertPressure(pressure)) : null} unit="hPa" />
                    <Value label={t('hud.battery')} value={voltage?.toFixed(1)} unit="V" />
                </div>
                <Tide />
            </div>
            {alarms.length > 0 && (
                <div role="alert" className="absolute inset-x-0 top-0 px-[3vw] py-[1.6vw] bg-oRed text-onAccent text-[3vw] font-semibold truncate">
                    {alarms.map(({ message }) => message).join(' · ')}
                </div>
            )}
        </main>
    );
};

export default InfoPanel;
