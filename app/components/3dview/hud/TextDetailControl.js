import React from 'react';
import { useTranslation } from 'react-i18next';
import { useOcearoContext } from '../../context/OcearoContext';
import { TEXT_DETAILS, textDetailOr } from '../textDetail';

/** Full, essential or minimal: how much is written over the 3D view */
const TextDetailControl = () => {
    const { t } = useTranslation();
    const { states, toggleState } = useOcearoContext();
    const level = textDetailOr(states.textDetail);
    return (
        <div role="radiogroup" aria-label={t('textDetail.title')} className="flex rounded-xl bg-hud-track p-0.5">
            {TEXT_DETAILS.map((key) => (
                <button key={key} type="button" role="radio" aria-checked={key === level} onClick={() => toggleState('textDetail', key)}
                    className={`flex-1 min-w-0 min-h-11 px-1.5 rounded-lg text-caption font-semibold ${key === level ? 'bg-hud-elevated text-hud-main shadow-soft' : 'text-hud-secondary'}`}>
                    {t(`textDetail.${key}`)}
                </button>
            ))}
        </div>
    );
};

export default TextDetailControl;
