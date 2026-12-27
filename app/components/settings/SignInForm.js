import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import configService from './ConfigService';
import session from '../services/session';

const INPUT = 'w-full bg-hud-bg border border-hud rounded-xl px-4 py-3 text-hud-main focus:outline-none focus:border-oBlue/50 transition-colors';
const LABEL = 'text-caption font-semibold uppercase tracking-widest text-hud-secondary ml-1';
const BUTTON = 'px-4 py-3 rounded-xl text-label font-semibold uppercase tracking-widest border transition-colors disabled:opacity-40';

/** The live connections were opened with the former rights: open them again */
const restart = () => window.location.reload();

/**
 * Signs the display in to its Signal K server. The password is sent to the
 * server and forgotten: only the token it answers with is kept.
 */
const SignInForm = () => {
    const { t } = useTranslation();
    const [signedIn, setSignedIn] = useState(() => session.token() !== null);
    const [username, setUsername] = useState(() => configService.get('username') || '');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    // A name left without a token: the server no longer accepts the session
    const [message, setMessage] = useState(() => (!signedIn && configService.get('username') ? 'settings.sessionOver' : null));

    // An old password may be being exchanged for a token right now
    useEffect(() => {
        let mounted = true;
        session.ready().then(() => {
            if (!mounted || session.token() === null) return;
            setSignedIn(true);
            setMessage(null);
        });
        return () => { mounted = false; };
    }, []);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
            await session.signIn(username.trim(), password);
            restart();
        } catch (error) {
            setMessage(error.refused ? 'settings.signInRefused' : 'settings.signInFailed');
        } finally {
            setBusy(false);
        }
    };

    if (signedIn) {
        return (
            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-hud-bg">
                <span className="text-label font-medium text-hud-main truncate">{t('settings.signedInAs', { name: username })}</span>
                <button type="button" className={`${BUTTON} border-hud text-hud-secondary hover:text-hud-main`}
                    onClick={() => { session.signOut(); restart(); }}>
                    {t('settings.signOut')}
                </button>
            </div>
        );
    }

    return (
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={submit}>
            <div className="space-y-2">
                <label htmlFor="sk-username" className={LABEL}>{t('settings.username')}</label>
                <input id="sk-username" type="text" autoComplete="username" className={INPUT} value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="space-y-2">
                <label htmlFor="sk-password" className={LABEL}>{t('settings.password')}</label>
                <input id="sk-password" type="password" autoComplete="current-password" className={INPUT} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="md:col-span-2 flex items-center justify-between gap-4">
                <span role="status" className="text-label text-oRed">{message && t(message)}</span>
                <button type="submit" disabled={busy || !username.trim() || !password} className={`${BUTTON} bg-oBlue text-white border-oBlue`}>
                    {t('settings.signIn')}
                </button>
            </div>
        </form>
    );
};

export default SignInForm;
