import { useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Cloud, ExternalLink, Loader2, Search, ShieldAlert, ShieldCheck, Volume2, X } from 'lucide-react';
import { localizeLines, toEntity, uiFor, verifyEntity, type VerifyOutcome } from '@askkin/shared';
import { ReportHelper } from './ReportHelper';
import { kin } from '../../lib/kin';
import { Button, Card, SourceBadge } from '../../ui/components';
import type { HelpState, Sent, Src, StepView } from './useHelpFlow';
import type { Shot } from '../../lib/capture';
import { LANGS, type Lang } from '../../lib/settings';

// ---------------- Progress ----------------
const STAGES: { key: HelpState['stage']; label: string; where: 'device' | 'cloud' }[] = [
  { key: 'capture', label: 'Taking a picture of this page', where: 'device' },
  { key: 'ocr', label: 'Reading the words', where: 'device' },
  { key: 'triage', label: 'Understanding the screen', where: 'device' },
  { key: 'steps', label: 'Asking for steps (short private summary only)', where: 'cloud' },
];
export function ProgressView({ stage }: { stage: HelpState['stage'] }) {
  const idx = STAGES.findIndex((s) => s.key === stage);
  return (
    <Card>
      <p className="text-xl font-semibold">One moment…</p>
      <p className="mt-1 text-ink-600">Everything up to the last step happens on this computer.</p>
      <ol className="mt-4 space-y-3" aria-live="polite">
        {STAGES.map((s, i) => (
          <li key={s.key} className={`flex items-center gap-3 ${i > idx ? 'text-ink-600' : ''}`}>
            {i < idx ? <Check aria-hidden className="size-5 text-safe-green-700" /> : i === idx ? <Loader2 aria-hidden className="size-5 animate-spin text-kin-teal-700" /> : <span className="size-5 rounded-full border-2 border-line" />}
            <span className="flex-1">{s.label}</span>
            {s.where === 'device' ? <ShieldCheck aria-label="on this device" className="size-4 text-kin-teal-700" /> : <Cloud aria-label="cloud" className="size-4 text-kin-indigo-600" />}
          </li>
        ))}
      </ol>
    </Card>
  );
}

// ---------------- What was sent ----------------
export function WhatWasSent({ open, onClose, source, sent }: { open: boolean; onClose: () => void; source: Src; sent: Sent | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl p-0 backdrop:bg-ink-900/50" aria-labelledby="wws-title">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id="wws-title" className="text-xl font-semibold">What was sent</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-mist" aria-label="Close"><X className="size-5" /></button>
        </div>
        {source !== 'in_cloud' || !sent ? (
          <p className="mt-3 flex gap-2 rounded-2xl bg-kin-teal-50 p-4"><ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-kin-teal-700" />
            <span><b>Nothing left this computer.</b> {source === 'rules' ? 'This came from built-in safety rules.' : 'This answer was made by Gemini Nano, running inside Chrome on this device.'}</span></p>
        ) : (
          <>
            <p className="mt-3 text-ink-600">Only this text went to <b>{sent.model}</b>{sent.grounded ? ' with Google Search' : ''}. No screenshot, no chats. Personal details were replaced with tags like [PHONE] before sending.</p>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl bg-kin-indigo-50 p-4 text-sm leading-relaxed text-ink-900">{sent.text}</pre>
          </>
        )}
        <Button variant="secondary" className="mt-4 w-full" onClick={onClose}>Close</Button>
      </div>
    </dialog>
  );
}

