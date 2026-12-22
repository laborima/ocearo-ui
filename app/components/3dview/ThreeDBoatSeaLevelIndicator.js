import { convertDepthUnit, getDepthUnitLabel } from '../utils/UnitConversions';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSignalKPath } from '../hooks/useSignalK';
import { useTranslation } from 'react-i18next';

const DEPTH_THRESHOLDS = {
  DANGER: 3,
  WARNING: 5,
  MAX_DEPTH: 50
};

const DEPTH_COLORS = {
  DANGER: 'bg-oRed',
  WARNING: 'bg-oYellow',
  SAFE: 'bg-oBlue'
};

const ThreeDBoatSeaLevelIndicator = () => {
  const { t } = useTranslation();
  const [barHeight, setBarHeight] = useState(240); // Default height (equivalent to h-60)

  // Use specialized hooks for better performance and targeted subscriptions
  const depthKeel = useSignalKPath('environment.depth.belowKeel');
  const depthTransducer = useSignalKPath('environment.depth.belowTransducer');
  const depthSurface = useSignalKPath('environment.depth.belowSurface');

  // Derive depth with fallback logic
  const depth = useMemo(() => {
    // Mirroring getDepthData fallback logic from OcearoContext
    return depthKeel ?? depthTransducer ?? depthSurface ?? null;
  }, [depthKeel, depthTransducer, depthSurface]);

  // Handle responsive height
  useEffect(() => {
    const updateBarHeight = () => {
      const vh = window.innerHeight;
      // A short bar, so that the gauges
      // stay under the compass
      const newHeight = vh < 640 
        ? Math.min(vh * 0.2, 240)
        : Math.min(vh * 0.13, 180);
      setBarHeight(newHeight);
    };

    updateBarHeight();
    window.addEventListener('resize', updateBarHeight);
    return () => window.removeEventListener('resize', updateBarHeight);
  }, []);

  // Calculate depth percentage for progress bar
  const depthPercentage = useMemo(() => {
    if (depth === null) return 0;
    return Math.min((depth / DEPTH_THRESHOLDS.MAX_DEPTH) * 100, 100);
  }, [depth]);

  // Determine progress bar color based on depth
  const progressBarColor = useMemo(() => {
    if (depth === null) return DEPTH_COLORS.SAFE;
    if (depth < DEPTH_THRESHOLDS.DANGER) return DEPTH_COLORS.DANGER;
    if (depth < DEPTH_THRESHOLDS.WARNING) return DEPTH_COLORS.WARNING;
    return DEPTH_COLORS.SAFE;
  }, [depth]);

  // Get text color based on night mode
  const textColor = 'text-hud-main';

  // Format depth display
  const formattedDepth = useCallback((depth) => {
    if (depth === null) return '--';
    return `${convertDepthUnit(depth)} ${getDepthUnitLabel()}`;
  }, []);

  // Progress bar element (kept as JSX, not a nested component, so it is not remounted on every depth update)
  const progressBar = (
    <div
      className="w-2 bg-hud-track rounded-full overflow-hidden mb-2 relative"
      style={{ height: barHeight }}
      role="progressbar"
      aria-valuenow={depth}
      aria-valuemin="0"
      aria-valuemax={DEPTH_THRESHOLDS.MAX_DEPTH}
      aria-label={`${t('indicators.waterDepth')}: ${formattedDepth(depth)}`}
    >
      <div
        className={`absolute bottom-0 left-0 w-full transition-all duration-1000 ease-in-out ${progressBarColor} ${depth != null && depth < DEPTH_THRESHOLDS.DANGER ? 'animate-pulse' : ''}`}
        style={{ height: `${depthPercentage}%` }}
      />
    </div>
  );

  return (
    <div className="flex flex-col items-center rounded-xl hud-gauge px-2.5 py-2">
      {/* Label */}
      <div className="text-caption font-semibold uppercase tracking-wider mb-2 text-hud-secondary">
        {t('indicators.depth')}
      </div>

      {/* Progress Bar */}
      {progressBar}

      {/* Depth Value */}
      <div
        className={`text-label font-semibold tabular-nums whitespace-nowrap ${textColor} ${depth != null && depth < DEPTH_THRESHOLDS.DANGER ? 'text-oRed animate-soft-pulse' : ''}`}
      >
        {formattedDepth(depth)}
      </div>
    </div>
  );
};

export default ThreeDBoatSeaLevelIndicator;