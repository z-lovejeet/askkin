// Kin Family PWA (SPEC B5.4): Google sign-in → pair with the 6-digit code / QR → inbox of help
// requests and scam alerts (realtime) → reply. Only redacted summaries are ever shown here.
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getToken } from 'firebase/app-check';
import { ArrowLeft, Bell, BellOff, CheckCircle2, HandHeart, Loader2, LogOut, PauseCircle, Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { initKin } from '@askkin/shared/firebase';
import { joinFamily, sendMessage, setStatus, watchFamily, watchMessages, watchRequests, type FamilyDoc, type FamilyMessage, type FamilyRequest } from '@askkin/shared/family';
import { runTask, T9_WEEKLY_DIGEST, type RunResult, type WeeklyDigest } from '@askkin/shared';
import { Sparkles, Cloud } from 'lucide-react';
import '../styles.css';

// Reference each variable directly: `import.meta.env` as a whole would inline every VITE_ value.
const kin = initKin({
  VITE_FB_API_KEY: import.meta.env.VITE_FB_API_KEY, VITE_FB_AUTH_DOMAIN: import.meta.env.VITE_FB_AUTH_DOMAIN, VITE_FB_PROJECT_ID: import.meta.env.VITE_FB_PROJECT_ID,
  VITE_FB_STORAGE_BUCKET: import.meta.env.VITE_FB_STORAGE_BUCKET, VITE_FB_MESSAGING_SENDER_ID: import.meta.env.VITE_FB_MESSAGING_SENDER_ID, VITE_FB_APP_ID: import.meta.env.VITE_FB_APP_ID,
  VITE_RECAPTCHA_SITE_KEY: import.meta.env.VITE_RECAPTCHA_SITE_KEY, VITE_RECAPTCHA_ENTERPRISE: import.meta.env.VITE_RECAPTCHA_ENTERPRISE,
  // Debug token only in local dev builds; the hosted bundle never contains it (scripts/check-no-secrets.mjs).
  VITE_APPCHECK_DEBUG_TOKEN: import.meta.env.DEV ? import.meta.env.VITE_APPCHECK_DEBUG_TOKEN : undefined,
}, { context: 'web', allowDebugToken: import.meta.env.DEV });
document.documentElement.style.fontSize = '16px';

const btn = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-colors disabled:opacity-50';
const SCEN: Record<string, string> = {
  tech_support_popup: 'Fake virus warning', digital_arrest: 'Fake police / "digital arrest"', kyc_update: 'Fake KYC / disconnection', job_fee: 'Job asking for a fee',
  parcel_customs: 'Parcel / customs fee', refund_overpayment: 'Refund trick', investment: 'Investment scam', lottery_prize: 'Lottery / prize', remote_access: 'Remote-access app', other: 'Possible scam', none: 'Help request',
};
const ago = (r: FamilyRequest) => { const t = r.createdAt?.toMillis(); if (!t) return 'just now'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };

function useAppCheck() {
  const [state, setState] = useState<'checking' | 'ok' | 'off'>('checking');
  useEffect(() => { getToken(kin.appCheck).then(() => setState('ok'), () => setState('off')); }, []);
  return state;
}

function App() {
  const appCheck = useAppCheck();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [fid, setFid] = useState<string | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(kin.auth, async (u) => {
    setUser(u);
    if (!u) { setFid(null); return; }
    const snap = await getDoc(doc(kin.db, 'users', u.uid)).catch(() => null);
    setFid((snap?.data()?.familyId as string | undefined) ?? null);
  }), []);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-mist">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2.5"><img src="/icons/icon128.png" alt="" className="size-9 rounded-xl" /><div><h1 className="font-bold leading-tight">Kin Family</h1><p className="text-xs text-ink-600">by AskKin</p></div></div>
        {user && <button onClick={() => void signOut(kin.auth)} className="rounded-xl p-2 text-ink-600 hover:bg-mist" aria-label="Sign out"><LogOut className="size-5" /></button>}
      </header>
      <main className="flex-1 p-4">
        {user === undefined || (user && fid === undefined) ? <p className="flex items-center gap-2 p-6 text-ink-600"><Loader2 className="size-5 animate-spin" aria-hidden /> Loading…</p>
          : !user ? <SignIn /> : !fid ? <Pair user={user} onJoined={setFid} /> : <Home user={user} fid={fid} />}
      </main>
      <footer className="px-4 pb-5 pt-2 text-center text-xs text-ink-600" aria-live="polite">
        {appCheck === 'ok' ? 'Protected by Firebase App Check ✓' : appCheck === 'checking' ? 'Checking app integrity…' : 'App Check unavailable on this device'} · <a className="underline" href="/privacy">Privacy</a>
      </footer>
    </div>
  );
}

