'use client';
import { useEffect, useState } from 'react';
import signalKService from '../../services/SignalKService';
import configService from '../../settings/ConfigService';
import { getAnchorStatus } from '../../utils/OcearoCoreUtils';
import { appendTrack } from './swingTrack';

const POLL_MS = 20000;
const FIRST_POINTS = 1500;

/**
 * Own track since the anchor was dropped, as the server recorded it (Track
 * API): the whole stay, through the restarts of the server and of this
 * display, up to every second. Empty when the server keeps no tracks or the
 * time of the drop is unknown: see AnchoredCircle for what is drawn then.
 *
 * @param {string|null} anchorKey - changes with each anchorage
 * @param {number|null} heldSince - when this display dropped the anchor itself
 *   (epoch ms); null: the server's anchor, whose time ocearo-core knows
 * @returns {Array<{latitude, longitude, t}>}
 */
const useServerSwing = (anchorKey, heldSince) => {
    const [track, setTrack] = useState({ key: null, points: [] });

    useEffect(() => {
        if (!anchorKey || configService.get('debugMode')) return undefined;
        let cancelled = false;
        let since = heldSince;
        let points = [];
        let busy = false;

        const poll = async () => {
            if (busy) return;
            busy = true;
            try {
                since ??= Date.parse((await getAnchorStatus())?.droppedAt) || null;
                if (cancelled || !since) return;
                const last = points[points.length - 1];
                const found = await signalKService.getOwnTrack({ from: last ? last.t + 1 : since, maxPoints: FIRST_POINTS });
                if (cancelled || !found?.length) return;
                points = appendTrack(points, found);
                setTrack({ key: anchorKey, points });
            } catch {
                // ocearo-core not there: asked again at the next turn
            } finally {
                busy = false;
            }
        };

        poll();
        const timer = setInterval(poll, POLL_MS);
        return () => { cancelled = true; clearInterval(timer); };
    }, [anchorKey, heldSince]);

    return track.key === anchorKey ? track.points : NONE;
};

const NONE = [];

export default useServerSwing;
