'use client';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { openBoatPage, useBoat } from './boatStore';

/** The boat on board, in the settings */
const BoatSection = () => {
    const { t } = useTranslation();
    const { boat, shared } = useBoat();
    return (
        <section className="tesla-card space-y-4">
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-label font-semibold uppercase tracking-widest text-hud-main/90">{t('boat.title')}</h2>
                <div className="h-[1px] flex-grow bg-hud-border mx-4" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-label font-bold">{boat ? boat.model || t(`boat.${boat.type}`) : t('boat.reminder')}</div>
                    <div className="text-caption text-hud-muted">{t(!boat ? 'boat.reminderDesc' : shared ? 'boat.shared' : 'boat.kept')}</div>
                    {boat && !boat.polar && boat.type !== 'motor' && <div className="text-caption text-hud-muted">{t('boat.polarNone')} · {t('boat.polarHidden')}</div>}
                </div>
                <button type="button" className="min-h-11 px-4 py-2 rounded-xl text-label font-bold bg-oBlue text-white" onClick={openBoatPage}>{t(boat ? 'boat.edit' : 'boat.title')}</button>
            </div>
        </section>
    );
};

export default BoatSection;
