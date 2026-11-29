// Side panel (SPEC B5.2): home with one big Help me button → Help flow (progress, scam card or steps).
import { useEffect, useState } from 'react';
import { ArrowLeft, HandHeart, History, ShieldAlert, Trash2, Users } from 'lucide-react';
import { deviceAiStatus } from '@askkin/shared';
import { sendToOffscreen, type OffscreenStatus } from '../lib/messages';
import { Button, Card, StatusRow } from '../ui/components';
import { useHelpFlow, type Src } from './help/useHelpFlow';
import { ConsentView, ErrorView, ProgressView, ScamCard, StepsView, WhatWasSent } from './help/HelpViews';
import { warmOcr } from '../lib/ocr';
import { clearHistory, loadHistory, type HistoryItem } from '../lib/history';
import { getLang, LANGS, setLang, type Lang } from '../lib/settings';
import '../lib/kin';
import { ConnectView } from './family/ConnectView';
import { Onboarding, isOnboarded } from './Onboarding';
import { Settings as SettingsView } from './Settings';
import { Settings as SettingsIcon, WifiOff } from 'lucide-react';
import { AskFamily, Thread, useFamilyName } from './family/AskFamily';
import { FamilyInbox } from './family/FamilyInbox';
import { getFamilyLink, type FamilyLink } from '../lib/family';
import type { FamilyRequest, NewRequest } from '@askkin/shared/family';

/** Keep Gemini Nano loaded while the panel is open: the first call after Chrome starts can take ~20 s cold (Phase 0). */
let warmSession: unknown = null;
async function warmModel() {
  const LM = (globalThis as unknown as { LanguageModel?: { create(o: unknown): Promise<unknown> } }).LanguageModel;
  if (!LM || warmSession || (await deviceAiStatus(true)) !== 'available') return;
  warmSession = await LM.create({ expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] }).catch(() => null);
}

