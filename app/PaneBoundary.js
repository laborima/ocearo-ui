import React from 'react';
import { useTranslation } from 'react-i18next';
import { failedAsset, retryDelay } from './paneRetry';

// Working that long, the next failure is a new one
const STABLE_MS = 60000;

const PaneFailed = () => {
    const { t } = useTranslation();
    return (
        <div role="status" className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center bg-hud-bg text-hud-main">
            <p className="text-value font-semibold">{t('paneFailed.title')}</p>
            <p className="text-label text-hud-secondary max-w-md">{t('paneFailed.explain')}</p>
            <button type="button" onClick={() => window.location.reload()}
                className="px-4 py-3 rounded-xl bg-oBlue text-white text-label font-semibold">
                {t('paneFailed.reload')}
            </button>
        </div>
    );
};

/**
 * Keeps the failure of one pane to itself: the rest of the display, the alarms
 * first, goes on, and the pane is tried again by itself.
 */
class PaneBoundary extends React.Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error) {
        console.error(`${this.props.view} view failed:`, error);
        const now = Date.now();
        if (now - (this.retriedAt ?? 0) > STABLE_MS) this.attempt = 0;
        const file = failedAsset(error);
        clearTimeout(this.timer);
        this.timer = setTimeout(async () => {
            if (file) await import('./components/3dview/clearAsset').then((m) => m.default(file)).catch(() => {});
            this.retriedAt = Date.now();
            this.setState({ failed: false });
        }, retryDelay(this.attempt++));
    }

    // Another view is another chance
    componentDidUpdate(previous) {
        if (previous.view === this.props.view || !this.state.failed) return;
        clearTimeout(this.timer);
        this.setState({ failed: false });
    }

    componentWillUnmount() {
        clearTimeout(this.timer);
    }

    render() {
        return this.state.failed ? <PaneFailed /> : this.props.children;
    }
}

export default PaneBoundary;
