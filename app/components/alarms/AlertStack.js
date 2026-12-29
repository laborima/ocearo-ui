'use client';
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faVolumeHigh, faVolumeXmark } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import configService from '../settings/ConfigService';
import signalKService from '../services/SignalKService';
import { useSignalKPrefix } from '../hooks/useSignalK';
import useColregs from '../hooks/useColregs';
import { useAIS } from '../3dview/ais/AISContext';
import MobAlert from '../mob/MobAlert';
import { useActiveMobs } from '../mob/useMob';
import DistressAlert from './DistressAlert';
import { boatAlarms, distressBeacons, emergencyKeys, soundingAlarms } from './alarmLogic';
import { isSoundReady, setAlarmSound, subscribeSound, unlockSound } from './alarmSound';
import { acknowledge, keepMuted, silence, useMuted } from './muteStore';
import useCoreSpeaks from './useCoreSpeaks';
import useLoss from './useLoss';
import { useOcearoContext } from '../context/OcearoContext';
import { stopReplay } from '../replay/replayEngine';
import useWakeLock from './useWakeLock';
import PhoneCollision from '../phone/PhoneCollision';

const NOTHING = {};
const FAILED_MS = 10000;
// The time for a browser that allows the sound to say so
const SILENT_AFTER_MS = 1500;