function SignIn() {
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="space-y-5 pt-6">
      <div className="rounded-3xl bg-white p-6 shadow-lift">
        <h2 className="text-2xl font-bold leading-tight">Be there when your parent needs help</h2>
        <p className="mt-3 text-ink-600">See when Mum or Dad is stuck on a screen or paused on a likely scam, and reply in seconds. You only ever see a short, private summary, never their screen.</p>
        <button className={`${btn} mt-6 w-full bg-ink-900 text-white hover:bg-kin-teal-900`} onClick={() => signInWithPopup(kin.auth, new GoogleAuthProvider()).catch((e) => setErr(String(e.message)))}>
          <svg aria-hidden viewBox="0 0 24 24" className="size-5"><path fill="#fff" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#fff" opacity=".8" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#fff" opacity=".6" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z"/><path fill="#fff" opacity=".9" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z"/></svg>
          Sign in with Google
        </button>
        {err && <p className="mt-3 text-sm text-danger-red-700" role="alert">{err}</p>}
      </div>
      <ul className="space-y-2 px-1 text-[15px] text-ink-600">
        <li className="flex gap-2"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-kin-teal-700" /> No screen sharing, no remote control.</li>
        <li className="flex gap-2"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-kin-teal-700" /> Phone numbers, cards and codes are removed before anything reaches you.</li>
      </ul>
    </section>
  );
}

function Pair({ user, onJoined }: { user: User; onJoined: (fid: string) => void }) {
  const initial = new URLSearchParams(location.search).get('code')?.replace(/\D/g, '').slice(0, 6) ?? '';
  const [code, setCode] = useState(initial);
  const [name, setName] = useState(user.displayName?.split(' ')[0] ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const join = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { onJoined(await joinFamily(kin.db, user.uid, code, name.trim() || 'Family')); history.replaceState(null, '', '/family/'); }
    catch (e2) { setErr((e2 as Error).message.includes('permission') ? 'That code is not valid any more. Ask for a new one on the laptop.' : (e2 as Error).message); }
    setBusy(false);
  };
  return (
    <form onSubmit={join} className="space-y-4 rounded-3xl bg-white p-6 shadow-lift">
      <h2 className="text-xl font-bold">Connect to your parent's laptop</h2>
      <p className="text-ink-600">On their laptop, open Kin Guard → <b>Connect with family</b>. Type the 6-digit code shown there{initial ? ' (already filled in from the QR code)' : ''}.</p>
      <label className="block font-medium" htmlFor="code">Family code</label>
      <input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="min-h-14 w-full rounded-2xl border border-line px-4 text-center font-mono text-3xl tracking-[0.3em]" placeholder="••••••" />
      <label className="block font-medium" htmlFor="nm">Your name, as your parent knows you</label>
      <input id="nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="min-h-12 w-full rounded-2xl border border-line px-4" placeholder="e.g. Rohan" />
      {err && <p className="text-danger-red-700" role="alert">{err}</p>}
      <button className={`${btn} w-full bg-kin-teal-700 text-white hover:bg-kin-teal-900`} disabled={code.length !== 6 || busy}>{busy && <Loader2 aria-hidden className="size-5 animate-spin" />} Connect</button>
    </form>
  );
}

function useNotifications(reqs: FamilyRequest[] | null, parentName: string) {
  const [perm, setPerm] = useState<NotificationPermission>(typeof Notification === 'undefined' ? 'denied' : Notification.permission);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!reqs) return;
    if (!seen.current) { seen.current = new Set(reqs.map((r) => r.id)); return; } // don't notify for history
    for (const r of reqs) {
      if (seen.current.has(r.id)) continue;
      seen.current.add(r.id);
      if (perm === 'granted' && document.visibilityState === 'hidden') {
        new Notification(r.type === 'help' ? `${parentName} needs help` : `${parentName} paused on a likely scam`, { body: r.question ?? r.redactedSummary, icon: '/icons/icon128.png', tag: r.id });
      }
    }
  }, [reqs, perm, parentName]);
  return { perm, ask: () => Notification.requestPermission().then(setPerm) };
}

