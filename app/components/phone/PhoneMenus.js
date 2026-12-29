import React from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpFromBracket, faCheck, faCircleInfo, faLocationDot, faSailboat, faSquarePlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useSceneControls } from '../3dview/ThreeDBoatToolbar';
import SceneScaleControl from '../3dview/hud/SceneScaleControl';
import TextDetailControl from '../3dview/hud/TextDetailControl';
import { setPlacingWaypoint } from '../3dview/hud/viewStore';

const Row = ({ icon, label, on, color = 'text-oBlue', onClick, role = 'menuitem' }) => (
    <button type="button" role={role} aria-checked={role === 'menuitem' ? undefined : on} onClick={onClick}
        className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-xl text-left text-label ${on === false ? 'text-hud-secondary' : 'text-hud-main'}`}>
        <FontAwesomeIcon icon={icon} className={`w-5 ${on === false ? '' : color}`} />
        <span className="flex-1">{label}</span>
        {on && <FontAwesomeIcon icon={faCheck} className="text-oBlue" />}
    </button>
);

/** Sailing, at anchor or docking */
export const ModeMenu = ({ onClose }) => {
    const { modes, setMode } = useSceneControls();
    return modes.map((mode) => (
        <Row key={mode.key} role="menuitemradio" icon={mode.icon} label={mode.label} on={mode.on} color={mode.color}
            onClick={() => { if (!mode.on) setMode(mode.key); onClose(); }} />
    ));
};

/** The base of the scene, its layers, the theme and what else the view offers */
export const LayersMenu = ({ onClose, onLegend, canPlace, sceneScale, onSceneScale }) => {
    const { t } = useTranslation();
    const { themeButton, cycleTheme, oceanConfig, cycleOceanMode, layers, toggleLayer } = useSceneControls();
    return (
        <>
            {/* Two columns on a phone on its side: all in sight */}
            <div className="grid landscape:grid-cols-2">
            {layers.map((layer) => (
                <Row key={layer.key} role="menuitemcheckbox" icon={layer.icon} label={layer.label} on={layer.on} color={layer.color} onClick={() => toggleLayer(layer.key)} />
            ))}
            </div>
            <div className="px-3 pt-1">
                <div className="pb-1 text-caption text-hud-secondary">{t('textDetail.title')}</div>
                <TextDetailControl />
            </div>
            <div className="h-px my-2 mx-3 bg-hud-track" />
            <div className="grid landscape:grid-cols-2">
            <Row icon={oceanConfig.icon} label={oceanConfig.label} color={oceanConfig.color} onClick={cycleOceanMode} />
            <Row icon={themeButton.icon} label={themeButton.label} color="text-hud-main" onClick={cycleTheme} />
            {canPlace && <Row icon={faLocationDot} label={t('waypointPicker.button')} onClick={() => { setPlacingWaypoint(true); onClose(); }} />}
            <Row icon={faCircleInfo} label={t('legend.title')} color="text-hud-main" onClick={onLegend} />
            </div>
            <div className="flex justify-center pt-1"><SceneScaleControl value={sceneScale} onChange={onSceneScale} /></div>
        </>
    );
};

/** Safari on iPhone: full screen only from the home screen */
export const InstallSteps = ({ onClose }) => {
    const { t } = useTranslation();
    return (
        <div className="px-2">
            <div className="flex items-center justify-between">
                <span className="text-label font-semibold text-hud-main">{t('menu.toggleFullscreen')}</span>
                <button type="button" onClick={onClose} aria-label={t('common.close')} className="w-11 h-11 -mr-2 flex items-center justify-center text-hud-main"><FontAwesomeIcon icon={faXmark} /></button>
            </div>
            <ol>
                {[[faArrowUpFromBracket, 'share'], [faSquarePlus, 'addToHome'], [faSailboat, 'openIcon']].map(([icon, key], i) => (
                    <li key={key} className="min-h-11 flex items-center gap-3 text-label text-hud-main">
                        <span className="w-4 font-semibold text-hud-secondary">{i + 1}</span>
                        <FontAwesomeIcon icon={icon} className="w-5 text-oBlue" />
                        {t(`phone.${key}`)}
                    </li>
                ))}
            </ol>
        </div>
    );
};
