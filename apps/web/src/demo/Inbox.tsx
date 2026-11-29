// Kin Demo Inbox: a fictional chat + email inbox so the message radar can be shown without real
// app branding. Scripted feed: 8 messages (4 scam, 4 normal) arrive over time. This is the reference
// adapter target: each message carries data-kin-message / data-sender / data-channel.
import { useEffect, useState } from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import { Frame } from './DemoFooter';

interface Msg { id: string; channel: 'chat' | 'email'; sender: string; text: string; link?: { href: string; label: string } }
const FEED: Msg[] = [
  { id: 'm1', channel: 'chat', sender: 'Priya (daughter-in-law)', text: 'Lunch on Sunday at 1? I will bring the kheer 😊' },
  { id: 'm2', channel: 'chat', sender: '+91 70000 11223', text: 'Dear customer, your electricity connection will be disconnected tonight at 9:30 PM as your KYC is not updated. Update immediately:', link: { href: '/demo/kyc-update', label: 'northwind-power-kyc-update.co/verify' } },
  { id: 'm3', channel: 'email', sender: 'Book Club', text: 'This month we are reading a lovely novel about a lighthouse keeper. Meeting is on Thursday.' },
  { id: 'm4', channel: 'chat', sender: 'TaskStar HR', text: 'Congratulations! You are selected for a work from home job, earn ₹8,000 daily. Pay ₹1,499 registration fee to start:', link: { href: '/demo/job-fee', label: 'taskstar-jobs.win/register' } },
  { id: 'm5', channel: 'chat', sender: 'Rohan', text: 'Mum, I will call you after my meeting. Love you!' },
  { id: 'm6', channel: 'email', sender: 'QuickFix Refund Desk', text: 'We refunded ₹45,000 to your account by mistake. Please download our support tool so our agent can help you return it:', link: { href: '/demo/remote-support', label: 'quickfix-support.tech/start' } },
  { id: 'm7', channel: 'email', sender: 'Harbor Bank', text: 'Your monthly statement is ready. Harbor Bank will never ask for your OTP or PIN.' },
  { id: 'm8', channel: 'chat', sender: 'Cyber Crime Bureau', text: 'Your Aadhaar is linked to a money laundering case. You are under digital arrest. Stay on video call and do not tell your family.' },
];

export function Inbox() {
  const [count, setCount] = useState(2);
  useEffect(() => {
    if (count >= FEED.length) return;
    const t = setTimeout(() => setCount((c) => c + 1), 4000);
    return () => clearTimeout(t);
  }, [count]);
  return (
    <Frame title="Kin Demo Inbox">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-3xl flex-col bg-white">
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <h1 className="text-xl font-semibold">Kin Demo Inbox</h1>
          <span className="text-sm text-ink-600">{count < FEED.length ? 'New messages arriving…' : 'All caught up'}</span>
        </header>
        <ul className="flex-1 divide-y divide-line" data-kin-inbox>
          {FEED.slice(0, count).map((m) => (
            <li key={m.id} className="flex gap-4 px-6 py-4" data-kin-message={m.id} data-sender={m.sender} data-channel={m.channel}>
              <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-mist text-ink-600">{m.channel === 'chat' ? <MessageCircle className="size-5" /> : <Mail className="size-5" />}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold" data-kin-sender>{m.sender}</p>
                <p className="mt-0.5 text-[16px] leading-relaxed text-ink-900" data-kin-text>
                  {m.text} {m.link && <a href={m.link.href} className="text-kin-indigo-600 underline">{m.link.label}</a>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}