export function App() {
  const [status, setStatus] = useState<OffscreenStatus | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [lang, setLangState] = useState<Lang>('en');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [badge, setBadge] = useState<null | 'triage' | 'steps'>(null);
  const flow = useHelpFlow(lang);
  const st = flow.state;
  const [view, setView] = useState<'main' | 'connect' | 'ask' | 'inbox' | 'thread' | 'settings'>('main');
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useEffect(() => { void isOnboarded().then(setOnboarded); }, []);
  const [link, setLink] = useState<FamilyLink | null>(null);
  const [draft, setDraft] = useState<NewRequest | null>(null);
  const [openReq, setOpenReq] = useState<FamilyRequest | null>(null);
  const { childName } = useFamilyName(link);
  const who = childName ?? 'family';
  useEffect(() => {
    void getFamilyLink().then(setLink);
    const onChange = (c: Record<string, chrome.storage.StorageChange>) => { if (c['askkin.family']) void getFamilyLink().then(setLink); };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, []);
  const askFamily = (d: NewRequest) => { setDraft(d); setView(link ? 'ask' : 'connect'); };
  const goHome = () => { setView('main'); flow.reset(); };
  const helpDraft = (): NewRequest => ({
    type: 'help', scenario: st.triage?.data.scenario ?? 'none', risk: st.triage?.data.risk ?? 0,
    redactedSummary: st.triage?.data.plain_summary ?? 'A screen on the computer', appGuess: st.triage?.data.app_guess ?? '',
    question: st.question ?? st.triage?.data.suggested_question, stepsTried: st.steps?.items.map((i) => i.instruction) ?? [], language: lang,
  });
  const scamDraft = (): NewRequest => ({
    type: 'scam_card', scenario: st.triage?.data.scenario ?? 'other', risk: st.triage?.data.risk ?? 90,
    redactedSummary: `Kin Guard spotted a fake alert: ${st.triage?.data.plain_summary ?? ''}`.slice(0, 600), appGuess: st.triage?.data.app_guess ?? '', language: lang,
  });

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    void getLang().then(setLangState);
    void loadHistory().then(setHistory);
    void warmOcr(); void warmModel();
    (async () => {
      try {
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' });
        setStatus(await sendToOffscreen<OffscreenStatus>({ target: 'offscreen', type: 'status' }));
      } catch { setStatus(null); }
    })();
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (st.stage === 'idle' || st.stage === 'help' || st.stage === 'scam') void loadHistory().then(setHistory); }, [st.stage]);

  const deviceReady = status ? status.deviceAi === 'available' : null;
  const home = st.stage === 'idle' && view === 'main';
  const badgeSource: Src = badge === 'steps' ? st.steps?.source ?? 'in_cloud' : st.triage?.source ?? 'on_device';
  const badgeSent = badge === 'steps' ? st.steps?.sent ?? null : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        {home ? (
          <div className="flex items-center gap-3">
            <img src="/icons/icon48.png" alt="" className="size-10 rounded-xl" />
            <div><h1 className="text-xl font-bold leading-tight">Kin Guard</h1><p className="text-sm text-ink-600">by AskKin</p></div>
          </div>
        ) : (
          <button onClick={goHome} className="-ml-2 flex items-center gap-2 rounded-xl px-2 py-2 font-semibold hover:bg-white"><ArrowLeft aria-hidden className="size-5" /> Home</button>
        )}
        <div className="flex items-center gap-1">
          <span className="rounded-xl bg-white px-2.5 py-1 text-sm font-medium text-ink-600" title="Language">{LANGS[lang].label}</span>
          {view !== 'settings' && <button onClick={() => setView('settings')} className="rounded-xl p-2.5 text-ink-600 hover:bg-white" aria-label="Settings"><SettingsIcon className="size-6" /></button>}
        </div>
      </header>

      <main className="flex-1 space-y-4 px-5 pb-6">
        {!online && <p role="status" className="flex items-center gap-2 rounded-2xl bg-ink-900 px-4 py-3 text-white"><WifiOff aria-hidden className="size-5 shrink-0" /> Offline: Scam Shield is still on. Step-by-step help and family messages need the internet.</p>}
        {onboarded === false && <Onboarding onDone={() => setOnboarded(true)} />}
        {view === 'settings' && <SettingsView lang={lang} onLang={(l) => { setLangState(l); void setLang(l); }} onBack={goHome} />}
        {onboarded !== false && home && (
          <>
            <Card className="bg-gradient-to-b from-white to-kin-teal-50">
              <p className="text-[22px] font-semibold leading-snug">Stuck on something?</p>
              <p className="mt-1 text-ink-600">I'll look at your screen here on this computer and show you what to click.</p>
              <Button className="mt-5 w-full min-h-16 text-xl" onClick={flow.start} aria-describedby="help-note"><HandHeart aria-hidden className="size-7" /> Help me</Button>
              <p id="help-note" className="mt-3 text-center text-sm text-ink-600">Your screen never leaves this computer.</p>
            </Card>
            <Card>
              <h2 className="text-lg font-semibold">Scam Shield</h2>
              <ul aria-live="polite" className="mt-1 divide-y divide-line">
                <StatusRow ok={true} label="Watching for scams" detail="On" />
                <StatusRow ok={deviceReady} label="Helper on this computer" detail={status ? (deviceReady ? 'Ready' : status.deviceAi === 'no_api' ? 'Basic protection' : 'Getting ready') : 'Checking'} />
                <StatusRow ok={true} label={online ? 'Online' : 'Offline: Scam Shield still on'} detail={online ? undefined : 'OK'} />
                <StatusRow ok={Boolean(childName)} label="Family" detail={childName ? `Connected with ${childName}` : link ? 'Waiting for them to join' : 'Not connected yet'} />
              </ul>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><History aria-hidden className="size-5 text-ink-600" /> Recent</h2>
                {history.length > 0 && <button onClick={() => void clearHistory().then(() => setHistory([]))} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-ink-600 hover:bg-mist"><Trash2 aria-hidden className="size-4" /> Delete all</button>}
              </div>
              {history.length === 0 ? <p className="mt-2 text-ink-600">Nothing yet. When something looks wrong, I'll tell you here, calmly.</p> : (
                <ul className="mt-2 divide-y divide-line">
                  {history.slice(0, 5).map((h) => (
                    <li key={h.id} className="flex gap-3 py-2.5">
                      {h.kind === 'scam' ? <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger-red-700" /> : <HandHeart aria-hidden className="mt-0.5 size-5 shrink-0 text-kin-teal-700" />}
                      <div className="min-w-0"><p className="truncate font-medium">{h.title}</p><p className="text-sm text-ink-600">{new Date(h.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</p></div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
        {view === 'main' && ['capture', 'ocr', 'triage', 'steps'].includes(st.stage) && <ProgressView stage={st.stage} />}
        {view === 'main' && st.stage === 'scam' && <ScamCard state={st} onDone={goHome} onBadge={() => setBadge('triage')} onTell={() => askFamily(scamDraft())} tellLabel={`Tell ${who}`} lang={lang} />}
        {view === 'main' && st.stage === 'help' && <StepsView state={st} lang={lang} onBadge={setBadge} onDone={goHome} onStuck={() => askFamily(helpDraft())} onAsk={flow.askAgain} stuckLabel={`Still stuck? Ask ${who}`} />}
        {view === 'connect' && <ConnectView onDone={() => { void getFamilyLink().then((l) => { setLink(l); setView(draft && l ? 'ask' : 'main'); }); }} />}
        {view === 'ask' && link && draft && <AskFamily link={link} draft={draft} onBack={goHome} />}
        {view === 'inbox' && link && <FamilyInbox link={link} who={who} onOpen={(r) => { setOpenReq(r); setView('thread'); }} />}
        {view === 'thread' && link && openReq && <Thread link={link} rid={openReq.id} title={openReq.question ?? openReq.redactedSummary} who={who} onBack={() => setView('inbox')} />}
        {view === 'main' && st.stage === 'consent' && <ConsentView onYes={flow.consentAndAsk} onNo={flow.reset} />}
        {view === 'main' && st.stage === 'error' && <ErrorView message={st.error ?? 'Something went wrong.'} onRetry={flow.start} onHome={flow.reset} />}
      </main>

      {onboarded !== false && home && (
        <footer className="sticky bottom-0 border-t border-line bg-white/90 px-5 py-3 backdrop-blur">
          {link && childName
            ? <Button variant="secondary" className="w-full" onClick={() => setView('inbox')}><Users aria-hidden className="size-5" /> Messages with {who}</Button>
            : <Button variant="secondary" className="w-full" onClick={() => setView('connect')}><Users aria-hidden className="size-5" /> Connect with family</Button>}
        </footer>
      )}
      <WhatWasSent open={badge !== null} onClose={() => setBadge(null)} source={badgeSource} sent={badgeSent} />
    </div>
  );
}
