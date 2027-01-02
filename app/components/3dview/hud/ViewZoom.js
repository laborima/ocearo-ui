'use client';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { useGlobeActive } from './GlobeHud';
import { requestGlobe, requestZoom } from './viewStore';

const BOAT_STEP = 1.5;
const GLOBE_STEP = 2.2;

/** The view closer or further, from the deck of the boat to the whole globe */
const ViewZoom = () => {
    const { t } = useTranslation();
    const globe = useGlobeActive();
    const zoom = (out) => {
        const factor = globe ? GLOBE_STEP : BOAT_STEP;
        const change = out ? factor : 1 / factor;
        if (globe) requestGlobe({ type: 'zoom', factor: change });
        else requestZoom(change);
    };
    const button = 'w-11 h-11 flex items-center justify-center rounded-lg text-hud-main hover:bg-hud-elevated/60';
    return (
        <div className="flex items-center gap-1 rounded-xl hud-gauge backdrop-blur-sm px-1 py-1">
            <button type="button" className={button} onClick={() => zoom(true)} aria-label={t('globe.zoomOut')} title={t('globe.zoomOut')}>
                <FontAwesomeIcon icon={faMinus} />
            </button>
            <button type="button" className={button} onClick={() => zoom(false)} aria-label={t('globe.zoomIn')} title={t('globe.zoomIn')}>
                <FontAwesomeIcon icon={faPlus} />
            </button>
        </div>
    );
};

export default ViewZoom;
