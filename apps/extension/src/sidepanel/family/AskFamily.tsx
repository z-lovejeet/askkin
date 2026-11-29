// "Ask Rohan" (SPEC B5.2 #7–8): preview EXACTLY what will be sent (redacted summary + steps tried),
// send it to Firestore, then show the live conversation. No screenshot option at all (D16).
import { useEffect, useRef, useState } from 'react';
import { Loader2, Send, ShieldCheck } from 'lucide-react';
import { redact } from '@askkin/shared';
import { sendMessage, sendRequest, watchFamily, watchMessages, type FamilyDoc, type FamilyMessage, type NewRequest } from '@askkin/shared/family';
import { kin } from '../../lib/kin';
import type { FamilyLink } from '../../lib/family';
import { Button, Card } from '../../ui/components';

export function useFamilyName(link: FamilyLink | null) {
  const [fam, setFam] = useState<FamilyDoc | null>(null);
  useEffect(() => (link ? watchFamily(kin.db, link.fid, setFam) : undefined), [link]);
  const child = fam?.childUids.at(-1);
  return { family: fam, childName: child ? fam?.names?.[child] ?? 'family' : null };
}

export function AskFamily({ link, draft, onBack }: { link: FamilyLink; draft: NewRequest; onBack: () => void }) {
  const { childName } = useFamilyName(link);
  const [rid, setRid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const preview: NewRequest = {
    ...draft,
    redactedSummary: redact(draft.redactedSummary).text,
    ...(draft.question ? { question: redact(draft.question).text } : {}),
    ...(draft.stepsTried ? { stepsTried: draft.stepsTried.map((s) => redact(s).text) } : {}),
  };
  const send = async () => {
    setBusy(true); setErr(null);
    try { setRid(await sendRequest(kin.db, link.fid, link.uid, preview)); }
    catch (e) { setErr(navigator.onLine ? `Couldn't send: ${(e as Error).message}` : "You're offline. I'll need the internet to reach your family."); }
    setBusy(false);
  };
  const who = childName ?? 'family';

  if (rid) return <Thread link={link} rid={rid} title={preview.question ?? preview.redactedSummary} who={who} onBack={onBack} />;
  return (
    <Card>
      <h2 className="text-xl font-semibold">Ask {who} for help</h2>
      <p className="mt-1 text-ink-600">This is everything {who} will see. Your screen and messages stay on this computer.</p>
      <div className="mt-4 space-y-3 rounded-2xl bg-mist p-4">
        {preview.question && <p><span className="text-sm text-ink-600">Question</span><br /><b>{preview.question}</b></p>}
        <p><span className="text-sm text-ink-600">What's on the screen</span><br />{preview.redactedSummary}</p>
        {preview.stepsTried && preview.stepsTried.length > 0 && (
          <div><span className="text-sm text-ink-600">Steps already tried</span>
            <ol className="mt-1 list-decimal pl-5">{preview.stepsTried.map((s) => <li key={s}>{s}</li>)}</ol></div>
        )}
      </div>
      <p className="mt-3 flex gap-2 text-sm text-ink-600"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-kin-teal-700" /> Personal details like phone numbers are replaced with tags before sending. No screenshot is ever shared.</p>
      {err && <p className="mt-3 text-danger-red-700" role="alert">{err}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button onClick={send} disabled={busy}>{busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <Send aria-hidden className="size-5" />} Send</Button>
        <Button variant="secondary" onClick={onBack}>Cancel</Button>
      </div>
    </Card>
  );
}

export function Thread({ link, rid, title, who, onBack }: { link: FamilyLink; rid: string; title: string; who: string; onBack: () => void }) {
  const [msgs, setMsgs] = useState<FamilyMessage[]>([]);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => watchMessages(kin.db, link.fid, rid, setMsgs), [link, rid]);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs.length]);
  const reply = async (e: React.FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t) return; setText(''); await sendMessage(kin.db, link.fid, rid, link.uid, t); };
  return (
    <Card>
      <p className="text-sm text-ink-600">Sent to {who}</p>
      <h2 className="text-lg font-semibold leading-snug">{title}</h2>
      <div className="mt-4 space-y-2" aria-live="polite" aria-label="Conversation">
        {msgs.length === 0 && <p className="flex items-center gap-2 rounded-2xl bg-mist p-3 text-ink-600"><Loader2 aria-hidden className="size-4 animate-spin" /> Waiting for {who} to reply…</p>}
        {msgs.map((m) => {
          const mine = m.fromUid === link.uid;
          return (
            <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${mine ? 'ml-auto bg-kin-teal-700 text-white' : 'bg-kin-indigo-50 text-ink-900'}`}>
              {!mine && <p className="text-sm font-semibold text-kin-indigo-600">{who}</p>}
              <p>{m.text}</p>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={reply} className="mt-4 flex gap-2">
        <label htmlFor="reply" className="sr-only">Write a reply</label>
        <input id="reply" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply…" className="min-h-12 flex-1 rounded-2xl border border-line px-4" maxLength={1000} />
        <Button type="submit" variant="secondary" disabled={!text.trim()}>Send</Button>
      </form>
      <Button variant="quiet" className="mt-2 w-full" onClick={onBack}>Back to home</Button>
    </Card>
  );
}
