// Parent's list of requests sent to family, with live status ("Rohan replied").
import { useEffect, useState } from 'react';
import { ChevronRight, HandHeart, ShieldAlert } from 'lucide-react';
import { watchRequests, type FamilyRequest } from '@askkin/shared/family';
import { kin } from '../../lib/kin';
import type { FamilyLink } from '../../lib/family';
import { Card } from '../../ui/components';

export function FamilyInbox({ link, who, onOpen }: { link: FamilyLink; who: string; onOpen: (r: FamilyRequest) => void }) {
  const [reqs, setReqs] = useState<FamilyRequest[] | null>(null);
  useEffect(() => watchRequests(kin.db, link.fid, (r) => setReqs(r.filter((x) => x.createdBy === link.uid))), [link]);
  return (
    <Card>
      <h2 className="text-lg font-semibold">Messages with {who}</h2>
      {reqs === null ? <p className="mt-2 text-ink-600">Loading…</p> : reqs.length === 0 ? <p className="mt-2 text-ink-600">Nothing sent yet. When you press “Still stuck? Ask {who}”, it appears here.</p> : (
        <ul className="mt-2 divide-y divide-line">
          {reqs.slice(0, 8).map((r) => (
            <li key={r.id}>
              <button onClick={() => onOpen(r)} className="flex w-full items-center gap-3 py-3 text-left">
                {r.type === 'help' ? <HandHeart aria-hidden className="size-5 shrink-0 text-kin-teal-700" /> : <ShieldAlert aria-hidden className="size-5 shrink-0 text-danger-red-700" />}
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.question ?? r.redactedSummary}</span>
                  <span className={`text-sm ${r.status === 'answered' ? 'font-semibold text-kin-indigo-600' : 'text-ink-600'}`}>{r.status === 'answered' ? `${who} replied` : r.status === 'resolved' ? 'Resolved' : 'Waiting for reply'}</span></span>
                <ChevronRight aria-hidden className="size-5 text-ink-400" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