// ---------------- Scam card ----------------
const isMac = /Mac/i.test(navigator.platform);
export function ScamCard({ state, onDone, onBadge, onTell, tellLabel, lang }: { state: HelpState; onDone: () => void; onBadge: () => void; onTell: () => void; tellLabel: string; lang: Lang }) {
  const t = state.triage!.data;
  const ui = uiFor(lang);
  const baseFlags = (t.red_flags.length ? t.red_flags : ['It tries to scare you into acting fast']).slice(0, 3);
  const [flags, setFlags] = useState(baseFlags);
  const [tr, setTr] = useState<null | { source: Src; sent: Sent | null }>(null);
  const [trOpen, setTrOpen] = useState(false);
  const [report, setReport] = useState(false);
  useEffect(() => { if (lang !== 'en') void localizeLines(baseFlags, lang).then((r) => { if (r.source !== 'rules') { setFlags(r.lines); setTr({ source: r.source, sent: r.sent }); } }); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const [closed, setClosed] = useState(false);
  const [verify, setVerify] = useState<VerifyOutcome | 'loading' | null>(null);
  const [showSent, setShowSent] = useState(false);
  const runVerify = async () => { setVerify('loading'); setVerify(await verifyEntity(toEntity(state.shot?.pageUrl ?? ''), kin.rcValues().playbook)); };
  const closeTab = async () => { if (state.shot) await chrome.tabs.remove(state.shot.tabId).catch(() => {}); setClosed(true); };
  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-lift" role="alert" aria-live="assertive">
      <div className="h-2 bg-danger-red-700" />
      <div className="p-5">
        <p className="flex items-center gap-2 text-danger-red-700"><ShieldAlert aria-hidden className="size-6" /><span className="font-semibold">{ui.scamWarning}</span></p>
        <h2 className="mt-2 text-2xl font-bold leading-tight">{ui.fakeAlert}</h2>
        <ul className="mt-4 space-y-2">
          {flags.map((f) => (
            <li key={f} className="flex gap-2.5 rounded-2xl bg-danger-red-50 px-3.5 py-2.5"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger-red-700" />{f}</li>
          ))}
        </ul>
        <p className="mt-4 rounded-2xl border-2 border-ink-900 p-4 text-lg font-semibold">
          {closed ? 'Done. That page is closed. Don’t call any number it showed.' : ui.closeTab(isMac ? 'Cmd' : 'Ctrl')}
        </p>
        <div className="mt-4 grid gap-2">
          {!closed && <Button variant="danger" onClick={closeTab}>{ui.closeForMe}</Button>}
          <Button variant="secondary" onClick={onDone}>{closed ? 'Back to home' : ui.iClosed}</Button>
          <Button variant="secondary" onClick={onTell}>{tellLabel}</Button>
          {!closed && state.shot?.pageUrl.startsWith('http') && <Button variant="quiet" onClick={runVerify} disabled={verify === 'loading'}><Search aria-hidden className="size-5" /> Verify this site</Button>}
        </div>
        {verify === 'loading' && <p className="mt-3 rounded-2xl bg-mist p-3" aria-live="polite">Checking just this site's address…</p>}
        {verify && verify !== 'loading' && (
          <div aria-live="polite" className={`mt-3 rounded-2xl p-4 ${verify.verdict === 'official' ? 'bg-green-50' : verify.verdict === 'suspicious' ? 'bg-danger-red-50' : 'bg-amber-50'}`}>
            <p className="font-semibold">{verify.verdict === 'official' ? '✅ Official' : verify.verdict === 'suspicious' ? '⚠ Looks suspicious' : '❔ Not confirmed'}: {verify.entity.value}</p>
            <p className="mt-1">{verify.explanation}</p>
            {verify.flags.length > 0 && <ul className="mt-2 list-disc pl-5 text-ink-600">{verify.flags.map((f) => <li key={f}>{f}</li>)}</ul>}
            {verify.sources.length > 0 && <p className="mt-2 text-sm">{verify.sources.slice(0, 2).map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="mr-3 text-kin-teal-700 underline">{s.title}</a>)}</p>}
            <div className="mt-2"><SourceBadge source={verify.source} onClick={() => setShowSent(true)} /></div>
            <WhatWasSent open={showSent} onClose={() => setShowSent(false)} source={verify.source} sent={verify.sent} />
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap gap-2"><SourceBadge source={state.triage!.source} onClick={onBadge} />
            {tr && <button onClick={() => setTrOpen(true)} className="rounded-full bg-mist px-3 py-1 text-sm font-semibold text-ink-600">{ui.translated}: {tr.source === 'on_device' ? 'on this device' : 'cloud · redacted'}</button>}</span>
          <span className="text-sm text-ink-600">Risk {t.risk}/100</span>
        </div>
        {tr && <WhatWasSent open={trOpen} onClose={() => setTrOpen(false)} source={tr.source} sent={tr.sent} />}
        {!report ? <Button variant="quiet" className="mt-3 w-full" onClick={() => setReport(true)}>Report this scam</Button>
          : <div className="mt-3"><ReportHelper scenario={t.scenario} flags={baseFlags} pageUrl={state.shot?.pageUrl ?? ''} defaultCountry={lang === 'hi' ? 'IN' : 'IN'} /></div>}
      </div>
    </section>
  );
}

// ---------------- Steps with arrows on the local screenshot ----------------
function ArrowOverlay({ shot, items, active }: { shot: Shot; items: StepView[]; active: number }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <img src={shot.url} alt="Your screen, with numbered arrows (stays on this computer)" className="block w-full" />
      <svg viewBox={`0 0 ${shot.width} ${shot.height}`} className="absolute inset-0 size-full" aria-hidden>
        <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4F46E5" /></marker></defs>
        {items.map((st, i) => st.box && (
          <g key={st.n} opacity={i === active ? 1 : 0.55}>
            <rect x={st.box.x0 - 8} y={st.box.y0 - 6} width={st.box.x1 - st.box.x0 + 16} height={st.box.y1 - st.box.y0 + 12} rx="10" fill="rgba(79,70,229,0.12)" stroke="#4F46E5" strokeWidth={i === active ? 5 : 3} />
            <line x1={Math.max(40, st.box.x0 - 120)} y1={st.box.y0 - 50} x2={st.box.x0 - 12} y2={(st.box.y0 + st.box.y1) / 2} stroke="#4F46E5" strokeWidth="6" markerEnd="url(#head)" />
            <circle cx={Math.max(40, st.box.x0 - 120)} cy={st.box.y0 - 50} r="30" fill="#4F46E5" />
            <text x={Math.max(40, st.box.x0 - 120)} y={st.box.y0 - 50} dy="11" textAnchor="middle" fontSize="32" fontWeight="700" fill="#fff">{st.n}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function StepsView({ state, lang, onBadge, onDone, onStuck, onAsk, stuckLabel }: {
  state: HelpState; lang: Lang; onBadge: (which: 'triage' | 'steps') => void; onDone: () => void; onStuck: () => void; onAsk: (q: string) => void; stuckLabel: string;
}) {
  const st = state.steps!;
  const [active, setActive] = useState(0);
  const [q, setQ] = useState('');
  const speak = () => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(st.items.map((s) => `Step ${s.n}. ${s.instruction}`).join(' '));
    u.lang = LANGS[lang].speech; u.rate = 0.9;
    speechSynthesis.speak(u);
  };
  const sources = st.grounded && st.data.sources.length ? st.data.sources : st.curated;
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-ink-600">You asked</p>
        <h2 className="text-xl font-semibold leading-snug">{state.question}</h2>
        <div className="mt-2 flex flex-wrap gap-2"><SourceBadge source={state.triage!.source} onClick={() => onBadge('triage')} /><SourceBadge source={st.source} onClick={() => onBadge('steps')} /></div>
      </Card>
      {state.shot && <ArrowOverlay shot={state.shot} items={st.items} active={active} />}
      {st.data.caution && <p className="flex gap-2 rounded-2xl bg-amber-50 p-4 text-caution-amber-700"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />{st.data.caution}</p>}
      <Card>
        <ol className="space-y-2" aria-label="Steps">
          {st.items.map((s, i) => (
            <li key={s.n}>
              <button onClick={() => setActive(i)} aria-current={i === active} className={`flex w-full gap-3 rounded-2xl p-3 text-left ${i === active ? 'bg-kin-indigo-50 ring-2 ring-kin-indigo-600' : 'hover:bg-mist'}`}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-kin-indigo-600 font-bold text-white">{s.n}</span>
                <span className="pt-0.5">{s.instruction}{s.target_label && !s.box && <span className="block text-sm text-ink-600">Look for “{s.target_label}”</span>}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={onDone}><Check aria-hidden className="size-5" /> It worked</Button>
          <Button variant="secondary" onClick={speak}><Volume2 aria-hidden className="size-5" /> Read aloud</Button>
        </div>
        <Button variant="quiet" className="mt-2 w-full" onClick={onStuck}>{stuckLabel}</Button>
      </Card>
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) onAsk(q.trim()); }} className="flex gap-2">
          <label htmlFor="q" className="sr-only">Ask something else about this screen</label>
          <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask something else…" className="min-h-12 flex-1 rounded-2xl border border-line px-4" />
          <Button type="submit" variant="secondary" disabled={!q.trim()}>Ask</Button>
        </form>
        {sources.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-ink-600">Official help</p>
            <ul className="mt-1 space-y-1">{sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-kin-teal-700 underline">{s.title}<ExternalLink aria-hidden className="size-3.5" /></a></li>)}</ul>
          </div>
        )}
      </Card>
    </div>
  );
}

// ---------------- No-Nano consent ----------------
export function ConsentView({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <Card>
      <SourceBadge source="rules" />
      <h2 className="mt-3 text-xl font-semibold">The helper on this computer isn't available</h2>
      <p className="mt-2 text-ink-600">Basic scam protection found nothing worrying. To get steps, I can send a <b>short text description with personal details removed</b> to the cloud. Your screenshot never leaves this computer.</p>
      <div className="mt-4 grid gap-2"><Button onClick={onYes}>Yes, send the redacted text</Button><Button variant="secondary" onClick={onNo}>No thanks</Button></div>
    </Card>
  );
}

export function ErrorView({ message, onRetry, onHome }: { message: string; onRetry: () => void; onHome: () => void }) {
  return (
    <Card>
      <p className="flex items-center gap-2 font-semibold text-caution-amber-700"><CircleAlert aria-hidden className="size-5" /> That didn't work</p>
      <p className="mt-2">{message}</p>
      <div className="mt-4 grid grid-cols-2 gap-2"><Button onClick={onRetry}>Try again</Button><Button variant="secondary" onClick={onHome}>Home</Button></div>
    </Card>
  );
}
