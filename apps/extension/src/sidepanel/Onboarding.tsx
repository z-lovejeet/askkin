// First-run onboarding (SPEC B4 #1, B5.2 #1–3): welcome + language → "Get the helper ready" (the one-time
// Gemini Nano download via Firebase AI Logic's initializeDeviceModel, with a progress bar; must start from a
// click) → connect with family (skippable). Used full-page on install and inline in the side panel.
import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Download, HandHeart, ShieldCheck, WifiOff } from 'lucide-react';
import { deviceAiStatus, initDeviceModel } from '@askkin/shared';
import '../lib/kin';
import { Button, Card } from '../ui/components';
import { ConnectView } from './family/ConnectView';
import { LANGS, setLang, type Lang } from '../lib/settings';

export async function isOnboarded() { return Boolean((await chrome.storage.local.get('askkin.onboarded'))['askkin.onboarded']); }
const markOnboarded = () => chrome.storage.local.set({ 'askkin.onboarded': true });

type Step = 'welcome' | 'model' | 'family' | 'done';

export function Onboarding({ fullPage = false, onDone }: { fullPage?: boolean; onDone: () => void }) {
  const [step, setStep] = useState<Step>('welcome');
  const [lang, setL] = useState<Lang>('en');
  const [status, setStatus] = useState<string>('checking');
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { void deviceAiStatus(true).then(setStatus); }, []);
  const download = async () => {
    setErr(null); setProgress(0);
    try {
      await initDeviceModel((p) => setProgress(p));
      setProgress(1); setStatus(await deviceAiStatus(true));
    } catch (e) { setErr(String((e as Error).message)); setProgress(null); setStatus(await deviceAiStatus(true)); }
  };
  const finish = async () => { await markOnboarded(); setStep('done'); onDone(); };
  const capable = status !== 'no_api' && status !== 'unavailable';
  const ready = status === 'available';
  const dots = (['welcome', 'model', 'family'] as Step[]).indexOf(step);

  return (
    <div className={fullPage ? 'mx-auto max-w-xl px-5 py-10' : 'space-y-4'}>
      {fullPage && (
        <header className="mb-8 flex items-center gap-3">
          <img src="/icons/icon128.png" alt="" className="size-12 rounded-2xl" />
          <div><h1 className="text-2xl font-bold">Kin Guard</h1><p className="text-ink-600">by AskKin</p></div>
        </header>
      )}
      <ol className="mb-4 flex gap-2" aria-label="Setup progress">
        {['Welcome', 'Helper', 'Family'].map((l, i) => (
          <li key={l} className={`h-2 flex-1 rounded-full ${i <= dots ? 'bg-kin-teal-700' : 'bg-line'}`} aria-current={i === dots ? 'step' : undefined}><span className="sr-only">{l}</span></li>
        ))}
      </ol>

      {step === 'welcome' && (
        <Card>
          <HandHeart aria-hidden className="size-10 text-kin-teal-700" />
          <h2 className="mt-3 text-2xl font-bold leading-tight">AskKin helps you with any screen, and protects you from scams.</h2>
          <p className="mt-3 text-lg text-ink-600">Your screen never leaves this computer.</p>
          <fieldset className="mt-6">
            <legend className="font-semibold">Choose your language</legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(Object.keys(LANGS) as Lang[]).map((l) => (
                <label key={l} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 text-lg ${lang === l ? 'border-kin-teal-700 bg-kin-teal-50' : 'border-line bg-white'}`}>
                  <input type="radio" name="lang" value={l} checked={lang === l} onChange={() => setL(l)} className="size-5 accent-[#0F766E]" />{LANGS[l].label}
                </label>
              ))}
            </div>
            {lang === 'hi' && <p className="mt-3 rounded-2xl bg-kin-indigo-50 p-3 text-[15px]">हिंदी: answers come from the cloud with personal details removed, because the on-device helper doesn't speak Hindi yet. Scam protection still runs on this computer.</p>}
          </fieldset>
          <Button className="mt-6 w-full" onClick={() => { void setLang(lang); setStep('model'); }}>Continue</Button>
        </Card>
      )}

      {step === 'model' && (
        <Card>
          <Cpu aria-hidden className="size-10 text-kin-teal-700" />
          <h2 className="mt-3 text-2xl font-bold">Get the helper ready</h2>
          {capable ? (
            <>
              <p className="mt-2 text-ink-600">Kin Guard uses Gemini Nano, built into Chrome, so it can read screens and spot scams <b>on this computer</b>, even offline. It's a one-time download of a few minutes.</p>
              {progress !== null || ready ? (
                <div className="mt-5" aria-live="polite">
                  <div className="h-4 overflow-hidden rounded-full bg-kin-teal-50" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((ready ? 1 : progress ?? 0) * 100)} aria-label="Helper download">
                    <div className="h-full rounded-full bg-kin-teal-700 transition-[width] duration-200" style={{ width: `${Math.round((ready ? 1 : progress ?? 0) * 100)}%` }} />
                  </div>
                  <p className="mt-2 flex items-center gap-2 font-medium">{ready ? <><CheckCircle2 aria-hidden className="size-5 text-safe-green-700" /> The helper is ready on this computer</> : `Downloading… ${Math.round((progress ?? 0) * 100)}%`}</p>
                </div>
              ) : (
                <Button className="mt-5 w-full" onClick={download}><Download aria-hidden className="size-5" /> Download the helper</Button>
              )}
              {err && <p className="mt-3 text-caution-amber-700" role="alert">The download didn't start ({err}). You can continue; basic protection works now and you can try again later.</p>}
            </>
          ) : (
            <p className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-4 text-caution-amber-700"><ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
              This computer can't run the on-device helper (it needs desktop Chrome with enough memory and disk). Kin Guard will use <b className="mx-1">basic protection</b> rules instead, and will always ask before sending a redacted description to the cloud.</p>
          )}
          {!navigator.onLine && <p className="mt-3 flex gap-2 text-ink-600"><WifiOff aria-hidden className="size-5" /> You're offline. The download needs the internet once.</p>}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button onClick={() => setStep('family')} disabled={capable && !ready && progress !== null && progress < 1}>Continue</Button>
            {capable && !ready && <Button variant="secondary" onClick={() => setStep('family')}>Later</Button>}
          </div>
        </Card>
      )}

      {step === 'family' && (
        <>
          <ConnectView onDone={finish} />
          <Button variant="quiet" className="w-full" onClick={finish}>Skip for now</Button>
        </>
      )}

      {step === 'done' && fullPage && (
        <Card className="text-center">
          <CheckCircle2 aria-hidden className="mx-auto size-14 text-safe-green-700" />
          <h2 className="mt-3 text-2xl font-bold">You're all set</h2>
          <p className="mt-2 text-lg text-ink-600">Scam Shield is now on. Whenever you're stuck, click the <b>Kin Guard shield</b> at the top right of Chrome and press <b>Help me</b>.</p>
          <p className="mt-2 text-ink-600">Tip: click the puzzle piece and pin Kin Guard so it's always visible.</p>
        </Card>
      )}
    </div>
  );
}
