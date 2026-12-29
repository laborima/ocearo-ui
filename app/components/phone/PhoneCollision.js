import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { patiently } from '../utils/patiently';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTriangleExclamation, faVolumeHigh, faVolumeXmark } from '@fortawesome/free-solid-svg-icons';
import useCourseAdvice from '../hooks/useCourseAdvice';
import { formatAdvice } from '../3dview/fsd/adviceText';
import { formatDistance } from '../mob/MobAlert';

const AdvicePanel = dynamic(() => patiently(() => import('../3dview/AdvicePanel')));

const SOUND_BUTTON = 'shrink-0 w-11 h-11 rounded-xl bg-black/25 flex items-center justify-center text-xl';

/**
 * We must keep clear: what to do, of whom, how far and how soon, in one
 * banner. A tap unfolds the rule, and the advice with its pilot button.
 *
 * @param {{ encounter: { target, role }, others: number, soundReady: boolean, onSilence: Function|null }} props
 */
const PhoneCollision = ({ encounter: { target, role }, others, soundReady, onSilence }) => {
    const { t } = useTranslation();
    const advice = useCourseAdvice();
    const [open, setOpen] = useState(false);
    const avoid = advice?.kind === 'avoid';
    const facts = [
        target.name,
        Number.isFinite(target.distanceMeters) && formatDistance(target.distanceMeters),
        target.tcpaSeconds > 0 && `${Math.max(1, Math.round(target.tcpaSeconds / 60))} min`,
        others > 0 && `+${others}`,
    ].filter(Boolean).join(' · ');

    return (
        <div className="hud-stack flex flex-col gap-2">
            <div role="alert" className="rounded-2xl pl-3 pr-1 py-1 flex items-center gap-2 text-onAccent shadow-2xl"
                // The theme's keep-clear orange, dark enough for white text
                style={{ background: '#a84f0c' }}>
                <button type="button" className="flex-1 min-w-0 min-h-11 flex items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
                    <FontAwesomeIcon icon={faTriangleExclamation} className="text-xl" />
                    <span className="min-w-0 leading-tight">
                        <span className="block text-label font-bold line-clamp-2">{avoid ? formatAdvice(advice, t) : t('colregs.youGiveWay')}</span>
                        <span className="block text-caption truncate">{facts}</span>
                    </span>
                </button>
                {/* Keyed: the tap that lets the browser play sound must not also silence the alarm */}
                {onSilence && (soundReady ? (
                    <button key="silence" type="button" onClick={onSilence} aria-label={t('distress.silence')} title={t('distress.silence')} className={SOUND_BUTTON}>
                        <FontAwesomeIcon icon={faVolumeXmark} />
                    </button>
                ) : (
                    <button key="sound" type="button" aria-label={t('distress.tapForSound')} title={t('distress.tapForSound')} className={SOUND_BUTTON}>
                        <FontAwesomeIcon icon={faVolumeHigh} />
                    </button>
                ))}
            </div>
            {open && (avoid ? <AdvicePanel /> : (
                <div className="tesla-card !p-3 text-label text-hud-main">{t(`colregs.${role.reason}`, { name: target.name })} · {t('colregs.rule', { rule: role.rule })}</div>
            ))}
        </div>
    );
};

export default PhoneCollision;
