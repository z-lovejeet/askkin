// Phase 1 shell: proves the wiring (side panel ↔ background ↔ offscreen AI host, App Check, Remote Config).
// Phase 2 replaces the body with onboarding, Help me and results.
import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { sendToOffscreen, type OffscreenStatus } from '../lib/messages';

export function App() {
  const [status, setStatus] = useState<OffscreenStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await chrome.runtime.sendMessage({ type: 'ensure-offscreen' });
        setStatus(await sendToOffscreen<OffscreenStatus>({ target: 'offscreen', type: 'status' }));
      } catch (e) { setError(String((e as Error).message ?? e)); }
    })();
  }, []);

  return (
    <main className="p-5 space-y-4">
      <header className="flex items-center gap-3">
        <ShieldCheck aria-hidden className="size-8 text-kin-teal-700" />
        <h1 className="text-2xl font-semibold">Kin Guard</h1>
      </header>
      <p className="text-ink-600">Help with any screen, and protection from scams. Your screen never leaves this computer.</p>
      <section aria-live="polite" className="rounded-xl bg-white p-4 shadow-sm">
        {error && <p className="text-danger-red-700">Something went wrong: {error}</p>}
        {!status && !error && <p>Starting the helper…</p>}
        {status && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-base">
            <dt className="text-ink-600">Device AI</dt><dd data-testid="device-ai">{status.deviceAi}</dd>
            <dt className="text-ink-600">App Check</dt><dd data-testid="app-check">{status.appCheck}</dd>
            <dt className="text-ink-600">Pause at risk</dt><dd>{status.thresholds.pause}</dd>
            <dt className="text-ink-600">Cloud model</dt><dd>{status.cloudModel}</dd>
          </dl>
        )}
      </section>
    </main>
  );
}
