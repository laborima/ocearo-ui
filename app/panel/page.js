'use client';
import { useSyncExternalStore } from 'react';
import ErrorBoundary from '../ErrorBoundary';
import I18nProvider from '../i18n/I18nProvider';
import { OcearoContextProvider } from '../components/context/OcearoContext';
import { TideContextProvider } from '../components/context/TideContext';
import InfoPanel from '../components/panel/InfoPanel';
import configService from '../components/settings/ConfigService';
import { THEME_MODES } from '../components/theme/themes';
import { SUPPORTED_LANGUAGES } from '../i18n/i18n';

const never = () => () => {};

// A screen without a keyboard is set by its address: panel.html?lang=fr&theme=auto
let applied = false;
const applyAddress = () => {
    if (applied) return true;
    applied = true;
    const asked = new URLSearchParams(window.location.search);
    const lang = asked.get('lang');
    const theme = asked.get('theme');
    if (SUPPORTED_LANGUAGES.some(({ code }) => code === lang)) configService.set('language', lang);
    if (THEME_MODES.includes(theme)) configService.set('theme', theme);
    return true;
};

export default function Panel() {
    const onClient = useSyncExternalStore(never, applyAddress, () => false);
    if (!onClient) return null;
    return (
        <ErrorBoundary>
            <I18nProvider>
                <OcearoContextProvider>
                    <TideContextProvider>
                        <InfoPanel />
                    </TideContextProvider>
                </OcearoContextProvider>
            </I18nProvider>
        </ErrorBoundary>
    );
}
