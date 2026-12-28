'use client';
import { useEffect, useRef, useState } from 'react';
import { useOcearoContext } from '../context/OcearoContext';
import configService from '../settings/ConfigService';
import { isLinked } from '../services/linkState';
import { createLossWatch } from './lossWatch';

const CHECK_MS = 1000;

/** null | 'link' | 'position': what this display lost (see lossWatch); never on demo data */
const useLoss = (alongside) => {
    const { getSignalKValue } = useOcearoContext();
    const [loss, setLoss] = useState(null);
    const alongsideRef = useRef(alongside);
    useEffect(() => { alongsideRef.current = alongside; }, [alongside]);

    useEffect(() => {
        if (configService.get('debugMode')) return undefined;
        const watch = createLossWatch();
        const timer = setInterval(() => {
            const position = getSignalKValue('navigation.position');
            setLoss(watch({
                linked: isLinked(),
                position: Number.isFinite(position?.latitude) && Number.isFinite(position?.longitude),
                alongside: alongsideRef.current,
            }, Date.now()));
        }, CHECK_MS);
        return () => clearInterval(timer);
    }, [getSignalKValue]);

    return loss;
};

export default useLoss;
