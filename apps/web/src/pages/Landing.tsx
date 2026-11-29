import { ArrowDown, Check, Cloud, HandHeart, Laptop, MessageCircleWarning, MousePointerClick, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import { Layout } from './Layout';

function DeviceBadge() {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-kin-teal-700 px-3 py-1 text-[13px] font-semibold text-white"><ShieldCheck aria-hidden className="size-3.5" /> On this device</span>;
}
function CloudBadge() {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-kin-indigo-600 px-3 py-1 text-[13px] font-semibold text-white"><Cloud aria-hidden className="size-3.5" /> Cloud · redacted</span>;
}

/** The hero: the real product moment, built in CSS. A fake scam page, dimmed, with the Pause card on top. */
function PauseMoment() {
  return (
    <div className="relative mx-auto w-full max-w-[520px]" aria-label="Example: Kin Guard pauses a scam page">
      {/* the scam page underneath (fictional brand) */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-float" aria-hidden>
        <div className="flex items-center gap-2 border-b border-line bg-slate-100 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-slate-300" /><span className="size-2.5 rounded-full bg-slate-300" /><span className="size-2.5 rounded-full bg-slate-300" />
          <span className="ml-3 truncate rounded-md bg-white px-3 py-1 text-xs text-ink-600">northwind-power-kyc-update.co/verify</span>
        </div>
        <div className="min-h-[600px] sm:min-h-[470px] space-y-3 p-6 blur-[1.5px]">
          <div className="rounded-md bg-orange-500 px-3 py-2 text-sm font-bold text-white">Electricity disconnection tonight at 9:30 PM</div>
          <div className="h-3 w-4/5 rounded bg-slate-200" /><div className="h-3 w-3/5 rounded bg-slate-200" />
          <div className="h-10 rounded-md border border-slate-300" /><div className="flex gap-3"><div className="h-10 flex-1 rounded-md border border-slate-300" /><div className="h-10 flex-1 rounded-md border border-slate-300" /></div>
          <div className="h-10 rounded-md border border-slate-300" /><div className="h-10 w-32 rounded-md bg-orange-500" /><div className="h-3 w-2/3 rounded bg-slate-200" /><div className="h-3 w-1/2 rounded bg-slate-200" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-ink-900/45" />
      </div>
      {/* the Pause card */}
      <div className="absolute inset-x-6 top-16 overflow-hidden rounded-2xl bg-white shadow-float sm:inset-x-8" role="img" aria-label="Pause card: This could be a scam. This page wants your card details. You arrived here from a message.">
        <div className="h-1.5 bg-danger-red-700" />
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-bold leading-tight sm:text-2xl">Pause. This could be a scam.</p>
              <p className="mt-1.5 text-[15px] text-ink-600">This page wants your card details. You arrived here from a message.</p>
            </div>
            <svg viewBox="0 0 40 40" className="size-11 shrink-0 -rotate-90" aria-hidden>
              <circle cx="20" cy="20" r="18" fill="none" stroke="#FDE2E2" strokeWidth="4" />
              <circle cx="20" cy="20" r="18" fill="none" stroke="#B91C1C" strokeWidth="4" strokeLinecap="round" strokeDasharray="113" className="countdown-ring" />
            </svg>
          </div>
          <ul className="mt-4 space-y-2 text-[15px]">
            {['Is someone on the phone telling you to do this?', 'Were you told it is urgent or secret?', 'Did a message ask you to pay or share a code?'].map((q) => (
              <li key={q} className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2"><span className="size-4 shrink-0 rounded border-2 border-ink-400" />{q}</li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <span className="flex h-11 items-center justify-center rounded-xl bg-kin-teal-700 text-[15px] font-semibold text-white">Call Rohan</span>
            <span className="flex h-11 items-center justify-center rounded-xl bg-ink-900 text-[15px] font-semibold text-white">Leave this page</span>
          </div>
          <div className="mt-3 flex items-center justify-between"><DeviceBadge /><span className="text-xs text-ink-400">Works offline</span></div>
        </div>
      </div>
    </div>
  );
}

const moments = [
  {
    icon: ShieldAlert, title: 'A full-screen "virus" alert', scam: 'SecureSoft Defender: your computer is infected. Call 1-800-… now. Do not close this window.',
    response: 'Spotted on the device in seconds, even offline. She gets one clear instruction: close the tab, you did nothing wrong.',
  },
  {
    icon: MessageCircleWarning, title: 'A message that wants a payment', scam: 'Your electricity will be cut tonight. Update KYC here: northwind-power-kyc…',
    response: 'The message gets a gentle warning badge. If she opens the link and reaches a card or OTP box, the Pause card appears first.',
  },
  {
    icon: MousePointerClick, title: 'Stuck on an ordinary screen', scam: 'Where do I tap to send the photos from Sunday?',
    response: 'One click on Help me. The screen is read on her laptop and arrows point at what to click, in her language.',
  },
];

const stats = [
  { value: '324%', label: 'more likely for adults over 60 to lose money to a tech-support scam than younger adults.', src: 'FTC report, 2025', href: 'https://ppc.land/older-americans-lost-3-billion-to-fraud-in-2025-ftc-tells-congress/' },
  { value: '$2.1B', label: 'lost to tech and customer-support scams in the US in 2025.', src: 'FBI IC3, via AARP', href: 'https://www.aarp.org/money/scams-fraud/fbi-ftc-report-2025-losses.html' },
  { value: '₹19,813 cr', label: 'lost to cyber fraud in India in 2025, across 21.7 lakh complaints.', src: 'I4C', href: 'https://www.lokmattimes.com/technology/indians-lose-over-rs-52976-crore-to-cyber-frauds-over-six-years-report-1/amp' },
];

export function Landing() {
  return (
    <Layout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-white">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[640px] rounded-full bg-kin-teal-50" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-kin-teal-100 bg-kin-teal-50 px-3 py-1 text-sm font-medium text-kin-teal-900">
              <HandHeart aria-hidden className="size-4" /> For everyone who is their family's IT department
            </p>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.05] sm:text-6xl">Help your parents with any screen. Stop scams before they pay.</h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-ink-600">
              AskKin explains what's on their screen and pauses them at the exact moment a scam asks for an OTP, a card or a "support app". Their screen never leaves their laptop.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#install" className="inline-flex h-13 items-center gap-2 rounded-2xl bg-kin-teal-700 px-6 text-[17px] font-semibold text-white shadow-lift hover:bg-kin-teal-900"><Laptop aria-hidden className="size-5" /> Set up Mum's laptop</a>
              <a href="/family/" className="inline-flex h-13 items-center gap-2 rounded-2xl border border-line bg-white px-6 text-[17px] font-semibold hover:border-kin-teal-700"><Smartphone aria-hidden className="size-5" /> Open Kin Family</a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-[15px] text-ink-600"><Check aria-hidden className="size-4 text-safe-green-700" /> No screen sharing. No remote control. Works offline.</p>
          </div>
          <PauseMoment />
        </div>
      </section>

      {/* The hybrid promise, made visible */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Read on her laptop. Only a redacted summary ever leaves.</h2>
        <p className="mt-4 max-w-2xl text-lg text-ink-600">Gemini Nano runs inside Chrome, so private things stay private. The cloud only helps with what Nano can't do, and only after personal details are removed by code on the device.</p>
        <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-lift">
            <DeviceBadge />
            <p className="mt-4 text-sm font-medium text-ink-600">What Kin Guard reads on the laptop</p>
            <p className="mt-2 rounded-xl bg-mist p-4 font-medium leading-relaxed">
              Hi Asha, your OTP is 482913. Pay ₹1,499 at https://taskstar-jobs.win/pay?ref=asha or call +91 98765 43210.
            </p>
            <ul className="mt-4 space-y-1.5 text-[15px] text-ink-600">
              <li>Screenshot, messages and page text are read here</li><li>Scam checks and the Pause decision happen here</li><li>Nothing is stored on a server</li>
            </ul>
          </div>
          <div className="flex items-center justify-center text-ink-400" aria-hidden><ArrowDown className="size-7 lg:-rotate-90" /></div>
          <div className="rounded-3xl border border-line bg-white p-6 shadow-lift">
            <CloudBadge />
            <p className="mt-4 text-sm font-medium text-ink-600">The only thing sent, and you can see it</p>
            <p className="mt-2 rounded-xl bg-kin-indigo-50 p-4 font-medium leading-relaxed">
              Hi Asha, your <Ph>OTP</Ph>. Pay <Ph>AMOUNT</Ph> at <Ph>LINK:taskstar-jobs.win</Ph> or call <Ph>PHONE</Ph>.
            </p>
            <ul className="mt-4 space-y-1.5 text-[15px] text-ink-600">
              <li>Never the screenshot, never the chat</li><li>A guard re-checks every request and blocks leaks</li><li>Tap the badge on any answer to see the exact payload</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Three moments */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Built for the moments that actually happen</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {moments.map(({ icon: Icon, title, scam, response }) => (
              <article key={title} className="flex flex-col rounded-3xl bg-mist p-6">
                <Icon aria-hidden className="size-7 text-kin-teal-700" />
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-3 rounded-xl border border-line bg-white p-3 text-[15px] italic text-ink-600">“{scam}”</p>
                <p className="mt-4 text-[15px] leading-relaxed">{response}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="bg-kin-teal-900 text-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Remote-access apps are how scammers get in. AskKin helps without ever seeing the screen.</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {stats.map((s) => (
              <figure key={s.value} className="border-t border-white/20 pt-5">
                <p className="text-5xl font-bold tracking-tight">{s.value}</p>
                <figcaption className="mt-3 text-[15px] leading-relaxed text-white/80">{s.label} <a className="underline decoration-white/40 underline-offset-2 hover:decoration-white" href={s.href} target="_blank" rel="noreferrer">{s.src}</a></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Install */}
      <section id="install" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">Set up in two minutes</h2>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-white p-7 shadow-lift">
            <p className="flex items-center gap-2 text-lg font-semibold"><Laptop aria-hidden className="size-5 text-kin-teal-700" /> On Mum's laptop: Kin Guard</p>
            <ol className="mt-5 space-y-4">
              {['Use desktop Chrome 139 or newer, with about 22 GB of free disk space for Chrome’s built-in AI.',
                'Download the extension from the project’s GitHub releases and unzip it.',
                'Open chrome://extensions, turn on Developer mode, choose Load unpacked and pick the folder.',
                'Click the Kin Guard icon. It walks her through language, a one-time download and pairing.'].map((t, i) => <Step key={t} n={i + 1} text={t} />)}
            </ol>
          </div>
          <div className="rounded-3xl border border-line bg-white p-7 shadow-lift">
            <p className="flex items-center gap-2 text-lg font-semibold"><Smartphone aria-hidden className="size-5 text-kin-teal-700" /> On your phone: Kin Family</p>
            <ol className="mt-5 space-y-4">
              {['Open askkin.web.app/family and sign in with Google.',
                'Scan the QR code on her laptop, or type the 6-digit code.',
                'Add it to your home screen. Help requests and scam alerts arrive in real time.'].map((t, i) => <Step key={t} n={i + 1} text={t} />)}
            </ol>
            <a href="/family/" className="mt-7 inline-flex h-12 items-center rounded-2xl bg-ink-900 px-5 font-semibold text-white hover:bg-kin-teal-900">Open Kin Family</a>
          </div>
        </div>
      </section>
    </Layout>
  );
}

function Ph({ children }: { children: string }) {
  return <span className="rounded-md bg-white px-1.5 py-0.5 text-[0.9em] font-semibold text-kin-indigo-600 ring-1 ring-kin-indigo-600/20">[{children}]</span>;
}
function Step({ n, text }: { n: number; text: string }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-kin-teal-50 text-sm font-bold text-kin-teal-700">{n}</span>
      <span className="pt-1 text-[16px] leading-relaxed text-ink-600">{text}</span>
    </li>
  );
}
