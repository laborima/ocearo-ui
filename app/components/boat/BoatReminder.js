'use client';
import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { patiently } from '../utils/patiently';
import { useTranslation } from 'react-i18next';
import { isPostponed, openBoatPage, remindLater, startBoat, useBoat } from './boatStore';

const BoatPage = dynamic(() => patiently(() => import('./BoatPage')));

/**
 * One reminder while nobody has said which boat this is, in place of the
 * laylines, performance and danger zones that depend on her; and the page to
 * enter her, over any view.
 */
const BoatReminder = ({ phone }) => {
    const { t } = useTranslation();
    const { boat, ready, open } = useBoat();
    useEffect(() => startBoat(), []);

    if (open) return <BoatPage />;
    if (boat || !ready || isPostponed()) return null;
    const place = phone ? 'left-3 right-3 bottom-[calc(8.25rem+env(safe-area-inset-bottom))]' : 'left-1/2 -translate-x-1/2 bottom-20 w-[min(36rem,calc(100%-2rem))]';
    return (
        <div role="status" className={`absolute z-30 ${place} bg-hud-menu text-hud-main border border-oYellow rounded-2xl shadow-2xl px-4 py-3 flex flex-wrap items-center gap-3`}>
            <div className="flex-1 min-w-48">
                <div className="text-label font-bold">{t('boat.reminder')}</div>
                <div className="text-caption text-hud-muted">{t('boat.reminderDesc')}</div>
            </div>
            <button type="button" className="min-h-11 px-4 rounded-xl text-label font-bold text-hud-secondary" onClick={remindLater}>{t('boat.later')}</button>
            <button type="button" className="min-h-11 px-4 rounded-xl text-label font-bold bg-oBlue text-white" onClick={openBoatPage}>{t('boat.title')}</button>
        </div>
    );
};

export default BoatReminder;
