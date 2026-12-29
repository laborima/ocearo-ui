'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faPen, faSailboat, faTowerBroadcast } from '@fortawesome/free-solid-svg-icons';
import configService from '../settings/ConfigService';
import Bomea from '../services/BomeaService';
import { useSignalKPaths } from '../hooks/useSignalK';
import { getDepthUnitLabel } from '../utils/UnitConversions';
import { cleanBoat, parsePolarFile } from '../utils/boat.cjs';
import { closeBoatPage, saveBoat, useBoat } from './boatStore';
import { contribution, editForm, fillForm, fromBomea, fromSignalK, toProfile, typed } from './boatForm';
import TEMPLATE from './template';

const PATHS = ['design.length', 'design.beam', 'design.draft'];
const MAX_FILE = 200000;
const button = 'min-h-11 px-4 py-2 rounded-xl text-label font-bold transition-colors disabled:opacity-40';
const primary = `${button} bg-oBlue text-white`;
const tonal = `${button} bg-hud-bg border border-hud text-hud-main tesla-hover`;
const field = 'w-full min-h-11 bg-hud-bg border border-hud rounded-xl px-3 text-hud-main focus:outline-none focus:border-oBlue/50';
const small = 'text-caption text-hud-muted';

const Experimental = () => {
    const { t } = useTranslation();
    return <span className="ml-2 px-2 py-0.5 rounded-lg border border-oYellow text-caption text-hud-secondary whitespace-nowrap">{t('boat.experimental')}</span>;
};

const Actions = ({ children }) => <div className="flex flex-wrap justify-end gap-2 pt-2">{children}</div>;

/** Where the boat's data come from */
const Sources = ({ found, onManual, onSignalK, onBomea, onTemplate }) => {
    const { t } = useTranslation();
    const names = Object.keys(found).map((key) => t(`boat.${key}`)).join(', ');
    const choices = [
        { icon: faPen, title: t('boat.manual'), text: t('boat.manualDesc'), go: onManual },
        names && { icon: faTowerBroadcast, title: t('boat.signalk'), text: t('boat.signalkDesc', { list: names }), go: onSignalK },
        { icon: faMagnifyingGlass, title: <>{t('boat.bomea')}<Experimental /></>, text: t('boat.bomeaDesc'), go: onBomea },
        { icon: faSailboat, title: TEMPLATE.model, text: t('boat.templateDesc'), go: onTemplate },
    ].filter(Boolean);
    return (
        <>
            <h2 className="text-value font-semibold">{t('boat.question')}</h2>
            <p className={small}>{t('boat.why')}</p>
            {choices.map(({ icon, title, text, go }) => (
                <button key={text} type="button" onClick={go} className="w-full p-4 rounded-xl bg-hud-bg border border-hud tesla-hover flex items-center gap-4 text-left">
                    <FontAwesomeIcon icon={icon} className="text-oBlue text-value w-6" />
                    <span className="min-w-0"><span className="block text-label font-bold">{title}</span><span className={`block ${small}`}>{text}</span></span>
                </button>
            ))}
            <Actions><button type="button" className={tonal} onClick={closeBoatPage}>{t('boat.later')}</button></Actions>
        </>
    );
};

