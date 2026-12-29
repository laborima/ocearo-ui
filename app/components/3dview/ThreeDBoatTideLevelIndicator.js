import { useState, useEffect, useMemo, useCallback } from 'react';
import useTideCurve from '../hooks/useTideCurve';
import { useTranslation } from 'react-i18next';
import { formatTideHeight, getTideUnitLabel } from '../utils/UnitConversions';
import { vesselNow } from '../utils/VesselClock';

// Constants remain the same
/** Pixels between the height now and an end of the bar for both labels to fit */
const LABEL_ROOM = 26;

const TIDE_DISPLAY_THRESHOLDS = {
  MIN: 10,
  MAX: 90
};

const COLORS = {
  RISING: {
    BACKGROUND: 'bg-oGreen',
    TEXT: 'text-oGreen'
  },
  FALLING: {
    BACKGROUND: 'bg-oYellow',
    TEXT: 'text-oYellow'
  }
};

const ThreeDBoatTideLevelIndicator = () => {
  const { t } = useTranslation();
  const [maxHeight, setMaxHeight] = useState(240); // Default height (equivalent to h-60)

  // Same source as the full-screen tide panel: Signal K, the tide REST
  // fallback, or the demo curve when nothing is measured
  const curve = useTideCurve();

  /**
   * Format a tide time value to HH:MM display string
   */
  const formatTideTime = useCallback((timeValue) => {
    if (!timeValue) return null;
    if (typeof timeValue === 'string' && (timeValue.includes('T') || timeValue.includes('-'))) {
      const d = new Date(timeValue);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
      }
    }
    return timeValue;
  }, []);

  const computeTidePercentage = useCallback((level, low, high) => {
    if (high <= low || !level) return 0;
    const percentage = ((level - low) / (high - low)) * 100;
    return Math.min(100, Math.max(0, percentage));
  }, []);

  // New effect for responsive height
  useEffect(() => {
    const updateMaxHeight = () => {
      const vh = window.innerHeight;
      // A short bar, so that the gauges stay under the compass
      const newHeight = vh < 640 
        ? Math.min(vh * 0.2, 240)
        : Math.min(vh * 0.13, 180);
      setMaxHeight(newHeight);
    };

    updateMaxHeight();
    window.addEventListener('resize', updateMaxHeight);
    return () => window.removeEventListener('resize', updateMaxHeight);
  }, []);

  const tideData = useMemo(() => {
    const { hasData, chartData, coefficient, timeLow, timeHigh } = curve;
    if (!hasData || chartData.length < 2) {
      return { level: null, high: null, low: null, timeLow: null, timeHigh: null, coefficient: null, isRising: null };
    }
    // Without a measured height, read the curve at "now"
    const start = chartData[0].ms;
    const end = chartData[chartData.length - 1].ms;
    const pos = Math.min(1, Math.max(0, (vesselNow().getTime() - start) / (end - start))) * (chartData.length - 1);
    const i = Math.min(chartData.length - 2, Math.floor(pos));
    const estimated = chartData[i].height + (chartData[i + 1].height - chartData[i].height) * (pos - i);
    const heights = chartData.map(p => p.height);
    return {
      level: Number.isFinite(curve.level) ? curve.level : estimated,
      high: curve.high ?? Math.max(...heights),
      low: curve.low ?? Math.min(...heights),
      timeLow, timeHigh, coefficient,
      isRising: curve.isRising
    };
  }, [curve]);

  const {
    level,
    high,
    low,
    timeLow,
    timeHigh,
    coefficient,
    isRising
  } = tideData;

  // Computed values
  const textColor = 'text-hud-main';
  const tideColors = isRising ? COLORS.RISING : COLORS.FALLING;
  const tidePercentage = useMemo(() => 
    computeTidePercentage(level, low, high), 
    [level, low, high, computeTidePercentage]
  );

  // Only the core tide fields are required to render; coefficient/isRising are optional
  // (e.g. SignalK may not provide coeffNow) and must not hide the whole indicator.
  if (level === null || high === null || low === null) {
    return null;
  }

  const shouldShowTideLevel = tidePercentage > TIDE_DISPLAY_THRESHOLDS.MIN && 
                            tidePercentage < TIDE_DISPLAY_THRESHOLDS.MAX;
  // The height now takes the place of the high or low water it comes close to
  const aboveLevel = shouldShowTideLevel ? maxHeight * (1 - tidePercentage / 100) : Infinity;
  const belowLevel = shouldShowTideLevel ? maxHeight * tidePercentage / 100 : Infinity;

  return (
    <div className="flex flex-col items-center rounded-xl hud-gauge px-2.5 py-2">
      <div className="text-caption font-semibold uppercase tracking-wider mb-1 text-hud-secondary">
        {t('indicators.tide')}
      </div>
      <div className={`text-caption font-semibold uppercase mb-2 ${textColor} flex items-center gap-1.5 tabular-nums`}>
        <span className="text-oBlue">{formatTideTime(timeHigh)}</span>
        <span className={`inline-block transform ${!isRising && 'rotate-180'} ${tideColors.TEXT} text-caption`}>
          ▲
        </span>
        {coefficient != null && <span className="text-hud-secondary">C{coefficient}</span>}
      </div>

      <div className="relative flex flex-col w-12" style={{ height: maxHeight }}>
        {/* Progress Bar Container */}
        <div className="absolute left-0 top-0 w-2 h-full bg-hud-track rounded-full overflow-hidden">
          <div
            role="progressbar"
            className={`${tideColors.BACKGROUND} w-full rounded-full transition-all duration-1000 ease-in-out absolute bottom-0 left-0`}
            aria-valuenow={tidePercentage}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label={`${t('hud.tide')}: ${formatTideHeight(level)} ${getTideUnitLabel()}`}
            style={{ height: `${tidePercentage}%` }}
          />
        </div>

        {/* Labels positioned to the right of the bar */}
        <div className="ml-4 h-full relative">
          {aboveLevel > LABEL_ROOM && (
            <span className="absolute text-hud-secondary text-caption tabular-nums" style={{ top: '0%' }}>
              {formatTideHeight(high)}{getTideUnitLabel()}
            </span>
          )}
          
          {shouldShowTideLevel && (
            <div 
              className={`absolute transition-all duration-500 flex items-center space-x-1`} 
              style={{ bottom: `${tidePercentage}%`, transform: 'translateY(50%)' }}
            >
              <div className={`w-2 h-[1px] ${tideColors.BACKGROUND} opacity-50`} />
              <span className={`${textColor} text-caption font-semibold tabular-nums`}>
                {formatTideHeight(level, getTideUnitLabel() === 'm' ? 2 : 1)}{getTideUnitLabel()}
              </span>
            </div>
          )}
          
          {belowLevel > LABEL_ROOM && (
            <span className="absolute text-hud-secondary text-caption tabular-nums" style={{ bottom: '0%' }}>
              {formatTideHeight(low)}{getTideUnitLabel()}
            </span>
          )}
        </div>
      </div>

      <div className="text-caption font-semibold tabular-nums mt-2 text-hud-secondary">
        {formatTideTime(timeLow)}
      </div>
    </div>
  );
};

export default ThreeDBoatTideLevelIndicator;