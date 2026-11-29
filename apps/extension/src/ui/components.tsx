// Kin Guard UI kit: elder-first (18 px base, ≥48 px targets, calm language, visible focus).
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Cloud, ShieldCheck } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-kin-teal-700 text-white hover:bg-kin-teal-900 shadow-lift',
  secondary: 'bg-white text-ink-900 border border-line hover:border-kin-teal-700',
  quiet: 'bg-transparent text-kin-teal-700 hover:bg-kin-teal-50',
  danger: 'bg-danger-red-700 text-white hover:bg-red-800',
};

export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button {...rest} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-white p-5 shadow-lift ${className}`}>{children}</section>;
}

/** Source badge shown on EVERY AI result (A9.5). Clicking opens "What was sent". */
export function SourceBadge({ source, onClick }: { source: 'on_device' | 'in_cloud' | 'rules'; onClick?: () => void }) {
  const map = {
    on_device: { cls: 'bg-kin-teal-700', icon: <ShieldCheck aria-hidden className="size-4" />, label: 'On this device' },
    in_cloud: { cls: 'bg-kin-indigo-600', icon: <Cloud aria-hidden className="size-4" />, label: 'Cloud · redacted' },
    rules: { cls: 'bg-ink-600', icon: <ShieldCheck aria-hidden className="size-4" />, label: 'Basic protection' },
  }[source];
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white ${map.cls}`} aria-label={`${map.label}. Show what was sent`}>
      {map.icon}{map.label}
    </button>
  );
}

export function StatusRow({ ok, label, detail }: { ok: boolean | null; label: string; detail?: string }) {
  const dot = ok === null ? 'bg-ink-400 animate-pulse' : ok ? 'bg-safe-green-700' : 'bg-caution-amber-700';
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${dot}`} />
      <span className="flex-1">{label}</span>
      {detail && <span className="text-sm text-ink-600">{detail}</span>}
    </li>
  );
}