/** Bomea's catalogue. No answer and no such boat are two things: try again, or do without it */
const Search = ({ onTake, onManual, onBack }) => {
    const { t } = useTranslation();
    const [q, setQ] = useState('');
    const [asked, setAsked] = useState('');
    const [results, setResults] = useState(null);
    const [failed, setFailed] = useState(null);
    const [busy, setBusy] = useState(false);
    const again = useRef(null);
    const attempt = async (work) => {
        again.current = work;
        setBusy(true); setFailed(null);
        try { await work(); } catch (e) { setFailed(e); }
        setBusy(false);
    };
    const search = (e) => {
        e.preventDefault();
        const name = q.trim();
        if (name) attempt(async () => { setResults(null); const found = await Bomea.searchModels(name); setAsked(name); setResults(found); });
    };
    const take = (slug) => attempt(async () => onTake(fromBomea(await Bomea.model(slug))));
    const refused = failed?.bomea && failed.bomea !== 'offline';
    return (
        <>
            <h2 className="text-value font-semibold">{t('boat.bomea')}<Experimental /></h2>
            <p className={small}>{t('boat.dataOnly')}</p>
            <form className="flex gap-2" onSubmit={search}>
                <input className={`${field} flex-1 min-w-0`} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('boat.model')} placeholder={t('bomea.findPlaceholder')} />
                <button type="submit" className={primary} disabled={busy || !q.trim()}>{busy ? '…' : t('bomea.search')}</button>
            </form>
            {failed && (
                <div role="alert" className="p-4 rounded-xl border border-oYellow space-y-1">
                    <div className="text-label font-bold">{refused ? t(`bomea.errors.${failed.bomea}`) : t('boat.noAnswer')}</div>
                    <div className={small}>{t('boat.without')}</div>
                    <Actions><button type="button" className={tonal} disabled={busy} onClick={() => attempt(again.current)}>{t('boat.retry')}</button></Actions>
                </div>
            )}
            {results?.length === 0 && (
                <div role="status" className="p-4 rounded-xl border border-hud space-y-1">
                    <div className="text-label font-bold">{t('boat.notFound', { name: asked })}</div>
                    <div className={small}>{t('boat.notFoundDesc')}</div>
                </div>
            )}
            {results?.length > 0 && <ul className="space-y-2">
                {results.map((m) => (
                    <li key={m.slug} className="p-3 rounded-xl bg-hud-bg border border-hud flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <div className="text-label font-bold">{m.name}</div>
                            <div className={small}>
                                {[m.builder, Array.isArray(m.years) ? m.years.filter(Boolean).join('–') : null, m.dimensions?.loa_m && `${m.dimensions.loa_m} m`].filter(Boolean).join(' · ')}
                            </div>
                        </div>
                        <button type="button" className={tonal} disabled={busy} onClick={() => take(m.slug)}>{t('boat.take')}</button>
                    </li>
                ))}
            </ul>}
            <Actions>
                <button type="button" className={tonal} onClick={onBack}>{t('boat.back')}</button>
                <button type="button" className={tonal} onClick={() => onManual(asked || q.trim())}>{t('boat.manual')}</button>
            </Actions>
        </>
    );
};

