// Report helper (SPEC B4 #13, T8): drafts a factual complaint for the right portal from REDACTED facts
// only (scenario, red flags, site name, date). The user copies it; nothing is filed automatically.
import { useState } from 'react';
import { Copy, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { redact, registrableDomain, runTask, T8_REPORT_DRAFT, type ReportDraft, type RunResult } from '@askkin/shared';
import { kin } from '../../lib/kin';
import { Button, Card, SourceBadge } from '../../ui/components';
import { WhatWasSent } from './HelpViews';

export function ReportHelper({ scenario, flags, pageUrl, defaultCountry = 'IN' }: { scenario: string; flags: string[]; pageUrl: string; defaultCountry?: 'IN' | 'US' | 'UK' }) {
  const [country, setCountry] = useState<'IN' | 'US' | 'UK'>(defaultCountry);
  const [res, setRes] = useState<RunResult<ReportDraft> | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sentOpen, setSentOpen] = useState(false);
  const portal = kin.rcValues().playbook.report_portals[country];
  let site = '';
  try { site = registrableDomain(new URL(pageUrl).hostname); } catch { /* no page */ }
  const write = async () => {
    setBusy(true); setErr(null);
    const facts = [
      `Scam type: ${scenario.replace(/_/g, ' ')}`,
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      site ? `Website shown: [LINK:${site}]` : 'Website: [unknown]',
      `What the page did: ${flags.map((f) => redact(f).text).join('; ')}`,
      'I did not pay or share any code (edit if this is not true).',
    ].join('\n');
    try { setRes(await runTask('report_draft', `${T8_REPORT_DRAFT(`${portal.name} (${portal.url})`)} Country: ${country}.\nFacts:\n${facts}`, { allow: [portal.url] })); }
    catch (e) { setErr(navigator.onLine ? `Couldn't write the draft (${(e as Error).message}).` : "You're offline. The report draft needs the internet."); }
    setBusy(false);
  };
  return (
    <Card>
      <h3 className="flex items-center gap-2 text-lg font-semibold"><FileText aria-hidden className="size-5 text-kin-teal-700" /> Report this scam</h3>
      <p className="mt-1 text-ink-600">Reporting helps stop it happening to others. I'll write a draft you can copy.</p>
      <label className="mt-3 block font-medium" htmlFor="country">Where do you live?</label>
      <select id="country" value={country} onChange={(e) => { setCountry(e.target.value as 'IN' | 'US' | 'UK'); setRes(null); }} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-white px-3">
        <option value="IN">India</option><option value="US">United States</option><option value="UK">United Kingdom</option>
      </select>
      {!res && <Button className="mt-3 w-full" variant="secondary" onClick={write} disabled={busy}>{busy && <Loader2 aria-hidden className="size-5 animate-spin" />} Write the report</Button>}
      {err && <p className="mt-3 text-danger-red-700" role="alert">{err}</p>}
      {res && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p><a href={res.data.portal_url.startsWith('http') ? res.data.portal_url : portal.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-kin-teal-700 underline">{res.data.portal_name || portal.name}<ExternalLink aria-hidden className="size-4" /></a>
            {(res.data.helpline || portal.helpline) && <span className="block text-ink-600">Helpline: <b>{res.data.helpline || portal.helpline}</b></span>}</p>
          <textarea readOnly value={res.data.body} rows={8} aria-label="Report draft" className="w-full rounded-2xl border border-line bg-mist p-3 text-[15px] leading-relaxed" />
          <Button variant="secondary" className="w-full" onClick={async () => { await navigator.clipboard.writeText(res.data.body); setCopied(true); }}><Copy aria-hidden className="size-5" /> {copied ? 'Copied' : 'Copy the draft'}</Button>
          {res.data.evidence_checklist.length > 0 && <div><p className="text-sm font-medium text-ink-600">Keep ready</p><ul className="mt-1 list-disc pl-5 text-[15px]">{res.data.evidence_checklist.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          <SourceBadge source={res.source} onClick={() => setSentOpen(true)} />
          <WhatWasSent open={sentOpen} onClose={() => setSentOpen(false)} source={res.source} sent={res.sent} />
        </div>
      )}
    </Card>
  );
}
