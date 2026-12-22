import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const CSS_COLORS = {
  oRed: 'var(--color-oRed)',
  oYellow: 'var(--color-oYellow)',
  oGreen: 'var(--color-oGreen)',
  oGray: 'var(--color-oGray)',
};

/** Whether a sensor gives something to show */
export const hasReading = (value) => value !== null && value !== undefined && value !== '' && value !== 'N/A'
  && !(typeof value === 'number' && Number.isNaN(value));

/**
 * A titled group of gauges (elements with `label` and `value`): only the ones
 * whose sensor answers, nothing at all when none does. The silent ones are
 * named together in SilentSensors: a screen of N/A hides the readings.
 */
export const GaugeGroup = ({ title, icon, iconClass = 'text-oBlue', min = '11rem', children }) => {
  const shown = React.Children.toArray(children).filter((gauge) => hasReading(gauge.props.value));
  if (!shown.length) return null;
  return (
    <section>
      {title && (
        <h3 className="text-caption font-semibold text-hud-secondary mb-2 uppercase tracking-widest flex items-center">
          {icon && <FontAwesomeIcon icon={icon} className={`mr-2 text-xs ${iconClass}`} />}
          {title}
        </h3>
      )}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}, 100%), 1fr))` }}>{shown}</div>
    </section>
  );
};

/** @param {{ title: string, groups: Array<{ name?: string, gauges: React.ReactElement[] }> }} props */
export const SilentSensors = ({ title, groups }) => {
  const rows = groups.map(({ name, gauges }) => ({
    name, labels: gauges.filter((gauge) => !hasReading(gauge.props.value)).map((gauge) => gauge.props.label),
  })).filter((row) => row.labels.length);
  if (!rows.length) return null;
  return (
    <div className="tesla-card">
      <div className="text-caption font-semibold uppercase tracking-widest text-hud-secondary mb-2">{title}</div>
      <ul className="space-y-1 text-caption text-hud-muted">
        {rows.map((row) => (
          <li key={row.name || row.labels[0]}>
            {row.name && <span className="font-semibold text-hud-secondary">{row.name} · </span>}
            {row.labels.join(', ')}
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * Circular gauge component for displaying numeric values with visual arc
 */
export const CircularGauge = ({ 
  label, 
  value, 
  unit, 
  min = 0, 
  max = 100, 
  icon, 
  warningThreshold,
  criticalThreshold,
  size = 120,
  showValue = true,
  reversed = false
}) => {
  const displayValue = (value === null || value === undefined || isNaN(value)) ? 'N/A' : value;
  const hasValue = displayValue !== 'N/A';

  const percentage = hasValue ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  // `reversed` = lower-is-worse metrics (oil/fuel pressure, battery voltage, fuel level)
  const isCritical = hasValue && criticalThreshold !== undefined && (reversed ? value <= criticalThreshold : value >= criticalThreshold);
  const isWarning = hasValue && warningThreshold !== undefined && (reversed ? value <= warningThreshold : value >= warningThreshold);

  const getColor = () => {
    if (!hasValue) return CSS_COLORS.oGray;
    if (isCritical) return CSS_COLORS.oRed;
    if (isWarning) return CSS_COLORS.oYellow;
    return CSS_COLORS.oGreen;
  };

  const color = getColor();
  const pulse = isCritical || (!reversed && percentage >= 90);

  return (
    <div className="tesla-card tesla-hover flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg style={{ width: size, height: size }} className="transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="var(--hud-border)"
            strokeWidth="6"
          />
          {/* Progress circle */}
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 40}`}
            strokeDashoffset={`${hasValue ? 2 * Math.PI * 40 * (1 - percentage / 100) : 2 * Math.PI * 40}`}
            className="transition-all duration-1000"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {icon && <FontAwesomeIcon icon={icon} className="text-hud-muted text-sm mb-1" />}
          {showValue && (
            <div className={`text-value font-semibold tracking-tight gliding-value ${hasValue ? 'text-hud-main' : 'text-hud-muted'} ${pulse ? 'animate-soft-pulse' : ''}`}>
              {displayValue}
            </div>
          )}
          {showValue && hasValue && unit && (
            <div className="text-caption font-semibold text-hud-secondary uppercase tracking-widest">{unit}</div>
          )}
        </div>
      </div>

      <div className="text-hud-muted text-caption font-semibold mt-1 text-center uppercase tracking-widest">{label}</div>
    </div>
  );
};

/**
 * Horizontal bar gauge component
 */
export const BarGauge = ({ 
  label, 
  value, 
  unit, 
  min = 0, 
  max = 100, 
  icon,
  warningThreshold,
  criticalThreshold,
  showMinMax = false,
  reversed = false
}) => {
  const displayValue = (value === null || value === undefined || isNaN(value)) ? 'N/A' : `${value}${unit ? ` ${unit}` : ''}`;
  const hasValue = displayValue !== 'N/A';

  const percentage = hasValue ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  // `reversed` = lower-is-worse metrics
  const isCritical = hasValue && criticalThreshold !== undefined && (reversed ? value <= criticalThreshold : value >= criticalThreshold);
  const isWarning = hasValue && warningThreshold !== undefined && (reversed ? value <= warningThreshold : value >= warningThreshold);

  const getColor = () => {
    if (!hasValue) return 'bg-hud-elevated';
    if (isCritical) return 'bg-oRed';
    if (isWarning) return 'bg-oYellow';
    return 'bg-oGreen';
  };

  const pulse = isCritical || (!reversed && percentage >= 90);

  return (
    <div className="tesla-card tesla-hover">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center text-hud-muted text-caption font-semibold uppercase tracking-widest">
          {icon && <FontAwesomeIcon icon={icon} className="mr-2 fa-fw opacity-50" />}
          {label}
        </div>
        <div className={`font-semibold text-value gliding-value ${hasValue ? 'text-hud-main' : 'text-hud-dim'} ${pulse ? 'animate-soft-pulse' : ''}`}>
          {displayValue}
        </div>
      </div>

      <div className="relative w-full bg-hud-elevated rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${getColor()}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      
      {showMinMax && (
        <div className="flex justify-between text-caption font-semibold text-hud-dim mt-2 uppercase tracking-tighter">
          <span>{min}</span>
          <span>{max}</span>
        </div>
      )}
    </div>
  );
};

