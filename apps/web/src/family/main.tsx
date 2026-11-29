// Kin Family PWA entry. Phase 4 adds Google sign-in, pairing, inbox, alerts and replies.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';

function FamilyShell() {
  return (
    <main className="mx-auto max-w-md p-6 space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2"><img src="/icons/icon48.png" alt="" className="size-8 rounded-lg" /> Kin Family</h1>
      <p className="text-ink-600">See when your parent needs help or paused on a likely scam, and reply. You only ever see a short, private summary, never their screen.</p>
      <p className="rounded-xl bg-white border border-slate-200 p-4">Sign-in and pairing are coming in the next build.</p>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><FamilyShell /></StrictMode>);
