'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { patiently } from './components/utils/patiently';
import { useDrag } from '@use-gesture/react';
import { OcearoContextProvider } from './components/context/OcearoContext';
import { AISProvider } from './components/3dview/ais/AISContext';
import { WeatherContextProvider } from './components/context/WeatherContext';
import { TideContextProvider } from './components/context/TideContext';
import ErrorBoundary from './ErrorBoundary';
import PaneBoundary from './PaneBoundary';
import I18nProvider from './i18n/I18nProvider';
import VoyageRecorder from './components/replay/VoyageRecorder';
import { subscribeReplay } from './components/replay/replayEngine';
import { openVoyage, takeVoyageLink } from './components/replay/openVoyage';
import configService from './components/settings/ConfigService';
import { usePhoneHud } from './components/utils/phone';
import { toggleFullscreen } from './components/utils/fullscreen';
import { handleCallback as finishBomeaSignIn } from './components/services/BomeaService';

// Dynamically import components for code splitting
const RightPane = dynamic(() => patiently(() => import('./components/RightPane')), {
  loading: () => <div className="w-full h-full flex items-center justify-center">…</div>
});

const BottomNavigation = dynamic(() => patiently(() => import('./components/BottomNavigation')));

const AppMenu = dynamic(() => patiently(() => import('./components/AppMenu')));

const BoatReminder = dynamic(() => patiently(() => import('./components/boat/BoatReminder')));

const AlertStack = dynamic(() => patiently(() => import('./components/alarms/AlertStack')));

// Keep ThreeDMainView import dynamic with custom loading component
const ThreeDMainView = dynamic(() => patiently(() => import('./components/3dview/ThreeDMainView')), {
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="text-hud-main text-value">Loading 3D View...</div>
    </div>
  ),
  ssr: false // Disable server-side rendering for 3D components
});

// View mode constants
export const VIEW_MODES = {
    BOAT: 'boat',
    APP: 'app',
    SPLIT: 'split'
};

// Helper function to determine if screen is 15 inches or larger
const isLargeScreen = () => {
    // Common width for 15 inch laptops at typical resolution
    const fifteenInchPixelWidth = 1366;
    return window.innerWidth >= fifteenInchPixelWidth;
};

// Below this width the split view squeezes both panes into unusable strips
const SPLIT_MIN_WIDTH = 768;
const isNarrowScreen = () => typeof window !== 'undefined' && window.innerWidth < SPLIT_MIN_WIDTH;

// The saved layout, else the one that suits the screen
const initialViewMode = () => {
    const saved = configService.get('viewMode');
    if (Object.values(VIEW_MODES).includes(saved)) return saved;
    return isLargeScreen() ? VIEW_MODES.SPLIT : VIEW_MODES.BOAT;
};

const never = () => () => {};

