'use client';
import { useMemo } from 'react';
import { useTide } from '../context/TideContext';
import { useSignalKPaths } from './useSignalK';
import configService from '../settings/ConfigService';
import useTheme from '../theme/useTheme';
import { vesselNow } from '../utils/VesselClock';
import { estimateTideHeight, isTideRising } from '../utils/Tide';
import { tideHeightAt } from '../utils/TideHeights';
import useTideHeights from './useTideHeights';

/**
 * Format an ISO timestamp or HH:MM string to display time
 * @param {string} timeValue - ISO timestamp or HH:MM string
 * @returns {string} Formatted time string (HH:MM)
 */
export const formatTideTime = (timeValue) => {
  if (!timeValue) return null;
  // If it looks like an ISO date string, parse it
  if (timeValue.includes('T') || timeValue.includes('-')) {
    const d = new Date(timeValue);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
  }
  // Already in HH:MM format
  return timeValue;
};

/**
 * Parse a tide time value to a Date object
 * @param {string} timeValue - ISO timestamp or HH:MM string
 * @returns {Date|null} Parsed Date object
 */
const parseTideTime = (timeValue) => {
  if (!timeValue) return null;
  if (timeValue.includes('T') || timeValue.includes('-')) {
    const d = new Date(timeValue);
    return isNaN(d.getTime()) ? null : d;
  }
  // HH:MM format - create a Date for today
  const parts = timeValue.split(':').map(Number);
  if (parts.length < 2) return null;
  const d = vesselNow();
  d.setHours(parts[0], parts[1], 0, 0);
  return d;
};

/**
 * Tide now and over the day: Signal K values (signalk-tides) with the
 * TideContext REST fallback, and a 24 h curve every 30 minutes: the heights
 * computed by the plugin, else a cosine between the known high and low. Shared by the tide widget and
 * the full-screen 3D tide panel.
 */
const useTideCurve = () => {
  const tokens = useTheme();
  const debugMode = configService.get('debugMode');

  const tidePaths = useMemo(() => [
    'environment.tide.heightNow',
    'environment.tide.heightHigh',
    'environment.tide.heightLow',
    'environment.tide.timeLow',
    'environment.tide.timeHigh',
    'environment.tide.coefficient',
    'environment.tide.coeffNow'
  ], []);

  const skValues = useSignalKPaths(tidePaths);
  const { tideData } = useTide();
  const heights = useTideHeights();

  // Use SignalK WebSocket data if available, fallback to TideContext (which uses REST API)
  const level = skValues['environment.tide.heightNow'] ?? tideData?.level ?? null;
  const high = skValues['environment.tide.heightHigh'] ?? tideData?.high ?? null;
  const low = skValues['environment.tide.heightLow'] ?? tideData?.low ?? null;
  const timeLow = skValues['environment.tide.timeLow'] ?? tideData?.timeLow ?? null;
  const timeHigh = skValues['environment.tide.timeHigh'] ?? tideData?.timeHigh ?? null;
  const coefficient = skValues['environment.tide.coefficient'] ?? skValues['environment.tide.coeffNow'] ?? tideData?.coefficient ?? null;

  const hasData = level !== null || high !== null || low !== null || debugMode;

  // Parse tide times to Date objects
  const highDate = useMemo(() => parseTideTime(timeHigh), [timeHigh]);
  const lowDate = useMemo(() => parseTideTime(timeLow), [timeLow]);


  // Generate tide curve data points
  const chartData = useMemo(() => {
    const sampleTime = (hours) => { const d = vesselNow(); d.setHours(hours, 0, 0, 0); return d; };
    // An invented tide is for the demo only
    const safeHigh = high ?? (debugMode ? 4.2 : null);
    const safeLow = low ?? (debugMode ? 0.8 : null);
    const safeHighDate = highDate || (debugMode ? sampleTime(14) : null);
    const safeLowDate = lowDate || (debugMode ? sampleTime(8) : null);
    if (safeHigh === null || safeLow === null || !safeHighDate || !safeLowDate) return [];

    const data = [];
    const now = vesselNow();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    // Generate a point every 30 minutes for 24 hours
    for (let i = 0; i <= 48; i++) {
      const targetTime = new Date(startOfDay.getTime() + i * 30 * 60 * 1000);
      const height = tideHeightAt(heights, targetTime)
        ?? estimateTideHeight(safeHigh, safeLow, targetTime, safeHighDate, safeLowDate);
      data.push({
        time: targetTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }),
        height,
        ms: targetTime.getTime(),
        isNow: Math.abs(targetTime.getTime() - now.getTime()) < 15 * 60 * 1000
      });
    }
    return data;
  }, [high, low, highDate, lowDate, heights, debugMode]);

  // Read on the tide now, so it cannot disagree with the curve
  const slope = () => {
    const now = vesselNow().getTime();
    const i = chartData.findIndex(p => p.ms > now);
    return i > 0 && chartData[i].height > chartData[i - 1].height;
  };
  const isRising = highDate && lowDate ? isTideRising(vesselNow(), highDate, lowDate) : slope();
  const tideColor = isRising ? tokens.ok : tokens.accent;

  return { hasData, level, high, low, timeHigh, timeLow, coefficient, isRising, tideColor, chartData };
};

/** Height of the tide now, metres: measured, else read on the curve; null without either */
export const tideNow = ({ hasData, level, chartData }) => {
  if (!hasData) return null;
  if (Number.isFinite(level)) return level;
  if (chartData.length < 2) return null;
  const start = chartData[0].ms;
  const end = chartData[chartData.length - 1].ms;
  const pos = Math.min(1, Math.max(0, (vesselNow().getTime() - start) / (end - start))) * (chartData.length - 1);
  const i = Math.min(chartData.length - 2, Math.floor(pos));
  const height = chartData[i].height + (chartData[i + 1].height - chartData[i].height) * (pos - i);
  return Number.isFinite(height) ? height : null;
};

export default useTideCurve;
