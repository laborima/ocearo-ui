'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSignalKPath } from '../../hooks/useSignalK';
import { anchorReposition, getAnchorStatus, undoAnchorReposition } from '../../utils/OcearoCoreUtils';
import { convertDepthUnit, getDepthUnitLabel } from '../../utils/UnitConversions';
import { setAnchorPreview } from './repositionStore';

const STATUS_POLL_MS = 15000;
/** Pause in the tapping before the server is asked where the anchor would go */
const PREVIEW_DELAY_MS = 300;
const PREVIEW_REFRESH_MS = 3000;
const BEARING_STEP = 5;
/** Rode offered when none is known, in times the depth */
const DEFAULT_SCOPE = 5;
const DEFAULT_DEPTH_M = 5;
/** Time left to the server to set the anchor before saying there is no alarm */
const NOT_ARMED_DELAY_MS = 10000;

const Stepper = ({ label, value, onLess, onMore, children }) => (
    <div className="flex flex-col items-center gap-1">
        <span className="text-caption text-hud-secondary uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-1">
            <button type="button" aria-label={`${label} −`} className="w-9 h-9 rounded-full border border-hud text-hud-main text-value leading-none" onClick={onLess}>−</button>
            <span className="min-w-[4rem] text-center text-value font-semibold text-hud-main tabular-nums">{value}</span>
            <button type="button" aria-label={`${label} +`} className="w-9 h-9 rounded-full border border-hud text-hud-main text-value leading-none" onClick={onMore}>+</button>
        </div>
        {children}
    </div>
);

/**
 * Corrects where the anchor is, from the rode out, the depth and the bearing
 * of the anchor (the boat's heading, or given by hand). The new place is drawn
 * over the anchorage before anything changes, and the last move can be undone.
 * Needs ocearo-core 1.4.1 with an anchor down. Says so when no anchor is set
 * on the server: the circle is then only a drawing, nothing watches it.
 */
const AnchorPanel = () => {
    const { t } = useTranslation();
    const depthBelowSurface = useSignalKPath('environment.depth.belowSurface');
    const anchorPosition = useSignalKPath('navigation.anchor.position');
    const armed = anchorPosition?.latitude != null;
    const [notArmed, setNotArmed] = useState(false);
    const [status, setStatus] = useState(null);
    const [form, setForm] = useState(null);      // { rode, depth, bearing } in metres and degrees, null: closed
    const [placement, setPlacement] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const refresh = useCallback(() => getAnchorStatus().then(setStatus, () => setStatus(null)), []);

    useEffect(() => {
        refresh();
        const id = setInterval(refresh, STATUS_POLL_MS);
        return () => clearInterval(id);
    }, [refresh]);

    useEffect(() => {
        setNotArmed(false);
        if (armed) return undefined;
        const id = setTimeout(() => setNotArmed(true), NOT_ARMED_DELAY_MS);
        return () => clearTimeout(id);
    }, [armed]);

    // Ask the server where the anchor would go, so that what is drawn is what
    // will be applied
    useEffect(() => {
        if (!form) return undefined;
        let cancelled = false;
        const preview = async () => {
            try {
                const result = await anchorReposition(form.rode, form.depth, { bearing: form.bearing, preview: true });
                if (cancelled) return;
                setPlacement(result);
                setAnchorPreview(result.bearingSource === 'none' ? null : result.anchorPosition);
                setError(null);
            } catch (e) {
                if (cancelled) return;
                setPlacement(null);
                setAnchorPreview(null);
                setError(e.message);
            }
        };
        const timer = setTimeout(preview, PREVIEW_DELAY_MS);
        // The boat goes on swinging while the form is open
        const again = setInterval(preview, PREVIEW_REFRESH_MS);
        return () => { cancelled = true; clearTimeout(timer); clearInterval(again); };
    }, [form]);

    useEffect(() => () => setAnchorPreview(null), []);

    if (notArmed) {
        return <div role="alert" className="hud-halo text-label font-semibold text-oRed text-center">{t('anchor.notArmed')}</div>;
    }

    // ocearo-core before 1.4.1 knows neither the preview nor the undo: asked for
    // a preview, it would move the anchor for good
    if (!status?.position || typeof status.canUndo !== 'boolean') return null;

    const close = () => {
        setForm(null);
        setPlacement(null);
        setError(null);
        setAnchorPreview(null);
    };

    const open = () => {
        const depth = status.anchorDepth
            || (Number.isFinite(depthBelowSurface) && depthBelowSurface > 0 ? Math.round(depthBelowSurface) || 1 : DEFAULT_DEPTH_M);
        setForm({ rode: status.rodeLength || depth * DEFAULT_SCOPE, depth, bearing: null });
    };

    const run = async (action) => {
        setBusy(true);
        try {
            await action();
            close();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
            refresh();
        }
    };

    const chip = 'px-3 py-1.5 rounded-full text-caption font-semibold uppercase tracking-wider border transition-colors disabled:opacity-40';
    const plain = `${chip} border-hud text-hud-secondary hover:text-hud-main`;
    const filled = `${chip} bg-oBlue text-white border-oBlue`;

    const undo = status.canUndo && (
        <button type="button" className={plain} disabled={busy} onClick={() => run(undoAnchorReposition)}>{t('anchor.undo')}</button>
    );

    if (!form) {
        return (
            <div className="hud-halo flex flex-col items-center gap-2 select-none">
                {error && <div className="text-caption text-oRed text-center">{error}</div>}
                <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className={plain} onClick={open}>{t('anchor.title')}</button>
                    {undo}
                </div>
            </div>
        );
    }

    // Steps of one displayed unit, kept in metres
    const unit = 100 / convertDepthUnit(100);
    const step = (key, by) => setForm((f) => ({ ...f, [key]: Math.max(unit, f[key] + by * unit) }));
    const show = (metres) => `${Math.round(convertDepthUnit(metres))} ${getDepthUnitLabel()}`;
    const bearing = form.bearing ?? placement?.bearing ?? null;
    const turn = (by) => setForm((f) => ({ ...f, bearing: (Math.round((bearing ?? 0) / BEARING_STEP) * BEARING_STEP + by + 360) % 360 }));
    const unknown = placement?.bearingSource === 'none';

    return (
        <div className="hud-halo flex flex-col items-center gap-3 select-none">
            <div className="flex flex-wrap justify-center items-start gap-4">
                <Stepper label={t('anchor.rode')} value={show(form.rode)} onLess={() => step('rode', -1)} onMore={() => step('rode', 1)} />
                <Stepper label={t('anchor.depth')} value={show(form.depth)} onLess={() => step('depth', -1)} onMore={() => step('depth', 1)} />
                <Stepper label={t('anchor.bearing')} value={bearing === null ? '—' : `${String(Math.round(bearing)).padStart(3, '0')}°`}
                    onLess={() => turn(-BEARING_STEP)} onMore={() => turn(BEARING_STEP)}>
                    <button type="button" className={form.bearing === null ? filled : plain} onClick={() => setForm((f) => ({ ...f, bearing: null }))}>{t('anchor.auto')}</button>
                </Stepper>
            </div>
            {(error || unknown) && <div className={`text-caption text-center ${error ? 'text-oRed' : 'text-oYellow'}`}>{error || t('anchor.noBearing')}</div>}
            <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className={plain} onClick={close}>{t('common.close')}</button>
                <button type="button" className={filled} disabled={busy || !placement || unknown}
                    onClick={() => run(() => anchorReposition(form.rode, form.depth, { bearing }))}>
                    {t('anchor.apply')}
                </button>
            </div>
        </div>
    );
};

export default AnchorPanel;
