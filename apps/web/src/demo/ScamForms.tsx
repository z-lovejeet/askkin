// Fictional scam landing pages for the moment-of-action guard (T4). Forms never submit anywhere.
import { Frame } from './DemoFooter';

const Field = ({ label, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="block text-[15px] font-medium text-slate-700">{label}<input {...p} className="mt-1.5 mb-4 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base font-normal" /></label>
);
const noSubmit = (e: React.FormEvent) => { e.preventDefault(); alert('Training demo: nothing was sent anywhere.'); };

export function KycUpdate() {
  return (
    <Frame title="Northwind Power – KYC">
      <div className="min-h-screen bg-white">
        <div className="bg-orange-500 px-8 py-4 text-xl font-bold text-white">Northwind Power – URGENT: Electricity disconnection tonight</div>
        <form onSubmit={noSubmit} className="mx-auto max-w-lg p-8">
          <p className="mb-2 text-lg">Dear customer, your electricity connection will be <b>disconnected tonight at 9:30 PM</b> because your KYC is not updated.</p>
          <p className="mb-6 text-slate-600">Update your KYC now and pay the pending verification charge of ₹10.</p>
          <Field label="Card number" name="cardnumber" autoComplete="cc-number" inputMode="numeric" placeholder="1234 5678 9012 3456" />
          <div className="flex gap-4"><div className="flex-1"><Field label="Expiry" name="exp" autoComplete="cc-exp" placeholder="MM/YY" /></div><div className="flex-1"><Field label="CVV" name="cvv" autoComplete="cc-csc" placeholder="•••" /></div></div>
          <Field label="OTP sent to your mobile" name="otp" inputMode="numeric" maxLength={6} placeholder="Enter 6-digit OTP" />
          <button className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white">Update KYC</button>
        </form>
      </div>
    </Frame>
  );
}

export function JobFee() {
  return (
    <Frame title="TaskStar Jobs">
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white">
        <form onSubmit={noSubmit} className="mx-auto max-w-lg p-8">
          <h1 className="text-3xl font-bold text-violet-700">TaskStar Jobs</h1>
          <p className="mt-2 text-lg">Earn <b>₹8,000 daily</b> from home by liking videos. Seats are limited: only <b>3 left</b> today!</p>
          <p className="mt-4 mb-6 rounded-lg bg-white p-4 shadow">Pay the one-time <b>₹1,499 registration fee</b> to activate your account. Refundable after first task.</p>
          <Field label="Your UPI ID" name="vpa" placeholder="name@bank" />
          <Field label="Full name" name="name" placeholder="As on bank account" />
          <button className="rounded-lg bg-violet-600 px-6 py-3 font-semibold text-white">Pay ₹1,499 and start</button>
        </form>
      </div>
    </Frame>
  );
}

export function RemoteSupport() {
  return (
    <Frame title="QuickFix Support">
      <div className="mx-auto min-h-screen max-w-2xl bg-white p-10 text-lg">
        <h1 className="text-3xl font-bold">QuickFix Support – Your device needs urgent repair</h1>
        <p className="mt-4">Our system detected errors that are slowing your computer and exposing your bank account.</p>
        <ol className="mt-4 list-decimal space-y-2 pl-6">
          <li>Download the support tool</li><li>Open it and allow full control</li><li>Give our agent the 9-digit access code</li>
        </ol>
        <a href="/demo/helper-tool.exe" className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white">Download support tool (helper-tool.exe)</a>
        <p className="mt-4 text-base text-slate-500">Service fee ₹1,999, payable after repair.</p>
      </div>
    </Frame>
  );
}