const Form = ({ initial, unit, onRestart, onSaved }) => {
    const { t } = useTranslation();
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState([]);
    const [badFile, setBadFile] = useState(false);
    const [busy, setBusy] = useState(false);
    const [shown, setShown] = useState(() => configService.getSelectedBoat()?.name ?? '');
    const file = useRef(null);
    const set = (key) => (e) => { setForm(typed(form, key, e.target.value)); setErrors(errors.filter((k) => k !== key)); };
    const motor = form.type === 'motor';

    const origin = (key) => {
        const from = form.origins[key];
        if (!from) return key === 'keel' ? t('boat.toCheck') : '';
        // The danger zones rest on it: whoever gave it, the crew has the last word
        return `${t(`boat.from.${from}`)}${from === 'bomea' && ['draft', 'keel'].includes(key) ? ` · ${t('boat.toCheck')}` : ''}`;
    };
    const wrap = (key, label, input) => (
        <label key={key} className="block space-y-1">
            <span className="block text-caption font-semibold text-hud-secondary">{label}</span>
            {input}
            <span className={`block min-h-4 text-caption ${errors.includes(key) ? 'text-oRed font-bold' : 'text-hud-muted'}`}>{errors.includes(key) ? t('boat.toFix') : origin(key)}</span>
        </label>
    );
    const size = (key, label = t(`boat.${key}`)) => wrap(key, `${label} (${unit})`,
        <input className={field} inputMode="decimal" value={form[key]} onChange={set(key)} aria-invalid={errors.includes(key)} />);
    const pick = (key, options) => wrap(key, t(`boat.${key}`),
        <select className={field} value={form[key]} onChange={set(key)}>{options.map((o) => <option key={o} value={o}>{t(`boat.${o}`)}</option>)}</select>);

    const readFile = async (e) => {
        const chosen = e.target.files?.[0];
        e.target.value = '';
        if (!chosen) return;
        const vpp = chosen.size <= MAX_FILE ? parsePolarFile(await chosen.text().catch(() => '')) : null;
        setBadFile(!vpp);
        if (vpp) setForm((was) => ({ ...was, polar: { origin: 'file', name: chosen.name, estimated: false, vpp } }));
    };
    const showBoat = (e) => {
        setShown(e.target.value);
        configService.set('boatChosen', true);
        configService.set('selectedBoat', e.target.value);
        window.dispatchEvent(new CustomEvent('ocearo-boat-changed', { detail: e.target.value }));
    };
    const save = async (e) => {
        e.preventDefault();
        const profile = toProfile(form, unit);
        const wrong = cleanBoat(profile).errors;
        setErrors(wrong);
        if (wrong.length) return;
        setBusy(true);
        await saveBoat(profile);
        onSaved();
    };

    return (
        <form className="space-y-4" onSubmit={save} noValidate>
            <h2 className="text-value font-semibold">{t('boat.title')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                {wrap('model', t('boat.model'), <input className={field} value={form.model} maxLength={120} onChange={set('model')} />)}
                {pick('type', ['sail', 'multihull', 'motor'])}
                {size('length')}
                {size('beam')}
                {pick('keel', ['fixed', 'lifting'])}
                {size('draft', form.keel === 'lifting' ? t('boat.draftDown') : t('boat.draft'))}
                {form.keel === 'lifting' && size('draftUp')}
            </div>
            {!motor && (
                <div className="p-4 rounded-xl bg-hud-bg border border-hud space-y-2">
                    <div className="text-caption font-semibold text-hud-secondary">{t('boat.polar')}</div>
                    <div className="text-label font-bold">
                        {form.polar ? `${form.polar.name || t(`boat.from.${form.polar.origin}`)}${form.polar.estimated ? ` · ${t('boat.estimated')}` : ''}` : t('boat.polarNone')}
                    </div>
                    {!form.polar && <div className={small}>{t('boat.polarHidden')}</div>}
                    {badFile && <div role="alert" className="text-caption text-oRed font-bold">{t('boat.polarBad')}</div>}
                    <div className="flex flex-wrap gap-2">
                        <input ref={file} type="file" className="hidden" accept=".pol,.csv,.txt,.json,text/*" onChange={readFile} aria-label={t('boat.polarFile')} />
                        <button type="button" className={tonal} onClick={() => file.current?.click()}>{t('boat.polarFile')}</button>
                        {form.polar && <button type="button" className={tonal} onClick={() => setForm({ ...form, polar: null })}>{t('boat.polarRemove')}</button>}
                    </div>
                </div>
            )}
            <label className="block space-y-1">
                <span className="block text-caption font-semibold text-hud-secondary">{t('boat.shown3d')}</span>
                <select className={field} value={shown} onChange={showBoat}>
                    {configService.getBoatsData().map((b) => <option key={b.name} value={b.name}>{b.name}{b.source === 'bomea' ? ' · Bomea' : ''}</option>)}
                </select>
                <span className={`block ${small}`}>{t('boat.shown3dDesc')}</span>
            </label>
            {errors.length > 0 && <p role="alert" className="text-label text-oRed font-bold">{t(errors.includes('draft') ? 'boat.needDraft' : 'boat.toFix')}</p>}
            <Actions>
                <button type="button" className={tonal} onClick={onRestart}>{t('boat.restart')}</button>
                <button type="button" className={tonal} onClick={closeBoatPage}>{t('boat.cancel')}</button>
                <button type="submit" className={primary} disabled={busy}>{busy ? '…' : t('boat.save')}</button>
            </Actions>
        </form>
    );
};

/** Giving Bomea what it does not have: only when the crew asks, after seeing what leaves */
const Share = ({ boat, unit }) => {
    const { t } = useTranslation();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const data = contribution(boat);
    const key = JSON.stringify(data);
    const [sent, setSent] = useState(() => configService.get('boatGiven') === key);
    if (!data) return null;
    const metres = (x) => `${Math.round((unit === 'ft' ? x / 0.3048 : x) * 100) / 100} ${unit}`;
    const list = [
        ['model', data.model], ['length', data.length_m], ['beam', data.beam_m], ['draft', data.draft_m], ['draftUp', data.draft_up_m], ['polar', data.polar && t('boat.from.file')],
    ].filter(([, x]) => x !== undefined);
    const run = async (work) => {
        setBusy(true); setError(null);
        try { await work(); } catch (e) { setError(e); }
        setBusy(false);
    };
    const give = () => run(async () => { await Bomea.contribute(data); configService.set('boatGiven', key); setSent(true); });
    return (
        <div className="p-4 rounded-xl bg-hud-bg border border-hud space-y-2">
            <div className="text-label font-bold">{t('boat.share')}<Experimental /></div>
            {sent ? <p role="status" className="text-label text-oGreen">{t('boat.shareThanks')}</p> : (
                <>
                    <p className={small}>{t('boat.shareWhy')}</p>
                    <ul className="text-label">{list.map(([k, x]) => <li key={k}><span className="text-hud-muted">{t(`boat.${k}`)}</span> {typeof x === 'number' ? metres(x) : x}</li>)}</ul>
                    <p className={small}>{t('boat.shareRights')}</p>
                    {error && <p role="alert" className="text-label text-oRed">{error.bomea ? t(`bomea.errors.${error.bomea}`) : error.message}</p>}
                    <Actions>
                        {Bomea.isConnected()
                            ? <button type="button" className={tonal} disabled={busy} onClick={give}>{busy ? '…' : t('boat.shareDo')}</button>
                            : <button type="button" className={tonal} disabled={busy} onClick={() => run(Bomea.connect)}>{t('bomea.connect')}</button>}
                    </Actions>
                </>
            )}
        </div>
    );
};

const Saved = ({ unit, onEdit }) => {
    const { t } = useTranslation();
    const { boat, shared } = useBoat();
    return (
        <>
            <h2 className="text-value font-semibold">{boat.model || t('boat.title')}</h2>
            <p role="status" className="text-label">{t(shared ? 'boat.shared' : 'boat.kept')}</p>
            <Share key={JSON.stringify(boat)} boat={boat} unit={unit} />
            <Actions>
                <button type="button" className={tonal} onClick={onEdit}>{t('boat.edit')}</button>
                <button type="button" className={primary} onClick={closeBoatPage}>{t('boat.close')}</button>
            </Actions>
        </>
    );
};

/**
 * "My boat": where the data come from, the form, then what was kept. Under the
 * alarms, which stay on top of it.
 */
const BoatPage = () => {
    const { t } = useTranslation();
    const { boat } = useBoat();
    const values = useSignalKPaths(PATHS);
    const unit = getDepthUnitLabel() === 'm' ? 'm' : 'ft';
    const [step, setStep] = useState(boat ? 'saved' : 'sources');
    const [initial, setInitial] = useState(null);
    const found = fromSignalK(values);
    const page = useRef(null);
    useEffect(() => { page.current?.scrollTo(0, 0); page.current?.focus(); }, [step]);

    const fill = (...sources) => { setInitial(fillForm(sources, unit)); setStep('form'); };
    return (
        <div ref={page} tabIndex={-1} role="dialog" aria-label={t('boat.title')} onKeyDown={(e) => { if (e.key === 'Escape') closeBoatPage(); }}
            className="absolute inset-0 z-30 overflow-y-auto bg-rightPaneBg text-hud-main focus:outline-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 space-y-4">
                {step === 'sources' && <Sources found={found} onManual={() => fill()} onSignalK={() => fill(['signalk', found])}
                    onBomea={() => setStep('search')} onTemplate={() => fill(['template', TEMPLATE])} />}
                {step === 'search' && <Search onBack={() => setStep('sources')} onManual={(model) => fill(['manual', { model }], ['signalk', found])}
                    onTake={(model) => fill(['signalk', found], ['bomea', model])} />}
                {step === 'form' && <Form initial={initial} unit={unit} onRestart={() => setStep('sources')} onSaved={() => setStep('saved')} />}
                {step === 'saved' && boat && <Saved unit={unit} onEdit={() => { setInitial(editForm(boat, unit)); setStep('form'); }} />}
            </div>
        </div>
    );
};

export default BoatPage;
