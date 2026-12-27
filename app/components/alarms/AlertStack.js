'use client';
import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faVolumeHigh, faVolumeXmark } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import configService from '../settings/ConfigService';
import { useSignalKPrefix } from '../hooks/useSignalK';
import useColregs from '../hooks/useColregs';
import { useAIS } from '../3dview/ais/AISContext';
import MobAlert from '../mob/MobAlert';
import { useActiveMobs } from '../mob/useMob';
import DistressAlert from './DistressAlert';
import { distressBeacons, soundingAlarms } from './alarmLogic';
import { isSoundReady, setAlarmSound, subscribeSound, unlockSound } from './alarmSound';
import { keepMuted, silence, useMuted } from './muteStore';
import useCoreSpeaks from './useCoreSpeaks';
import useWakeLock from './useWakeLock';
import PhoneCollision from '../phone/PhoneCollision';

const NOTHING = {};

/**
 * Everything that must be seen and heard whatever the view: person overboard,
 * distress beacons and, when ocearo-core is not there to speak, the alarms of
 * the boat. Also keeps the screen on when asked to.
 *
 * @param {{ phone?: boolean }} props  phone: over the boat view of a phone, small
 *   and clear of the boat, with the collision to avoid in the same banner
 */
const AlertStack = ({ phone = false }) => {
    const { t } = useTranslation();
    // Keeps the AIS connection open: a beacon is heard in every view
    const { aisData } = useAIS();
    const mobs = useActiveMobs();
    const notifications = useSignalKPrefix('notifications.');
    const { encounters } = useColregs({ always: true });
    const coreSpeaks = useCoreSpeaks();
    const muted = useMuted();
    const soundReady = useSyncExternalStore(subscribeSound, isSoundReady, () => false);

    useWakeLock(!!configService.get('keepScreenOn'));
    const soundOn = configService.get('alarmSound') !== false;

    const beacons = useMemo(() => distressBeacons(Object.values(aisData)), [aisData]);
    const shown = beacons.filter((beacon) => !beacon.test && muted[beacon.key] !== 'acknowledged');
    const giveWay = encounters.filter(({ role }) => role.ownRole !== 'stand-on');
    const all = soundingAlarms({ mobs, beacons, notifications, giveWay, coreSpeaks, muted: NOTHING });
    const sounding = soundOn ? all.filter(({ key }) => !muted[key]) : [];
    const level = sounding.some((alarm) => alarm.level === 'distress') ? 'distress' : sounding.length ? 'alarm' : null;

    // Beacons stay in the list with the sound off: their banner is answered too
    const activeKeys = all.map(({ key }) => key).join('\n');
    useEffect(() => { keepMuted(activeKeys.split('\n')); }, [activeKeys]);

    useEffect(() => {
        window.addEventListener('pointerdown', unlockSound);
        window.addEventListener('keydown', unlockSound);
        return () => {
            window.removeEventListener('pointerdown', unlockSound);
            window.removeEventListener('keydown', unlockSound);
        };
    }, []);

    // Again once the browser lets the sound through
    useEffect(() => {
        setAlarmSound(level);
        return () => setAlarmSound(null);
    }, [level, soundReady]);

    const collision = phone ? giveWay[0] : null;
    if (!mobs.length && !shown.length && !level && !collision) return null;

    const others = sounding.filter(({ kind }) => kind === 'notification' || (kind === 'collision' && !phone));
    const collisionKeys = sounding.filter(({ kind }) => kind === 'collision').map(({ key }) => key);
    // On a phone the collision banner has its own button
    const soundRow = collision ? sounding.some(({ kind }) => kind !== 'collision') : level;
    const place = phone
        ? 'left-3 right-3 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] max-h-[60%] landscape:left-auto landscape:right-[calc(4.25rem+env(safe-area-inset-right))] landscape:bottom-auto landscape:top-[calc(0.75rem+env(safe-area-inset-top))] landscape:w-[19rem] landscape:max-h-[calc(100%-1.5rem)]'
        : 'top-[calc(0.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 w-[min(32rem,calc(100%-2rem))] max-h-[70%]';

    return (
        <div className={`absolute z-40 overflow-y-auto flex flex-col gap-2 ${place}`}>
            <MobAlert />
            {shown.length > 0 && <DistressAlert beacons={shown} />}
            {collision && <PhoneCollision encounter={collision} others={giveWay.length - 1} soundReady={soundReady} onSilence={collisionKeys.length ? () => silence(collisionKeys) : null} />}
            {soundRow && (
                <div className="bg-hud-menu text-hud-main border-2 border-oRed rounded-2xl shadow-2xl px-4 py-2 flex items-center gap-3">
                    <FontAwesomeIcon icon={soundReady ? faVolumeHigh : faVolumeXmark} className="text-oRed text-value" />
                    <div className="flex-1 min-w-0 text-label font-semibold">
                        {others.map(({ key, kind, message }) => (
                            <div key={key} className="truncate">{kind === 'collision' ? `${t('distress.collision')} · ${message}` : message}</div>
                        ))}
                        {!soundReady && <div className="text-hud-secondary">{t('distress.tapForSound')}</div>}
                    </div>
                    <button type="button" className="px-3 py-2 rounded-lg font-bold uppercase tracking-wider text-label border border-oRed text-oRed"
                        onClick={() => silence(sounding.map(({ key }) => key))}>
                        {t('distress.silence')}
                    </button>
                </div>
            )}
        </div>
    );
};

export default AlertStack;