/**
 * Everything that must be seen and heard whatever the view: person overboard,
 * distress beacons, the server or the position lost, and the alarms of the
 * boat. Those sound here only when ocearo-core does not say them; when the server takes the answers
 * (Notifications API), they are shown anyway, to be acknowledged or silenced for
 * every display and for the voice. Also keeps the screen on when asked to.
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
    const { states } = useOcearoContext();
    const alongside = !!(states.moored || states.parkingMode);
    const loss = useLoss(alongside);
    const muted = useMuted();
    const soundReady = useSyncExternalStore(subscribeSound, isSoundReady, () => false);

    useWakeLock(!!configService.get('keepScreenOn'));
    const soundOn = configService.get('alarmSound') !== false;

    const beacons = useMemo(() => distressBeacons(Object.values(aisData)), [aisData]);
    const shown = beacons.filter((beacon) => !beacon.test && muted[beacon.key] !== 'acknowledged');
    const giveWay = encounters.filter(({ role }) => role.ownRole !== 'stand-on');
    const all = soundingAlarms({ mobs, beacons, notifications, giveWay, coreSpeaks, muted: NOTHING, loss, alongside });
    const sounding = soundOn ? all.filter(({ key }) => !muted[key]) : [];
    const level = sounding.some((alarm) => alarm.level === 'distress') ? 'distress' : sounding.length ? 'alarm' : null;

    const boat = boatAlarms(notifications);
    // Shown while the server still waits for an answer, heard here or not
    const waiting = boat.filter((alarm) => (alarm.canAcknowledge || alarm.canSilence) && muted[alarm.key] !== 'acknowledged');

    const lossKey = loss && `loss.${loss}`;
    const lossShown = loss && muted[lossKey] !== 'acknowledged';

    // Beacons stay in the list with the sound off: their banner is answered too
    const activeKeys = [...new Set([...all, ...boat].map(({ key }) => key).concat(lossKey || []))].join('\n');
    useEffect(() => { keepMuted(activeKeys.split('\n')); }, [activeKeys]);

    // A new emergency brings the display back to the present
    const emergencies = emergencyKeys({ mobs, beacons, notifications }).join('\n');
    const knownRef = useRef([]);
    useEffect(() => {
        const keys = emergencies ? emergencies.split('\n') : [];
        if (keys.some((key) => !knownRef.current.includes(key))) stopReplay();
        knownRef.current = keys;
    }, [emergencies]);

    useEffect(() => {
        unlockSound();
        // A finger only counts for the browser once it is lifted, a mouse at the press
        const gestures = ['pointerdown', 'pointerup', 'keydown'];
        gestures.forEach((gesture) => window.addEventListener(gesture, unlockSound));
        return () => gestures.forEach((gesture) => window.removeEventListener(gesture, unlockSound));
    }, []);

    // Said as soon as the page opens, not when the alarm comes
    const [silent, setSilent] = useState(false);
    useEffect(() => {
        if (soundReady || !soundOn) return undefined;
        const timer = setTimeout(() => setSilent(true), SILENT_AFTER_MS);
        return () => { clearTimeout(timer); setSilent(false); };
    }, [soundReady, soundOn]);

    // Again once the browser lets the sound through
    useEffect(() => {
        setAlarmSound(level);
        return () => setAlarmSound(null);
    }, [level, soundReady]);

    // The server refused an answer (no right to write, no network): said for a
    // while, since the alarm goes on for the others
    const [failed, setFailed] = useState(null);
    useEffect(() => {
        if (!failed) return undefined;
        const timer = setTimeout(() => setFailed(null), FAILED_MS);
        return () => clearTimeout(timer);
    }, [failed]);

    const collision = phone ? giveWay[0] : null;
    if (!mobs.length && !shown.length && !level && !collision && !waiting.length && !failed && !lossShown && !silent) return null;

    const waitingKeys = new Set(waiting.map(({ key }) => key));
    const others = sounding.filter(({ key, kind }) => (kind === 'notification' && !waitingKeys.has(key)) || (kind === 'collision' && !phone));
    const collisionKeys = sounding.filter(({ kind }) => kind === 'collision').map(({ key }) => key);
    // On a phone the collision banner has its own button
    const soundRow = collision ? sounding.some(({ kind }) => kind !== 'collision') : level;
    const toSilence = waiting.filter(({ canSilence, key }) => canSilence && !muted[key]);
    const canSilence = soundRow || toSilence.length > 0;

    // The answer counts on this display whatever the server says of it
    const silenceAll = () => {
        silence([...sounding, ...toSilence].map(({ key }) => key));
        toSilence.forEach(({ id }) => signalKService.notificationAction(id, 'silence').catch((err) => setFailed(err.message)));
    };
    const acknowledgeOne = (alarm) => {
        setFailed(null);
        acknowledge([alarm.key]);
        signalKService.notificationAction(alarm.id, 'acknowledge').catch((err) => setFailed(err.message));
    };
    const acknowledgeBeacon = ({ target }) => {
        const value = notifications[`notifications.ocearo-core.distress.${String(target.mmsi).replace(/\D+/g, '')}`];
        // Ends the reminders of the voice; without the server, only the banner goes
        if (value?.id && value.status?.canAcknowledge && !value.status.acknowledged) {
            signalKService.notificationAction(value.id, 'acknowledge').catch(() => {});
        }
    };
    const place = phone
        ? 'left-3 right-3 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] max-h-[60%] landscape:left-auto landscape:right-[calc(4.25rem+env(safe-area-inset-right))] landscape:bottom-auto landscape:top-[calc(0.75rem+env(safe-area-inset-top))] landscape:w-[19rem] landscape:max-h-[calc(100%-1.5rem)]'
        : 'top-[calc(0.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 w-[min(32rem,calc(100%-2rem))] max-h-[70%]';

    return (
        <div className={`absolute z-40 overflow-y-auto flex flex-col gap-2 ${place}`}>
            <MobAlert />
            {silent && !soundRow && !collision && (
                <div role="status" className="self-center pointer-events-none bg-hud-menu text-hud-secondary rounded-full shadow-lg px-4 py-2 flex items-center gap-2 text-label font-semibold">
                    <FontAwesomeIcon icon={faVolumeXmark} className="text-oYellow" />
                    {t('distress.silentScreen')}
                </div>
            )}
            {shown.length > 0 && <DistressAlert beacons={shown} onAcknowledge={acknowledgeBeacon} />}
            {collision && <PhoneCollision encounter={collision} others={giveWay.length - 1} soundReady={soundReady} onSilence={collisionKeys.length ? () => silence(collisionKeys) : null} />}
            {(soundRow || waiting.length > 0 || failed || lossShown) && (
                <div role="alert" className="bg-hud-menu text-hud-main border-2 border-oRed rounded-2xl shadow-2xl px-4 py-2 flex items-center gap-3">
                    <FontAwesomeIcon icon={soundReady || !soundRow ? faVolumeHigh : faVolumeXmark} className="text-oRed text-value" />
                    <div className="flex-1 min-w-0 flex flex-col gap-1 text-label font-semibold">
                        {lossShown && (
                            <div className="flex items-center gap-2">
                                <span className="flex-1 min-w-0">{t(`distress.lost.${loss}`)}</span>
                                <button type="button" className="shrink-0 px-3 py-2 rounded-lg font-bold uppercase tracking-wider text-label bg-oRed text-white"
                                    onClick={() => acknowledge([lossKey])}>
                                    {t('mob.acknowledge')}
                                </button>
                            </div>
                        )}
                        {waiting.map((alarm) => (
                            <div key={alarm.key} className="flex items-center gap-2">
                                <span className="flex-1 min-w-0">{alarm.message}</span>
                                {alarm.canAcknowledge && (
                                    <button type="button" className="shrink-0 px-3 py-2 rounded-lg font-bold uppercase tracking-wider text-label bg-oRed text-white"
                                        onClick={() => acknowledgeOne(alarm)}>
                                        {t('mob.acknowledge')}
                                    </button>
                                )}
                            </div>
                        ))}
                        {others.map(({ key, kind, message }) => (
                            <div key={key} className="truncate">{kind === 'collision' ? `${t('distress.collision')} · ${message}` : message}</div>
                        ))}
                        {soundRow && !soundReady && <div className="text-hud-secondary">{t('distress.tapForSound')}</div>}
                        {failed && <div className="text-hud-secondary">{failed}</div>}
                    </div>
                    {canSilence && (
                        <button type="button" className="shrink-0 px-3 py-2 rounded-lg font-bold uppercase tracking-wider text-label border border-oRed text-oRed"
                            onClick={silenceAll}>
                            {t('distress.silence')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default AlertStack;