function Home({ user, fid }: { user: User; fid: string }) {
  const [family, setFamily] = useState<FamilyDoc | null>(null);
  const [reqs, setReqs] = useState<FamilyRequest[] | null>(null);
  const [tab, setTab] = useState<'help' | 'alerts'>('help');
  const [open, setOpen] = useState<FamilyRequest | null>(null);
  useEffect(() => watchFamily(kin.db, fid, setFamily), [fid]);
  useEffect(() => watchRequests(kin.db, fid, setReqs), [fid]);
  const parentUid = family?.parentUids[0];
  const parentName = (parentUid && family?.names?.[parentUid]) || 'Your parent';
  const notif = useNotifications(reqs, parentName);
  const help = useMemo(() => (reqs ?? []).filter((r) => r.type === 'help' || r.type === 'scam_card'), [reqs]);
  const alerts = useMemo(() => (reqs ?? []).filter((r) => r.type === 'pause_event' || r.type === 'message_flag'), [reqs]);
  const live = open && reqs?.find((r) => r.id === open.id);
  if (live) return <Detail user={user} fid={fid} req={live} parentName={parentName} onBack={() => setOpen(null)} />;
  const list = tab === 'help' ? help : alerts;
  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-kin-teal-900 p-5 text-white">
        <p className="text-sm text-white/70">Connected with</p>
        <p className="text-2xl font-bold">{parentName}'s laptop</p>
        <p className="mt-1 text-sm text-white/80">{help.filter((r) => r.status === 'open').length} open request{help.filter((r) => r.status === 'open').length === 1 ? '' : 's'} · {alerts.length} scam alert{alerts.length === 1 ? '' : 's'}</p>
        {notif.perm !== 'granted' && typeof Notification !== 'undefined' && (
          <button onClick={() => void notif.ask()} className={`${btn} mt-4 min-h-10 bg-white/15 text-sm text-white hover:bg-white/25`}><Bell aria-hidden className="size-4" /> Alert me when this tab is in the background</button>
        )}
        {notif.perm === 'granted' && <p className="mt-3 flex items-center gap-1.5 text-sm text-white/80"><Bell aria-hidden className="size-4" /> Alerts on while this page is open</p>}
      </section>
      {reqs && reqs.length > 0 && <Digest reqs={reqs} parentName={parentName} />}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 shadow-sm" role="tablist">
        {(['help', 'alerts'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-xl font-semibold ${tab === t ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>
            {t === 'help' ? `Help (${help.length})` : `Scam alerts (${alerts.length})`}
          </button>
        ))}
      </div>
      {reqs === null ? <p className="p-4 text-ink-600">Loading…</p> : list.length === 0 ? (
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
          {tab === 'help' ? <HandHeart aria-hidden className="mx-auto size-10 text-kin-teal-700" /> : <BellOff aria-hidden className="mx-auto size-10 text-ink-400" />}
          <p className="mt-3 font-semibold">{tab === 'help' ? 'No requests yet' : 'No scam alerts'}</p>
          <p className="mt-1 text-ink-600">{tab === 'help' ? `When ${parentName} presses "Ask you", it shows up here instantly.` : `If Kin Guard pauses ${parentName} on a likely scam, you'll see it here.`}</p>
        </div>
      ) : (
        <ul className="space-y-2" aria-live="polite">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => setOpen(r)} className="flex w-full gap-3 rounded-3xl bg-white p-4 text-left shadow-sm hover:ring-2 hover:ring-kin-teal-100">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${r.type === 'help' ? 'bg-kin-teal-50 text-kin-teal-700' : 'bg-danger-red-50 text-danger-red-700'}`}>
                  {r.type === 'help' ? <HandHeart aria-hidden className="size-5" /> : r.type === 'pause_event' ? <PauseCircle aria-hidden className="size-5" /> : <ShieldAlert aria-hidden className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{r.type === 'help' ? (r.question ?? 'Needs help') : SCEN[r.scenario] ?? 'Possible scam'}</span><span className="shrink-0 text-xs text-ink-600">{ago(r)}</span></span>
                  <span className="mt-0.5 line-clamp-2 block text-sm text-ink-600">{r.redactedSummary}</span>
                  {r.type === 'help' && <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${r.status === 'open' ? 'bg-amber-100 text-caution-amber-700' : 'bg-green-100 text-safe-green-700'}`}>{r.status === 'open' ? 'Needs a reply' : r.status === 'answered' ? 'Replied' : 'Resolved'}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Weekly digest (SPEC B4 #14, T9): cloud-only (no Nano in mobile Chrome), input = the family's already-redacted docs. */
function Digest({ reqs, parentName }: { reqs: FamilyRequest[]; parentName: string }) {
  const [res, setRes] = useState<RunResult<WeeklyDigest> | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showSent, setShowSent] = useState(false);
  const week = reqs.filter((r) => (r.createdAt?.toMillis() ?? Date.now()) > Date.now() - 7 * 86_400_000);
  const run = async () => {
    setBusy(true); setErr(null);
    const lines = week.slice(0, 30).map((r) => `- ${r.type === 'help' ? 'Help request' : r.type === 'pause_event' ? 'Scam paused' : r.type === 'message_flag' ? 'Scam message flagged' : 'Scam card'} (${r.scenario}): ${r.question ? r.question + ' | ' : ''}${r.redactedSummary}`).join('\n');
    try { setRes(await runTask('weekly_digest', `${T9_WEEKLY_DIGEST}\nParent: ${parentName}\nLast 7 days:\n${lines}`)); }
    catch (e) { setErr(String((e as Error).message).slice(0, 160)); }
    setBusy(false);
  };
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold"><Sparkles aria-hidden className="size-5 text-kin-indigo-600" /> This week</h2>
        {!res && <button onClick={run} disabled={busy || week.length === 0} className={`${btn} min-h-10 border border-line text-sm`}>{busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null} Summarise {week.length} item{week.length === 1 ? '' : 's'}</button>}
      </div>
      {err && <p className="mt-2 text-sm text-danger-red-700" role="alert">Couldn't summarise right now: {err}</p>}
      {res && (
        <div className="mt-3 space-y-3" aria-live="polite">
          <p>{res.data.summary}</p>
          {res.data.topics.length > 0 && <p className="flex flex-wrap gap-1.5">{res.data.topics.map((t) => <span key={t} className="rounded-full bg-mist px-2.5 py-1 text-sm">{t}</span>)}</p>}
          {res.data.tips.length > 0 && <div><p className="text-sm font-medium text-ink-600">Teaching tips</p><ul className="mt-1 list-disc space-y-0.5 pl-5 text-[15px]">{res.data.tips.map((t) => <li key={t}>{t}</li>)}</ul></div>}
          <button onClick={() => setShowSent((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-kin-indigo-600 px-3 py-1 text-sm font-semibold text-white" aria-expanded={showSent}><Cloud aria-hidden className="size-4" /> Cloud · redacted</button>
          {showSent && res.sent && <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-2xl bg-kin-indigo-50 p-3 text-xs">{res.sent.text}</pre>}
        </div>
      )}
    </section>
  );
}

const QUICK = ['Calling you now', "Don't click anything", 'Try step 2 again', 'Close that tab, it’s fake'];

function Detail({ user, fid, req, parentName, onBack }: { user: User; fid: string; req: FamilyRequest; parentName: string; onBack: () => void }) {
  const [msgs, setMsgs] = useState<FamilyMessage[]>([]);
  const [text, setText] = useState('');
  useEffect(() => watchMessages(kin.db, fid, req.id, setMsgs), [fid, req.id]);
  const send = async (t: string) => {
    const v = t.trim(); if (!v) return; setText('');
    await sendMessage(kin.db, fid, req.id, user.uid, v);
    if (req.status === 'open') await setStatus(kin.db, fid, req.id, 'answered').catch(() => {});
  };
  return (
    <div className="space-y-4">
      <button onClick={onBack} className="-ml-1 flex items-center gap-1.5 rounded-xl px-2 py-2 font-semibold hover:bg-white"><ArrowLeft aria-hidden className="size-5" /> Inbox</button>
      <section className="rounded-3xl bg-white p-5 shadow-lift">
        <p className={`text-sm font-semibold ${req.type === 'help' ? 'text-kin-teal-700' : 'text-danger-red-700'}`}>{req.type === 'help' ? `${parentName} needs help` : SCEN[req.scenario] ?? 'Possible scam'} · {ago(req)}</p>
        {req.question && <h2 className="mt-1 text-xl font-bold leading-snug">{req.question}</h2>}
        <p className="mt-3 rounded-2xl bg-mist p-3">{req.redactedSummary}</p>
        {req.appGuess && <p className="mt-2 text-sm text-ink-600">App: {req.appGuess}</p>}
        {req.stepsTried && req.stepsTried.length > 0 && (
          <div className="mt-3"><p className="text-sm font-medium text-ink-600">Steps Kin Guard already showed</p><ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[15px]">{req.stepsTried.map((s) => <li key={s}>{s}</li>)}</ol></div>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-600"><ShieldCheck aria-hidden className="size-3.5 text-kin-teal-700" /> Redacted on {parentName}'s laptop. No screenshot is ever shared.</p>
      </section>
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="space-y-2" aria-live="polite">
          {msgs.length === 0 && <p className="text-ink-600">No replies yet. {parentName} sees your reply in Kin Guard right away.</p>}
          {msgs.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-2xl px-3.5 py-2 ${m.fromUid === user.uid ? 'ml-auto bg-kin-teal-700 text-white' : 'bg-mist'}`}>{m.text}</div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} onClick={() => void send(q)} className="rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:border-kin-teal-700">{q}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="mt-3 flex gap-2">
          <label htmlFor="r" className="sr-only">Reply</label>
          <input id="r" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={`Reply to ${parentName}…`} className="min-h-12 flex-1 rounded-2xl border border-line px-4" />
          <button className={`${btn} bg-kin-teal-700 text-white`} disabled={!text.trim()} aria-label="Send reply"><Send aria-hidden className="size-5" /></button>
        </form>
        {req.status !== 'resolved' && <button onClick={() => void setStatus(kin.db, fid, req.id, 'resolved')} className={`${btn} mt-3 w-full border border-line text-ink-600`}><CheckCircle2 aria-hidden className="size-5" /> Mark resolved</button>}
      </section>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
