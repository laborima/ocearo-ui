import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isBoardHost } from './utils/boardHost';

const TIMEOUT_MS = 10000;
const RETRY_MS = 30000;
// Some sites (Windy) refuse to answer another page, though they open in a frame:
// the forecast service then tells whether there is internet
const WITNESS = 'https://api.open-meteo.com/v1/forecast';

// no-cors: any answer will do, even one we cannot read
const answers = (url) => fetch(url, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });

/**
 * A page of another application or site. At sea there is often no internet: for
 * a page that needs it, a message then stands for the error page of the browser, and the page comes by
 * itself once it can be reached.
 */
const ExternalPage = ({ src }) => {
    const { t } = useTranslation();
    const [unreachable, setUnreachable] = useState(false);
    const { origin: site, host, hostname } = new URL(src, window.location.href);
    const onBoard = isBoardHost(hostname) || hostname === window.location.hostname;

    useEffect(() => {
        setUnreachable(false);
        if (onBoard) return undefined;
        let cancelled = false;
        let timer;
        const check = async () => {
            const answered = await Promise.any([answers(site), answers(WITNESS)]).then(() => true, () => false);
            if (cancelled) return;
            setUnreachable(!answered);
            if (!answered) timer = setTimeout(check, RETRY_MS);
        };
        check();
        return () => { cancelled = true; clearTimeout(timer); };
    }, [site, onBoard]);

    if (unreachable) {
        return (
            <div role="status" className="flex-grow flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-value font-semibold text-hud-main">{t('externalPage.unreachable')}</p>
                <p className="text-label text-hud-secondary max-w-md">{t('externalPage.explain', { site: host })}</p>
            </div>
        );
    }
    return <iframe className="flex-grow border-none" src={src} title="External Application" />;
};

export default ExternalPage;
