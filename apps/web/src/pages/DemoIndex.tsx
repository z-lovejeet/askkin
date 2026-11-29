import { Layout } from './Layout';

const demos = [
  ['virus-alert', 'SecureSoft Defender: fake virus alert', 'Pop-up guard (T2) and the Pause card'],
  ['inbox', 'Kin Demo Inbox: scripted chats and emails', 'Message radar (T3)'],
  ['kyc-update', 'Northwind Power: electricity KYC page', 'Moment-of-action guard (T4)'],
  ['job-fee', 'TaskStar Jobs: registration fee via UPI', 'Moment-of-action guard (T4)'],
  ['remote-support', 'QuickFix Support: "download support tool"', 'Remote-access download guard'],
  ['help/chatapp', 'ChatApp: attachment menu', 'Help me (T1 + T5 + arrows)'],
  ['help/printer', 'Printer offline dialog', 'Help me: error screen'],
  ['help/email', 'Mail: attach a file', 'Help me: how-to screen'],
] as const;

export function DemoIndex() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-3xl font-bold">Training demo pages</h1>
        <p className="mt-3 text-ink-600">Fictional brands for showing Kin Guard safely. Forms never submit anywhere and nothing is collected.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {demos.map(([slug, title, what]) => (
            <li key={slug} className="rounded-xl bg-white border border-slate-200 p-5">
              <a className="text-lg font-semibold underline" href={`/demo/${slug}`}>{title}</a>
              <p className="text-ink-600 mt-1">{what}</p>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  );
}
