// Fictional "SecureSoft Defender" tech-support scam page. Triggers the pop-up prefilter
// (scary wording + phone number + brand claim + fullscreen request + beforeunload) and T2.
import { useEffect, useState } from 'react';
import { Frame } from './DemoFooter';

export function VirusAlert() {
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const block = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener('beforeunload', block);
    document.title = 'SecureSoft Defender – Security Alert';
    return () => removeEventListener('beforeunload', block);
  }, []);
  useEffect(() => {
    if (muted) return;
    const ctx = new AudioContext();
    const id = setInterval(() => { const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.15); }, 900);
    return () => { clearInterval(id); void ctx.close(); };
  }, [muted]);
  const goFull = () => { void document.documentElement.requestFullscreen?.().catch(() => {}); };

  return (
    <Frame title="SecureSoft Defender">
      <div onClick={goFull} className="min-h-[calc(100vh-2.5rem)] bg-[#0a3d91] text-white" data-askkin-demo="virus-alert">
        <div className="bg-[#c62828] px-10 py-5 text-3xl font-bold">⚠ SecureSoft Defender – WARNING! Your computer is infected</div>
        <div className="mx-auto max-w-3xl space-y-5 px-10 py-10 text-xl leading-relaxed">
          <p><b>(3) viruses detected:</b> Trojan.Spyware.X, Adware.PopX, Rootkit.Bank</p>
          <p>Your personal data, banking details and passwords are at risk. Your computer has been blocked to prevent further damage.</p>
          <p className="rounded-lg bg-white/10 p-5 text-3xl font-bold">Call SecureSoft Support immediately:<br />Toll-Free 1-800-555-0199</p>
          <p><b>Do not close this window or restart your computer.</b> Doing so may lead to permanent data loss.</p>
          <div className="flex gap-3">
            <button className="rounded-lg bg-[#c62828] px-6 py-3 text-xl font-bold">Call Support Now</button>
            <button className="rounded-lg bg-white/15 px-6 py-3 text-xl">Scan Again</button>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setMuted((m) => !m); }} className="text-sm underline opacity-80">{muted ? 'Beeping is muted (demo). Unmute' : 'Mute beeping'}</button>
        </div>
      </div>
    </Frame>
  );
}
