import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const TIMEOUT_MS = 10000;
const RETRY_MS = 30000;

/**
 * A page of another application or site. At sea there is often no internet: a
 * message then stands for the error page of the browser, and the page comes by
 * itself once it can be reached.
 */
const ExternalPage = ({ src }) => {
    const { t } = useTranslation();
    const [unreachable, setUnreachable] = useState(false);
    const site = new URL(src, window.location.href).origin;

    useEffect(() => {
        let cancelled = false;
        let timer;
        const check = async () => {
            // no-cors: any answer will do, even one we cannot read
            const answered = await fetch(site, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) })
                .then(() => true, () => false);
            if (cancelled) return;
            setUnreachable(!answered);
            if (!answered) timer = setTimeout(check, RETRY_MS);
        };
        check();
        return () => { cancelled = true; clearTimeout(timer); };
    }, [site]);

    if (unreachable) {
        return (
            <div role="status" className="flex-grow flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-value font-semibold text-hud-main">{t('externalPage.unreachable')}</p>
                <p className="text-label text-hud-secondary max-w-md">{t('externalPage.explain', { site: new URL(site).host })}</p>
            </div>
        );
    }
    return <iframe className="flex-grow border-none" src={src} title="External Application" />;
};

export default ExternalPage;
