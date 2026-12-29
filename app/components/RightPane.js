import React, { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { patiently } from './utils/patiently';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSignalKPath } from './hooks/useSignalK';
import configService from './settings/ConfigService';
import ExternalPage from './ExternalPage';

/**
 * Loading fallback component used by dynamic imports.
 */
const LoadingFallback = ({ messageKey }) => {
    const { t } = useTranslation();
    return (
        <div className="w-full h-full flex items-center justify-center text-hud-main">
            {t(messageKey)}
        </div>
    );
};

// Dynamic imports for lazy-loaded components
const HelpView = dynamic(() => patiently(() => import('./docviewer/HelpView')), {
  loading: () => <LoadingFallback messageKey="common.loadingDocuments" />
});

const ConfigPage = dynamic(() => patiently(() => import('./settings/ConfigPage')), {
  loading: () => <LoadingFallback messageKey="common.loadingSettings" />
});

const MediaPlayer = dynamic(() => patiently(() => import('./mediaplayer/MediaPlayer')), {
  loading: () => <LoadingFallback messageKey="common.loadingMediaPlayer" />
});

const BatteryMonitor = dynamic(() => patiently(() => import('./battery/BatteryMonitor')), {
  loading: () => <LoadingFallback messageKey="common.loadingBatteryMonitor" />
});

const MotorView = dynamic(() => patiently(() => import('./engines/MotorView')), {
  loading: () => <LoadingFallback messageKey="common.loadingEngineMonitor" />
});

const Dashboard = dynamic(() => patiently(() => import('./dashboard/Dashboard')), {
  loading: () => <LoadingFallback messageKey="common.loadingDashboard" />
});

const LogbookView = dynamic(() => patiently(() => import('./logbook/LogbookView')), {
  loading: () => <LoadingFallback messageKey="common.loadingLogbook" />
});

const AutopilotView = dynamic(() => patiently(() => import('./autopilot/AutopilotView')), {
  loading: () => <LoadingFallback messageKey="common.loadingAutopilot" />
});

const DebugView = dynamic(() => patiently(() => import('./debug/DebugView')), {
  loading: () => <LoadingFallback messageKey="common.loading" />
});


// Constants
const POSITION_CHANGE_THRESHOLD = 0.01;
const DEFAULT_POSITION = {
    latitude: 46.1591,
    longitude: -1.1522
};

// Where the boat is to within 5 km or so: enough for a weather map, and not
// for the site to know which berth or anchorage
const area = (degrees) => degrees.toFixed(1);

// External URLs configuration
const EXTERNAL_URLS = {
    navigation: (signalkUrl) => {
        if (!signalkUrl || signalkUrl.includes('localhost:3000')) {
            return null;
        }
        return `${signalkUrl}/@signalk/freeboard-sk/`;
    },
    instrument: (signalkUrl) => `${signalkUrl}/@mxtommy/kip/`,
    dashboard: (signalkUrl) => signalkUrl.replace(':3000', ':3001') + '/grafana',
    webcam1: () => 'https://pv.viewsurf.com/2080/Chatelaillon-Port?i=NzU4Mjp1bmRlZmluZWQ',
    webcam2: () => 'https://pv.viewsurf.com/1478/Chatelaillon-Plage?i=NTkyMDp1bmRlZmluZWQ',
    weather: (_, position) => position && `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=°C&metricWind=kt&zoom=10&overlay=wind&product=ecmwf&level=surface&lat=${area(position.latitude)}&lon=${area(position.longitude)}&message=true`
};

const RightPane = ({ view }) => {
    const { t } = useTranslation();
    const [myPosition, setMyPosition] = useState(DEFAULT_POSITION);
    const config = configService.getAll();
    const signalkUrl = configService.getSignalKUrl();

    // Use subscription model for position updates
    const skPosition = useSignalKPath('navigation.position');

    // Pages open at the position of the boat: only a real move opens them again
    const located = Number.isFinite(skPosition?.latitude) && Number.isFinite(skPosition?.longitude);
    const moved = located && (Math.abs(myPosition.latitude - skPosition.latitude) > POSITION_CHANGE_THRESHOLD
        || Math.abs(myPosition.longitude - skPosition.longitude) > POSITION_CHANGE_THRESHOLD);
    if (moved) setMyPosition(skPosition);

    // URL generation
    const iframeSrc = useMemo(() => {
        // Check if there's a custom URL for this view
        const config = configService.getAll();
        const customUrls = config.customExternalUrls || {};
        
        // Use custom URL if available and custom URLs are enabled
        if (config.showCustomUrls && customUrls[view]) {
            try {
                // If custom URL is a function string, evaluate it
                if (typeof customUrls[view] === 'string' && customUrls[view].includes('${signalkUrl}')) {
                    return customUrls[view].replace('${signalkUrl}', signalkUrl)
                        .replace('${latitude}', myPosition?.latitude || DEFAULT_POSITION.latitude)
                        .replace('${longitude}', myPosition?.longitude || DEFAULT_POSITION.longitude);
                }
                // Otherwise just use it as a static URL
                return customUrls[view];
            } catch (err) {
                console.error('Error using custom URL:', err);
                // Fall back to default URL generator
            }
        }
        
        // Use default URL generator
        const urlGenerator = EXTERNAL_URLS[view];
        if (!urlGenerator) return null;

        try {
            return urlGenerator(signalkUrl, myPosition);
        } catch (err) {
            // Don't call setState during render — fall back to the "failed to load" UI below.
            console.error('Error generating URL:', err);
            return null;
        }
    }, [view, myPosition, signalkUrl]);

    // Views that manage their own internal scrolling (flex layout with overflow-auto content area)
    const FULL_HEIGHT_VIEWS = ['motor', 'logbook', 'autopilot', 'battery', 'dashboard', 'debug'];

    // Render component based on view type
    const renderContent = () => {
        switch (view) {
            case 'manual':
                // Relative to the page: the app is served under a prefix (/ocearo-ui)
                return <HelpView path="./docs" />;
            case 'settings':
                return <ConfigPage />;
            case 'mediaplayer':
                return <MediaPlayer />;
            case 'battery':
                return <BatteryMonitor />;
            case 'motor':
                return <MotorView />;
            case 'dashboard':
                return <Dashboard />;
            case 'logbook':
                return <LogbookView />;
            case 'autopilot':
                return <AutopilotView />;
            case 'debug':
                return <DebugView />;
            default:
                if (!iframeSrc) {
                    return (
                        <div className="text-hud-muted p-4 text-label">
                            {t('errors.failedToLoadExternal')}
                        </div>
                    );
                }
                return <ExternalPage src={iframeSrc} />;
        }
    };

    const isFullHeight = FULL_HEIGHT_VIEWS.includes(view);

    return (
        <div className="flex flex-col w-full h-full overflow-hidden bg-hud-bg backdrop-blur-sm relative z-0">
            <AnimatePresence mode="wait">
                <motion.div
                    key={view}
                    initial={{ opacity: 0, x: 10, scale: 0.99 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -10, scale: 0.99 }}
                    transition={{ 
                        duration: 0.4, 
                        ease: [0.16, 1, 0.3, 1] // Custom ease-out cubic for "gliding" feel
                    }}
                    style={{ flex: '1 1 0%', minHeight: 0 }}
                    className={`flex flex-col w-full absolute inset-0 ${isFullHeight ? 'overflow-hidden' : 'overflow-auto'}`}
                >
                    {renderContent()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default RightPane;