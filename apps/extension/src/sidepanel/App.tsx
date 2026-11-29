// Side panel home (SPEC B5.2 #4): one big Help me button, a calm status list, recent items.
// Phase 2 wires Help me to capture → OCR → T1 → scam card / guided steps.
import { useEffect, useState } from 'react';
import { HandHeart, History, Settings, Users } from 'lucide-react';
import { sendToOffscreen, type OffscreenStatus } from '../lib/messages';
import { Button, Card, StatusRow } from '../ui/components';

export function App() {
  const [status, setStatus] = useState<OffscreenStatus | null>(null);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    (async () => {
      try {
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' });
        setStatus(await sendToOffscreen<OffscreenStatus>({ target: 'offscreen', type: 'status' }));
      } catch { setStatus(null); }
    })();
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);

  const deviceReady = status ? status.deviceAi === 'available' : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        <div className="flex items-center gap-3">
          <img src="/icons/icon48.png" alt="" className="size-10 rounded-xl" />
          <div>
            <h1 className="text-xl font-bold leading-tight">Kin Guard</h1>
            <p className="text-sm text-ink-600">by AskKin</p>
          </div>
        </div>
        <button type="button" className="rounded-xl p-2.5 text-ink-600 hover:bg-white" aria-label="Settings"><Settings className="size-6" /></button>
      </header>

      <main className="flex-1 space-y-4 px-5 pb-6">
        <Card className="bg-gradient-to-b from-white to-kin-teal-50">
          <p className="text-[22px] font-semibold leading-snug">Stuck on something?</p>
          <p className="mt-1 text-ink-600">I'll look at your screen here on this computer and show you what to click.</p>
          <Button className="mt-5 w-full min-h-16 text-xl" aria-describedby="help-note">
            <HandHeart aria-hidden className="size-7" /> Help me
          </Button>
          <p id="help-note" className="mt-3 text-center text-sm text-ink-600">Your screen never leaves this computer.</p>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Scam Shield</h2>
          <ul aria-live="polite" className="mt-1 divide-y divide-line">
            <StatusRow ok={true} label="Watching for scams" detail="On" />
            <StatusRow ok={deviceReady} label="Helper on this computer" detail={status ? (deviceReady ? 'Ready' : status.deviceAi) : 'Checking'} />
            <StatusRow ok={true} label={online ? 'Online' : 'Offline: Scam Shield still on'} detail={online ? undefined : 'OK'} />
            <StatusRow ok={false} label="Family" detail="Not connected yet" />
          </ul>
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><History aria-hidden className="size-5 text-ink-600" /> Recent</h2>
          <p className="mt-2 text-ink-600">Nothing yet. When something looks wrong, I'll tell you here, calmly.</p>
        </Card>
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-white/90 px-5 py-3 backdrop-blur">
        <Button variant="secondary" className="w-full"><Users aria-hidden className="size-5" /> Connect with family</Button>
      </footer>
    </div>
  );
}
