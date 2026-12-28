'use client';
import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUp, faTowerBroadcast } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import signalKService from '../services/SignalKService';
import { useSignalKPaths } from '../hooks/useSignalK';
import { actionClass, formatDistance, formatElapsed } from '../mob/MobAlert';
import { distanceAndBearing, useMobSupport } from '../mob/useMob';
import { beaconKind } from './alarmLogic';
import { acknowledge } from './muteStore';

const PATHS = ['navigation.position', 'navigation.headingTrue', 'navigation.courseOverGroundTrue'];

const Beacon = ({ beacon, now, own, heading, canNavigate, onAcknowledge }) => {
    const { t } = useTranslation();
    const [error, setError] = useState(null);
    const { target, key } = beacon;
    const range = distanceAndBearing(own, target);
    const id = /(\d{9})$/.exec(target.mmsi)?.[1] ?? target.mmsi;

    const goTo = async () => {
        setError(null);
        try {
            await signalKService.setDestinationPosition(target.latitude, target.longitude);
        } catch (err) {
            setError(err?.message || String(err));
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
                <FontAwesomeIcon icon={faTowerBroadcast} className="text-3xl animate-pulse" />
                <div className="flex-1 min-w-0">
                    <div className="text-label sm:text-value font-semibold uppercase tracking-wider leading-tight">{t('distress.title')}</div>
                    <div className="text-label opacity-90 truncate">{`${t(`distress.${beaconKind(target.mmsi)}`)} · ${id}`}</div>
                </div>
                {target.positionAt > 0 && (
                    <div className="text-right font-mono">
                        <div className="text-value font-bold">{formatElapsed(Math.max(0, now - target.positionAt))}</div>
                        <div className="text-caption uppercase opacity-80">{t('distress.positionAge')}</div>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-4 font-mono text-value">
                {range ? (
                    <>
                        <span>{formatDistance(range.distance)}</span>
                        <span className="flex items-center gap-2">
                            {Number.isFinite(heading) && (
                                <FontAwesomeIcon icon={faArrowUp} title={t('mob.relativeBearing')}
                                    style={{ transform: `rotate(${range.bearing - heading * 180 / Math.PI}deg)` }} />
                            )}
                            {String(Math.round(range.bearing) % 360).padStart(3, '0')}°T
                        </span>
                    </>
                ) : (
                    <span className="text-label opacity-80">{t('distress.noPosition')}</span>
                )}
            </div>
            <div className="flex flex-wrap gap-2">
                <button type="button" className={`${actionClass} bg-white text-oRed`} onClick={() => { acknowledge([key]); onAcknowledge?.(beacon); }}>
                    {t('mob.acknowledge')}
                </button>
                {canNavigate && Number.isFinite(target.latitude) && (
                    <button type="button" className={`${actionClass} hover:bg-white/20`} onClick={goTo}>
                        {t('distress.navigateTo')}
                    </button>
                )}
            </div>
            {error && <div className="text-label bg-black/30 rounded px-2 py-1">{error}</div>}
        </div>
    );
};

/** Banner of the distress beacons heard and not acknowledged on this display */
const DistressAlert = ({ beacons, onAcknowledge }) => {
    const v = useSignalKPaths(PATHS);
    const { navigate } = useMobSupport();
    // Report times are kept on the clock of this display
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div role="alert" className="bg-oRed text-white rounded-2xl shadow-2xl border-2 border-white/60 p-4 flex flex-col gap-4 divide-y divide-white/30">
            {beacons.map((beacon) => (
                <div key={beacon.key} className="pt-4 first:pt-0">
                    <Beacon beacon={beacon} now={now} own={v['navigation.position']} canNavigate={navigate} onAcknowledge={onAcknowledge}
                        heading={v['navigation.headingTrue'] ?? v['navigation.courseOverGroundTrue']} />
                </div>
            ))}
        </div>
    );
};

export default DistressAlert;
