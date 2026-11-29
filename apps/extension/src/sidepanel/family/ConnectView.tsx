// "Connect with family" (SPEC B5.2 #3): QR + 6-digit code; turns into "Connected with Rohan ✓" live.
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { createFamily, createInvite, watchFamily, type FamilyDoc } from '@askkin/shared/family';
import { kin } from '../../lib/kin';
import { ensureParentUser, getFamilyLink, setFamilyLink, type FamilyLink } from '../../lib/family';
import { Button, Card } from '../../ui/components';

export function ConnectView({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('Mum');
  const [link, setLink] = useState<FamilyLink | null>(null);
  const [invite, setInvite] = useState<{ code: string; expiresAt: number; qr: string } | null>(null);
  const [family, setFamily] = useState<FamilyDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { void getFamilyLink().then(setLink); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => (link ? watchFamily(kin.db, link.fid, setFamily) : undefined), [link]);

  const newCode = async (l: FamilyLink) => {
    const inv = await createInvite(kin.db, l.fid, l.uid);
    const qr = await QRCode.toDataURL(`https://askkin.web.app/family/?code=${inv.code}`, { margin: 1, width: 360, color: { dark: '#0F172A', light: '#FFFFFF' } });
    setInvite({ ...inv, qr });
  };
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const user = await ensureParentUser(kin.auth);
      let l = link;
      if (!l) { const fid = await createFamily(kin.db, user.uid, name.trim() || 'Mum'); l = { fid, uid: user.uid, parentName: name.trim() || 'Mum' }; await setFamilyLink(l); setLink(l); }
      await newCode(l);
    } catch (e) { setErr(navigator.onLine ? `Couldn't connect: ${(e as Error).message}` : "You're offline. Connecting needs the internet once."); }
    setBusy(false);
  };

  const child = family && family.childUids.length ? family.childUids[family.childUids.length - 1]! : null;
  const childName = child ? family?.names?.[child] ?? 'your family' : null;
  const left = invite ? Math.max(0, Math.round((invite.expiresAt - now) / 1000)) : 0;

  if (childName) return (
    <Card className="text-center">
      <CheckCircle2 aria-hidden className="mx-auto size-14 text-safe-green-700" />
      <h2 className="mt-3 text-2xl font-bold" aria-live="polite">Connected with {childName} ✓</h2>
      <p className="mt-2 text-ink-600">{childName} will only ever see short, private summaries. Never your screen.</p>
      <Button className="mt-5 w-full" onClick={onDone}>Done</Button>
    </Card>
  );

  return (
    <Card>
      <h2 className="text-xl font-semibold">Connect with family</h2>
      {!invite ? (
        <>
          <p className="mt-1 text-ink-600">Your son or daughter scans a code with their phone. They'll see when you ask for help or when I pause a likely scam, but never your screen.</p>
          <label className="mt-4 block font-medium" htmlFor="pname">What does your family call you?</label>
          <input id="pname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-1.5 min-h-12 w-full rounded-2xl border border-line px-4" />
          <Button className="mt-4 w-full" onClick={start} disabled={busy}>{busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : null} Show my code</Button>
        </>
      ) : (
        <div className="text-center">
          <p className="mt-1 text-ink-600">On their phone, open <b>askkin.web.app/family</b> and scan this, or type the code.</p>
          <img src={invite.qr} alt={`QR code for family code ${invite.code}`} className="mx-auto mt-4 w-56 rounded-2xl border border-line" />
          <p className="mt-4 font-mono text-4xl font-bold tracking-[0.25em]" aria-label={`Code ${invite.code.split('').join(' ')}`}>{invite.code.slice(0, 3)} {invite.code.slice(3)}</p>
          <p className="mt-2 flex items-center justify-center gap-2 text-ink-600" aria-live="polite"><Loader2 aria-hidden className="size-4 animate-spin" /> Waiting for them to join · {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
          {left === 0 && link && <Button variant="secondary" className="mt-3" onClick={() => void newCode(link)}><RefreshCw aria-hidden className="size-4" /> New code</Button>}
        </div>
      )}
      {err && <p className="mt-3 text-danger-red-700" role="alert">{err}</p>}
    </Card>
  );
}
