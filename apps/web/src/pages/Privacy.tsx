import { TASKS, type TaskSpec } from '@askkin/shared';
import { Layout } from './Layout';

const modeLabel: Record<string, string> = {
  only_on_device: 'On this device only', prefer_on_device: 'On device, cloud if needed', prefer_in_cloud: 'Cloud, device if offline', only_in_cloud: 'Cloud only',
};
const leavesLabel: Record<string, string> = {
  never: 'Nothing', redacted_text: 'Redacted text only', single_entity: 'Just the link / number you chose to check', redacted_if_cloud: 'Redacted text, only for languages Nano lacks (e.g. Hindi)',
};

export function Privacy() {
  const tasks = Object.values(TASKS) as TaskSpec[];
  return (
    <Layout>
      <article className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-3xl font-bold">What runs where</h1>
        <p className="mt-3 text-lg text-ink-600 max-w-3xl">AskKin's promise: your parent's screen and messages are read on their own computer. Only a short, redacted text summary ever goes to the cloud or to family. This table is generated from the same routing table the code runs (<code>packages/shared/src/ai/tasks.ts</code>).</p>
        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-base">
            <caption className="sr-only">AI tasks and where they run</caption>
            <thead className="bg-surface-50"><tr><th className="p-3">Task</th><th className="p-3">Where</th><th className="p-3">What leaves the device</th><th className="p-3">Why</th></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} className="border-t border-slate-200 align-top">
                  <td className="p-3 font-medium whitespace-nowrap">{t.code} · {t.id}</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-sm text-white ${t.mode === 'only_on_device' ? 'bg-kin-teal-700' : 'bg-kin-indigo-600'}`}>{modeLabel[t.mode]}</span></td>
                  <td className="p-3">{leavesLabel[t.leaves]}</td>
                  <td className="p-3 text-ink-600">{t.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2 className="mt-10 text-2xl font-semibold">Before anything leaves the device</h2>
        <ul className="mt-3 list-disc pl-6 space-y-2 text-ink-600 max-w-3xl">
          <li>Emails, phone numbers, card numbers (Luhn-checked), Aadhaar, PAN, UPI IDs, bank accounts, IFSC, OTPs, amounts and addresses are replaced by placeholders such as <code>[PHONE]</code>. Links keep only the site name, e.g. <code>[LINK:example.com]</code>.</li>
          <li>A guard re-checks the exact outgoing payload and blocks the request if anything personal is left.</li>
          <li>Every AI answer shows a badge, <em>On this device</em> or <em>Cloud · redacted</em>. Tapping it shows exactly what was sent.</li>
          <li>Screenshots live only in memory and are never stored or uploaded. Family requests in Firestore hold redacted text only, enforced by security rules.</li>
          <li>On-device AI calls leave no server logs at all.</li>
        </ul>
      </article>
    </Layout>
  );
}