/**
 * Compact data field with icon and color status
 */
export const CompactDataField = ({ 
  label, 
  value, 
  unit, 
  icon, 
  warningThreshold,
  criticalThreshold,
  reversed = false
}) => {
  // Strings (e.g. "74–78" ranges) are shown as-is; only reject missing/NaN numbers
  const displayValue = (value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value))) ? 'N/A' : value;
  const hasValue = displayValue !== 'N/A';
  
  const getColor = () => {
    if (!hasValue) return 'text-hud-dim';
    if (reversed) {
      if (criticalThreshold !== undefined && value <= criticalThreshold) return 'text-oRed';
      if (warningThreshold !== undefined && value <= warningThreshold) return 'text-oYellow';
    } else {
      if (criticalThreshold !== undefined && value >= criticalThreshold) return 'text-oRed';
      if (warningThreshold !== undefined && value >= warningThreshold) return 'text-oYellow';
    }
    return 'text-oGreen';
  };
  
  return (
    <div className="tesla-card tesla-hover flex items-center justify-between gap-3">
      {/* Long labels wrap on two lines; the value never wraps nor gets clipped */}
      <div className="flex items-center min-w-0 text-hud-muted text-caption font-semibold uppercase tracking-widest leading-snug">
        {icon && <FontAwesomeIcon icon={icon} className="mr-2 fa-fw opacity-50 shrink-0" />}
        <span className="min-w-0">{label}</span>
      </div>
      <div className={`shrink-0 whitespace-nowrap font-semibold text-value gliding-value ${getColor()} ${(criticalThreshold && (reversed ? value <= criticalThreshold : value >= criticalThreshold)) ? 'animate-soft-pulse' : ''}`}>
        {displayValue !== 'N/A' ? `${displayValue}${unit ? ` ${unit}` : ''}` : 'N/A'}
      </div>
    </div>
  );
};

/**
 * Simple sparkline chart component
 */
export const MiniSparkline = ({ 
  data = [], 
  width = 100, 
  height = 30, 
  color = CSS_COLORS.oGreen,
  showDots = false
}) => {
  if (!data || data.length === 0) {
    return (
      <div 
        className="flex items-center justify-center bg-hud-elevated rounded-xl" 
        style={{ width, height }}
      >
        <span className="text-caption text-hud-dim">No data</span>
      </div>
    );
  }
  
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  
  const points = data.map((value, index) => {
    const x = data.length === 1 ? width / 2 : (index / (data.length - 1)) * width;
    const y = height - ((value - min) / range) * height;
    return { x, y };
  });
  
  const pathData = points.map((point, index) => 
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
  ).join(' ');
  
  return (
    <svg width={width} height={height} className="overflow-visible">
      <path
        d={pathData}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showDots && points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r="2"
          fill={color}
        />
      ))}
    </svg>
  );
};

/**
 * Large display gauge for primary metrics (RPM, Speed, etc.)
 */
export const PrimaryGauge = ({ 
  label, 
  value, 
  unit, 
  icon, 
  max = 100,
  warningThreshold,
  criticalThreshold,
  reversed = false
}) => {
  const displayValue = (value === null || value === undefined || isNaN(value)) ? 'N/A' : Math.round(value);
  const hasValue = displayValue !== 'N/A';

  // `reversed` = lower-is-worse metrics
  const isCritical = hasValue && criticalThreshold !== undefined && (reversed ? value <= criticalThreshold : value >= criticalThreshold);
  const isWarning = hasValue && warningThreshold !== undefined && (reversed ? value <= warningThreshold : value >= warningThreshold);

  const getColor = () => {
    if (!hasValue) return 'text-hud-muted';
    if (isCritical) return 'text-oRed';
    if (isWarning) return 'text-oYellow';
    return 'text-oGreen';
  };

  const percentage = hasValue ? Math.min(100, (value / max) * 100) : 0;
  const pulse = isCritical || (!reversed && percentage >= 90);

  return (
    <div className="tesla-card text-center tesla-hover">
      {icon && (
        <FontAwesomeIcon icon={icon} className="text-lg text-hud-muted mb-2 opacity-50" />
      )}
      <div className={`text-hero font-medium mb-1 tracking-tight gliding-value ${getColor()} ${pulse ? 'animate-soft-pulse' : ''}`}>
        {displayValue}
      </div>
      {hasValue && unit && (
        <div className="text-hud-secondary text-caption font-semibold uppercase tracking-widest mb-2">{unit}</div>
      )}
      <div className="text-hud-muted text-caption font-semibold uppercase tracking-widest mb-3">{label}</div>
      
      <div className="w-full bg-hud-elevated rounded-full h-1 overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${
            hasValue ?
              (isCritical ? 'bg-oRed' :
               isWarning ? 'bg-oYellow' :
               'bg-oGreen')
            : 'bg-hud-elevated'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
