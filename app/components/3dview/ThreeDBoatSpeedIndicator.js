import { convertSpeedUnit, getSpeedUnitLabel } from '../context/OcearoContext';
import { useState, useMemo, useCallback } from 'react';
import { useSignalKPaths } from '../hooks/useSignalK';
import { useTranslation } from 'react-i18next';

// Define speed types and their corresponding SignalK paths
const SPEED_CONFIG = {
    SOG: 'navigation.speedOverGround',
    VMG: 'performance.velocityMadeGood',
    STW: 'navigation.speedThroughWater',
    POL: 'performance.polarSpeedRatio'
};

/** @param {{ inline?: boolean }} props  inline: the unit beside the figure (phones) */
const ThreeDBoatSpeedIndicator = ({ inline = false }) => {
    const { t } = useTranslation();
    const [speedType, setSpeedType] = useState('SOG');

    // Subscribe to all relevant speed paths
    const paths = useMemo(() => Object.values(SPEED_CONFIG), []);
    const skValues = useSignalKPaths(paths);

    // Use useMemo to derived available speed types from subscribed data
    const speedTypes = useMemo(() => {
        const types = {};
        for (const [type, path] of Object.entries(SPEED_CONFIG)) {
            const value = skValues[path];
            // Only include speed type if data is available
            if (value !== undefined && value !== null) {
                // Polar ratio is already a percentage/ratio, no need for speed conversion if it's POL
                types[type] = type === 'POL' ? value * 100 : convertSpeedUnit(value);
            }
        }
        return types;
    }, [skValues]);

    // Use the first available speed type as default if current type has no data
    const availableTypes = Object.keys(speedTypes);
    const currentSpeedType = speedTypes[speedType] !== undefined ? 
        speedType : 
        availableTypes[0];

    const currentSpeed = speedTypes[currentSpeedType];

    // Memoize the toggle function
    const toggleSpeedType = useCallback(() => {
        if (availableTypes.length === 0) return; // Don't toggle if no data available

        const currentIndex = availableTypes.indexOf(currentSpeedType);
        const nextIndex = (currentIndex + 1) % availableTypes.length;
        const nextType = availableTypes[nextIndex];
        setSpeedType(nextType);
    }, [availableTypes, currentSpeedType]);

    const speedTextColor = 'text-hud-main';

    if (inline) {
        return (
            <button type="button" onClick={toggleSpeedType} aria-label={t('hud.speed')} className="hud-halo flex items-baseline gap-1.5 select-none tabular-nums">
                <span className="text-[2.75rem] leading-none font-semibold tracking-tight text-hud-main">{Number.isFinite(currentSpeed) ? currentSpeed.toFixed(1) : '--'}</span>
                <span className="text-caption text-hud-secondary">
                    {currentSpeedType && currentSpeedType !== 'SOG' ? `${currentSpeedType} ` : ''}{currentSpeedType === 'POL' ? '%' : getSpeedUnitLabel()}
                </span>
            </button>
        );
    }

    // If no speed data is available at all
    if (availableTypes.length === 0) {
        return (
            <div className="mt-2 [@media(max-height:500px)]:mt-1.5 ml-2">
                <div className="text-hero [@media(max-height:500px)]:text-[2.5rem] font-medium text-hud-dim tracking-tight">--</div>
                <div className="text-caption font-semibold uppercase tracking-[0.2em] text-hud-muted ml-1">{t('common.na')}</div>
            </div>
        );
    }

    return (
        <div className="mt-2 [@media(max-height:500px)]:mt-1.5 ml-2 select-none group">
            <div
                className={`text-hero [@media(max-height:500px)]:text-[2.5rem] font-medium cursor-pointer tracking-tight drop-shadow-2xl transition-all duration-300 group-hover:scale-105 active:scale-95 ${speedTextColor}`}
                onClick={toggleSpeedType}
                role="button"
                tabIndex={0}
                aria-label={`Current speed: ${currentSpeed} ${currentSpeedType}. Click to change speed type.`}
            >
                {Number.isFinite(currentSpeed) ? currentSpeed.toFixed(1) : '--'}
            </div>
            <div className="flex items-center space-x-2 ml-1">
                <div className={`text-caption font-semibold uppercase tracking-[0.3em] text-hud-secondary`}>
                    {currentSpeedType}
                </div>
                <div className="h-[2px] w-4 bg-oBlue/40 rounded-full" />
                <div className={`text-caption font-bold uppercase tracking-widest text-hud-muted`}>
                    {currentSpeedType === 'POL' ? '%' : getSpeedUnitLabel()}
                </div>
            </div>
        </div>
    );
};

export default ThreeDBoatSpeedIndicator;