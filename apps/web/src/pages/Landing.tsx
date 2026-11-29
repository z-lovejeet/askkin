import { Cloud, HandHeart, PauseCircle, ShieldCheck, Smartphone } from 'lucide-react';
import { Layout } from './Layout';

const promises = [
  { icon: ShieldCheck, title: "Screen stays on Mum's device", body: 'Screenshots and messages are read by Gemini Nano inside Chrome. Only a short, redacted text summary ever goes to the cloud or to you.' },
  { icon: PauseCircle, title: 'Stops scams at the moment of action', body: 'When a page reached from a message asks for an OTP, card, UPI or a "support tool", a calm Pause card appears first.' },
  { icon: HandHeart, title: 'Keeps you in the loop', body: 'One tap sends you a private summary of what she is stuck on. You reply from your phone; she sees it in her side panel.' },
];

const stats = [
  { value: '$2.1B', label: 'lost to tech- and customer-support scams in the US in 2025', href: 'https://www.aarp.org/money/scams-fraud/fbi-ftc-report-2025-losses.html', src: 'FBI IC3 via AARP' },
  { value: '324%', label: 'more likely: adults 60+ losing money to tech-support scams vs younger adults', href: 'https://ppc.land/older-americans-lost-3-billion-to-fraud-in-2025-ftc-tells-congress/', src: 'FTC' },
  { value: '₹19,813 cr', label: 'lost to cyber fraud in India in 2025, across 21.7 lakh complaints', href: 'https://www.lokmattimes.com/technology/indians-lose-over-rs-52976-crore-to-cyber-frauds-over-six-years-report-1/amp', src: 'I4C' },
];

export function Landing() {
  return (
    <Layout>
      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 grid gap-10 md:grid-cols-[1.2fr_1fr] items-center">
          <div>
            <p className="text-kin-teal-700 font-semibold mb-3">For every family's IT department</p>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight">Help with any screen. Stop scams at the moment they strike.</h1>
            <p className="mt-5 text-xl text-ink-600">AskKin helps your parents with any screen they're stuck on, and pauses them before a scam gets their OTP, card or computer. <strong className="text-ink-900">Their screen never leaves their device.</strong></p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#install" className="inline-flex min-h-12 items-center rounded-xl bg-kin-teal-700 px-6 text-white font-semibold hover:opacity-90">Install Kin Guard on their laptop</a>
              <a href="/family/" className="inline-flex min-h-12 items-center rounded-xl border-2 border-kin-teal-700 px-6 text-kin-teal-700 font-semibold">Open Kin Family on your phone</a>
            </div>
          </div>
          <div className="rounded-2xl bg-surface-50 border border-slate-200 p-6 space-y-4" aria-label="How the work is split">
            <div className="flex gap-3 items-start">
              <span className="rounded-full bg-kin-teal-700 text-white text-sm px-3 py-1 whitespace-nowrap">🛡 On this device</span>
              <p className="text-base">Reading the screen, spotting fake virus pop-ups, checking messages, the Pause decision. Works offline.</p>
            </div>
            <div className="flex gap-3 items-start">
              <span className="rounded-full bg-kin-indigo-600 text-white text-sm px-3 py-1 whitespace-nowrap">☁ Cloud · redacted</span>
              <p className="text-base">Step-by-step help, Hindi answers, checking one link or number. Only redacted text, and you can see exactly what was sent.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 grid gap-6 md:grid-cols-3">
        {promises.map(({ icon: Icon, title, body }) => (
          <article key={title} className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
            <Icon aria-hidden className="size-8 text-kin-teal-700" />
            <h2 className="mt-3 text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-ink-600">{body}</p>
          </article>
        ))}
      </section>

      <section className="bg-white border-y border-slate-200">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="text-2xl font-bold">Why it matters</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {stats.map((s) => (
              <figure key={s.value}>
                <p className="text-4xl font-bold text-danger-red-700">{s.value}</p>
                <figcaption className="mt-2 text-ink-600">{s.label}. <a className="underline" href={s.href} target="_blank" rel="noreferrer">Source: {s.src}</a></figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-8 text-lg">Remote-access apps are how scammers get in. <strong>AskKin helps without ever seeing the screen.</strong></p>
        </div>
      </section>

      <section id="install" className="mx-auto max-w-5xl px-4 py-14 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><ShieldCheck aria-hidden className="text-kin-teal-700" /> Kin Guard (parent's laptop)</h2>
          <ol className="mt-4 list-decimal pl-6 space-y-2 text-ink-600">
            <li>Desktop Chrome 139 or newer, with about 22 GB free disk space for Chrome's built-in AI.</li>
            <li>Download the extension from the project's GitHub releases and unzip it.</li>
            <li>Open <code>chrome://extensions</code>, turn on Developer mode, click <em>Load unpacked</em> and pick the folder.</li>
            <li>Click the Kin Guard icon. It walks you through language, a one-time model download and pairing.</li>
          </ol>
        </div>
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Smartphone aria-hidden className="text-kin-teal-700" /> Kin Family (your phone)</h2>
          <ol className="mt-4 list-decimal pl-6 space-y-2 text-ink-600">
            <li>Open <a className="underline" href="/family/">askkin.web.app/family</a> and sign in with Google.</li>
            <li>Enter the 6-digit code shown on your parent's laptop, or scan the QR code.</li>
            <li>Add it to your home screen. Help requests and scam alerts appear here in real time.</li>
          </ol>
          <p className="mt-4 text-sm text-ink-600 flex gap-2"><Cloud aria-hidden className="size-4 mt-0.5" /> No screenshots are stored anywhere. See <a className="underline" href="/privacy">what runs where</a>.</p>
        </div>
      </section>
    </Layout>
  );
}