export default function Home() {
    // False during the prerender and the hydration, which know neither the
    // screen nor the saved preferences
    const onClient = useSyncExternalStore(never, () => true, () => false);
    const nodeRef = useRef(null);
    
    // State management
    const [storedViewMode, setCurrentViewMode] = useState(null);
    if (onClient && storedViewMode === null) setCurrentViewMode(initialViewMode());
    // Phones: a split layout (saved on a bigger screen) shows the boat instead
    const [narrow, setNarrow] = useState(false);
    useEffect(() => {
        const update = () => setNarrow(isNarrowScreen());
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    const currentViewMode = storedViewMode === VIEW_MODES.SPLIT && narrow ? VIEW_MODES.BOAT : storedViewMode;
    const [rightView, setRightView] = useState(() => configService.getCurrentView() || 'navigation');
    const [showAppMenu, setShowAppMenu] = useState(false);
    const [isSettingsView, setIsSettingsView] = useState(false);
    const isSettingsViewRef = useRef(false);
    // The boat view of a phone has its own buttons, in place of the bottom bar
    const phoneHud = usePhoneHud();
    const phoneBoat = phoneHud && currentViewMode === VIEW_MODES.BOAT;

    // In development, unregister any stray service worker (e.g. one left over from a
    // previous PWA/SignalK deployment on the same origin). Such a SW intercepts Next's
    // HMR chunk requests, causing ChunkLoadError and an endless reload loop.
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations?.()
                .then((regs) => regs.forEach((r) => r.unregister()))
                .catch(() => {});
        }
    }, []);

    useEffect(() => {
        // Use debounced resize handler to improve performance
        let resizeTimer;
        const handleResize = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                // A user-saved layout wins over the automatic screen-size pick
                if (!isSettingsViewRef.current && !configService.get('viewMode')) {
                    setCurrentViewMode(isLargeScreen() ? VIEW_MODES.SPLIT : VIEW_MODES.BOAT);
                }
            }, 250); // Debounce resize events by 250ms
        };
        
        window.addEventListener('resize', handleResize);
        
        return () => {
            window.removeEventListener('resize', handleResize);
            clearTimeout(resizeTimer);
        };
    }, []);

    // Memoized callback functions to prevent unnecessary re-renders
    const toggleAppMenu = useCallback(() => {
        setShowAppMenu(prev => !prev);
    }, []);

    const toggleViewMode = useCallback((view) => {
        setCurrentViewMode(view);
        configService.set('viewMode', view);
    }, []);

    const bind = useDrag(({ movement: [x] }) => {
        const totalWidth = window.innerWidth;
        const threshold = totalWidth / 5;

        if (x > threshold) {
            toggleViewMode(VIEW_MODES.BOAT);
        } else if (x < -threshold) {
            toggleViewMode(VIEW_MODES.APP);
        } else if (!isNarrowScreen()) {
            toggleViewMode(VIEW_MODES.SPLIT);
        }
    }, { axis: 'x' });

    const handleSetRightView = useCallback((view) => {
        // Another view picked from the bottom bar: the app menu would stay on top of it
        setShowAppMenu(false);
        // From the boat alone, an app opens beside it (phones: instead of it)
        if (currentViewMode === VIEW_MODES.BOAT) {
            toggleViewMode(narrow ? VIEW_MODES.APP : VIEW_MODES.SPLIT);
        }
        setRightView(view);
        configService.setCurrentView(view);
    }, [currentViewMode, toggleViewMode, narrow]);

    // Back from Bomea's approval page with a code: finish the sign-in and show its settings
    useEffect(() => {
        finishBomeaSignIn()
            .then((done) => {
                if (!done) return;
                setRightView('settings');
                configService.setCurrentView('settings');
                // From the boat alone, the settings would stay hidden
                setCurrentViewMode((mode) => (isNarrowScreen() ? VIEW_MODES.APP : mode === VIEW_MODES.BOAT ? VIEW_MODES.SPLIT : mode));
                // Settings are long: straight to Bomea's part
                setTimeout(() => document.getElementById('bomea')?.scrollIntoView({ block: 'start' }), 600);
            })
            .catch((e) => console.error('Bomea sign-in:', e.message));
    }, []);

    // A link to a voyage, from Bomea's logbook: replay it, or show the ones there are
    useEffect(() => {
        const start = takeVoyageLink();
        if (start === null) return;
        openVoyage(start).then((opened) => {
            if (opened) return;
            setRightView('logbook');
            configService.setCurrentView('logbook');
            setCurrentViewMode((mode) => (isNarrowScreen() ? VIEW_MODES.APP : mode === VIEW_MODES.BOAT ? VIEW_MODES.SPLIT : mode));
        });
    }, []);

    // A voyage replay plays in the 3D view: bring it on screen
    useEffect(() => subscribeReplay((replay) => {
        if (replay.active && currentViewMode === VIEW_MODES.APP) toggleViewMode(VIEW_MODES.SPLIT);
    }), [currentViewMode, toggleViewMode]);

    const previousViewModeRef = useRef(null);
    const previousRightViewRef = useRef(null);

    const toggleSettings = useCallback(() => {
        if (rightView === 'settings') {
            isSettingsViewRef.current = false;
            setIsSettingsView(false);

            const previousRightView = previousRightViewRef.current || 'navigation';
            setRightView(previousRightView);
            configService.setCurrentView(previousRightView);
            toggleViewMode(previousViewModeRef.current || VIEW_MODES.BOAT);
        } else {
            previousViewModeRef.current = currentViewMode;
            previousRightViewRef.current = rightView;
            isSettingsViewRef.current = true;
            setIsSettingsView(true);
            handleSetRightView('settings');
            // Settings is transient: switch layout without persisting it
            setCurrentViewMode(VIEW_MODES.APP);
        }
    }, [rightView, currentViewMode, toggleViewMode, handleSetRightView]);

    /**
     * The VIEW button: the boat full screen, or the boat beside the app (a
     * phone has no room for both: the boat, or the app). From the settings it
     * closes them and goes back to the boat.
     */
    const toggleLayout = useCallback(() => {
        if (rightView === 'settings') {
            isSettingsViewRef.current = false;
            setIsSettingsView(false);
            const previousRightView = previousRightViewRef.current || 'navigation';
            setRightView(previousRightView);
            configService.setCurrentView(previousRightView);
            toggleViewMode(VIEW_MODES.BOAT);
            return;
        }
        if (currentViewMode === VIEW_MODES.BOAT) {
            toggleViewMode(narrow ? VIEW_MODES.APP : VIEW_MODES.SPLIT);
        } else {
            toggleViewMode(VIEW_MODES.BOAT);
        }
    }, [rightView, currentViewMode, narrow, toggleViewMode]);

    useEffect(() => {
        if (rightView === 'settings') {
            if (!isSettingsViewRef.current) {
                isSettingsViewRef.current = true;
                setIsSettingsView(true);
            }
            return;
        }

        if (isSettingsViewRef.current) {
            isSettingsViewRef.current = false;
            setIsSettingsView(false);
        }
    }, [rightView]);

    // Memoize layout classes to prevent unnecessary recalculations
    const layoutClasses = useMemo(() => {
        if (currentViewMode === null) return {}; // Early return during first render
        
        return {
            leftPane: `transition-all duration-300 ${
                currentViewMode === VIEW_MODES.BOAT 
                    ? 'w-full' 
                    : currentViewMode === VIEW_MODES.APP 
                        ? 'hidden' 
                        : 'w-2/5'
            } bg-leftPaneBg h-full relative`,
            rightPane: `transition-all duration-300 ${
                currentViewMode === VIEW_MODES.APP 
                    ? 'w-full' 
                    : currentViewMode === VIEW_MODES.BOAT 
                        ? 'hidden' 
                        : 'w-3/5'
            } h-full bg-rightPaneBg`
        };
    }, [currentViewMode]);

    // Handle client-side rendering
    if (!onClient) {
        // Return a skeleton layout that matches your app's structure
        return (
            <div className="h-[100dvh] bg-hud-bg flex items-center justify-center">
                <div className="animate-pulse text-hud-main">…</div>
            </div>
        );
    }

    return (
        <ErrorBoundary>
            <I18nProvider>
            <OcearoContextProvider>
                {/* Single shared AIS connection, opened only while an AIS view is shown */}
                <VoyageRecorder />
                <AISProvider>
                <WeatherContextProvider>
                <TideContextProvider>
                    {/* Safe-area insets: notch, rounded corners and home indicator of an
                        iPhone running Ocearo from the home screen (0 everywhere else). The
                        boat view of a phone goes to the edges and keeps clear by itself */}
                    <div className={`h-[100dvh] flex flex-col bg-hud-bg relative overflow-hidden ${phoneBoat ? '' : 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'}`}>
                        <div className="flex flex-1 min-h-0">
                            <div className={layoutClasses.leftPane}>
                                {/* Pause the 3D render loop when the boat view is hidden (APP mode)
                                    so it doesn't keep burning GPU on low-power devices. */}
                                <PaneBoundary view="Boat">
                                <ThreeDMainView active={currentViewMode !== VIEW_MODES.APP} fullscreen={currentViewMode === VIEW_MODES.BOAT} phoneHud={phoneHud} onApps={toggleAppMenu} />
                                </PaneBoundary>
                            </div>

                            {!phoneHud && <div 
                                ref={nodeRef} 
                                {...bind()} 
                                className="handle w-1 bg-leftPaneBg h-full cursor-col-resize transition-all duration-200 flex items-center justify-center touch-none"
                            >
                                <div className="rounded-full w-3 bg-hud-dim h-40 transition-all duration-200 hover:bg-hud-muted border border-hud" />
                            </div>}

                            <div className={layoutClasses.rightPane}>
                                <PaneBoundary view={rightView}>
                                    <RightPane view={rightView} />
                                </PaneBoundary>
                            </div>
                        </div>

                        {!phoneBoat && <div className="w-full h-16 min-h-16 bg-leftPaneBg border-t border-hud flex items-center justify-center shrink-0">
                            <BottomNavigation
                                setRightView={handleSetRightView}
                                toggleAppMenu={toggleAppMenu}
                                toggleSettings={toggleSettings}
                                toggleLayout={toggleLayout}
                            />
                        </div>}

                        <BoatReminder phone={phoneBoat} />
                        <AlertStack phone={phoneBoat} />

                        {showAppMenu && (
                            <AppMenu
                                currentViewMode={currentViewMode}
                                canSplit={!narrow}
                                toggleViewMode={toggleViewMode}
                                handleSetRightView={handleSetRightView}
                                toggleSettings={toggleSettings}
                                toggleFullscreen={toggleFullscreen}
                                phone={phoneBoat}
                                setShowAppMenu={setShowAppMenu}
                            />
                        )}
                    </div>
                </TideContextProvider>
                </WeatherContextProvider>
                </AISProvider>
            </OcearoContextProvider>
            </I18nProvider>
        </ErrorBoundary>
    );
}