// Settings (SPEC B5.2 #9): language, trusted person's phone (Pause card "Call Rohan"), Scam Shield on/off,
// data controls. Everything here is stored locally in chrome.storage.
import { useEffect, useState } from 'react';
import { Phone, ShieldCheck, Trash2, Unlink } from 'lucide-react';
import { Button, Card } from '../ui/components';
import { clearHistory } from '../lib/history';
import { getFamilyLink, setFamilyLink } from '../lib/family';
import { LANGS, type Lang } from '../lib/settings';

export function Settings({ lang, onLang, onBack }: { lang: Lang; onLang: (l: Lang) => void; onBack: () => void }) {
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [shield, setShield] = useState(true);
  const [linked, setLinked] = useState(false); const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => { void (async () => {
    const s = await chrome.storage.local.get(['askkin.trustedName', 'askkin.trustedPhone', 'askkin.shield']);
    setName((s['askkin.trustedName'] as string) ?? ''); setPhone((s['askkin.trustedPhone'] as string) ?? ''); setShield(s['askkin.shield'] !== false);
    setLinked(Boolean(await getFamilyLink()));
  })(); }, []);
  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(null), 2500); };
  const saveTrusted = async (e: React.FormEvent) => {
    e.preventDefault();
    await chrome.storage.local.set({ 'askkin.trustedName': name.trim().slice(0, 30), 'askkin.trustedPhone': phone.replace(/[^\d+]/g, '').slice(0, 16) });
    flash('Saved. The Pause card will show “Call ' + (name.trim() || 'family') + '”.');
  };
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-xl font-semibold">Settings</h2>
        <label className="mt-4 block font-medium" htmlFor="set-lang">Language</label>
        <select id="set-lang" value={lang} onChange={(e) => onLang(e.target.value as Lang)} className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-3">
          {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{LANGS[l].label}</option>)}
        </select>
        <p className="mt-1.5 text-sm text-ink-600">English, Español, Deutsch, Français and 日本語 answers can be made on this computer. हिंदी answers come from the cloud, with personal details removed.</p>
      </Card>
      <Card>
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Phone aria-hidden className="size-5 text-kin-teal-700" /> Trusted person</h3>
        <p className="mt-1 text-ink-600">Shown as a big “Call” button on the Pause card.</p>
        <form onSubmit={saveTrusted} className="mt-3 space-y-3">
          <div><label htmlFor="tn" className="block font-medium">Name</label><input id="tn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Rohan" className="mt-1 min-h-12 w-full rounded-2xl border border-line px-4" /></div>
          <div><label htmlFor="tp" className="block font-medium">Phone number</label><input id="tp" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="+91 …" className="mt-1 min-h-12 w-full rounded-2xl border border-line px-4" /></div>
          <Button type="submit" variant="secondary" className="w-full">Save</Button>
        </form>
      </Card>
      <Card>
        <label className="flex items-center justify-between gap-4">
          <span><span className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck aria-hidden className="size-5 text-kin-teal-700" /> Scam Shield</span>
            <span className="text-ink-600">Watches pages and messages on this computer.</span></span>
          <input type="checkbox" role="switch" checked={shield} onChange={async (e) => { setShield(e.target.checked); await chrome.storage.local.set({ 'askkin.shield': e.target.checked }); flash(e.target.checked ? 'Scam Shield is on.' : 'Scam Shield is off for new pages.'); }} className="size-7 accent-[#0F766E]" />
        </label>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Your data</h3>
        <p className="mt-1 text-ink-600">Screenshots are never saved. History holds short, redacted notes on this computer only.</p>
        <div className="mt-3 grid gap-2">
          <Button variant="secondary" onClick={async () => { await clearHistory(); flash('All local history deleted.'); }}><Trash2 aria-hidden className="size-5" /> Delete all local history</Button>
          {linked && <Button variant="secondary" onClick={async () => { await setFamilyLink(null); setLinked(false); flash('Disconnected from family on this computer.'); }}><Unlink aria-hidden className="size-5" /> Disconnect family</Button>}
          <a href="https://askkin.web.app/privacy" target="_blank" rel="noreferrer" className="text-center text-kin-teal-700 underline">What runs where</a>
        </div>
      </Card>
      {saved && <p role="status" className="rounded-2xl bg-kin-teal-50 p-3 text-kin-teal-900">{saved}</p>}
      <Button variant="quiet" className="w-full" onClick={onBack}>Back to home</Button>
    </div>
  );
}
