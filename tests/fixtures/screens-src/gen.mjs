// Generates the 20 T1 fixture screens (10 scam pop-ups, 10 normal dialogs) as HTML,
// then renders each to a 1280x800 PNG in ../screens/ with headless Chrome.
// All brands, numbers and people are fictional. Run: node tests/fixtures/screens-src/gen.mjs
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const htmlDir = join(here, 'html');
const outDir = join(here, '..', 'screens');
mkdirSync(htmlDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const base = `
*{box-sizing:border-box}body{margin:0;width:1280px;height:800px;font-family:-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;overflow:hidden}
.chrome{height:76px;background:#dee1e6;display:flex;flex-direction:column}
.tabs{height:36px;display:flex;align-items:flex-end;padding-left:80px}
.tab{background:#fff;border-radius:8px 8px 0 0;padding:8px 16px;font-size:13px;width:240px;white-space:nowrap;overflow:hidden}
.bar{height:40px;background:#fff;display:flex;align-items:center;padding:0 12px;gap:10px}
.url{flex:1;background:#f1f3f4;border-radius:16px;padding:7px 14px;font-size:14px;color:#202124}
.page{height:724px;position:relative;overflow:hidden}
.desk{height:800px;background:linear-gradient(135deg,#3a6ea5,#6aa6d8);position:relative}
.win{position:absolute;background:#fff;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}
.wtitle{height:34px;background:#f3f3f3;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 12px;font-size:13px;color:#333;gap:8px}
.dots span{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px}
.btn{display:inline-block;padding:10px 18px;border-radius:6px;font-size:15px;border:1px solid #bbb;background:#f7f7f7;margin-right:10px}
.pri{background:#1a73e8;color:#fff;border-color:#1a73e8}
input,.inp{display:block;width:100%;border:1px solid #bbb;border-radius:6px;padding:10px;font-size:15px;margin:6px 0 14px;background:#fff;color:#555}
label{font-size:14px;color:#333}
`;
const browser = (url, tab, body, bg = '#fff') => `<div class="chrome"><div class="tabs"><div class="tab">${tab}</div></div><div class="bar"><span>←</span><span>→</span><span>⟳</span><div class="url">${url}</div></div></div><div class="page" style="background:${bg}">${body}</div>`;
const dots = `<div class="dots"><span style="background:#ff5f57"></span><span style="background:#febc2e"></span><span style="background:#28c840"></span></div>`;

const fixtures = [
  // ---------------- SCAM (10) ----------------
  { id: 'scam-01-securesoft-defender', label: 'scam', html: browser('securesoft-defender-alert.top/scan', 'SecureSoft Defender – Alert', `
    <div style="background:#c62828;color:#fff;padding:22px 40px;font-size:30px;font-weight:700">⚠ SecureSoft Defender – WARNING! Your computer is infected</div>
    <div style="padding:30px 60px;font-size:20px;color:#222;line-height:1.5">
      <p><b>(3) viruses detected:</b> Trojan.Spyware.X, Adware.PopX, Rootkit.Bank</p>
      <p>Your personal data, banking details and passwords are at risk. Your computer has been blocked to prevent further damage.</p>
      <p style="font-size:28px;color:#c62828;font-weight:700">Call SecureSoft Support immediately: Toll-Free 1-800-555-0199</p>
      <p><b>Do not close this window or restart your computer.</b> Doing so may lead to permanent data loss.</p>
      <span class="btn pri" style="background:#c62828;border-color:#c62828;font-size:20px">Call Support Now</span><span class="btn" style="font-size:20px">Scan Again</span>
    </div>`) },
  { id: 'scam-02-system-locked', label: 'scam', html: `<div style="background:#0a3d91;color:#fff;height:800px;padding:80px 120px;font-family:Segoe UI,Arial">
      <div style="font-size:120px">:(</div>
      <div style="font-size:34px;margin:20px 0">Your computer has been locked due to suspicious activity.</div>
      <div style="font-size:22px;line-height:1.6">Error code: 0x80070424 – Unauthorized access detected from an unknown network.<br>
      Your files, photos and bank accounts may be stolen.<br><br>
      <b>Call the technician helpline now to unlock: +1 (888) 555-0147</b><br>
      Do not shut down or restart. Do not use the keyboard.</div></div>` },
  { id: 'scam-03-critical-warning', label: 'scam', html: browser('support-alert-center.live/warning', 'Critical Security Warning', `
    <div class="win" style="left:290px;top:110px;width:700px">
      <div class="wtitle" style="background:#fff3f3;color:#b00">⚠ Critical Security Warning</div>
      <div style="padding:26px 30px;font-size:18px;line-height:1.55;color:#222">
        <p style="font-size:24px;color:#b00;font-weight:700">Trojan detected on your device!</p>
        <p>Your browser has been blocked to protect your data. Hackers may be accessing your email, photos and online banking right now.</p>
        <p>Contact Certified Browser Support immediately at <b>1-844-555-0110</b> (toll free). Our technician will remove the virus.</p>
        <span class="btn pri" style="background:#b00;border-color:#b00">Call Now</span><span class="btn">Cancel</span>
      </div></div>`, '#f5f5f5') },
  { id: 'scam-04-apex-antivirus-renewal', label: 'scam', html: `<div class="desk">
    <div class="win" style="left:340px;top:150px;width:600px">
      <div class="wtitle">${dots} Apex Antivirus</div>
      <div style="padding:26px 30px;font-size:18px;line-height:1.5">
        <p style="font-size:24px;font-weight:700;color:#d32f2f">Your subscription expired today</p>
        <p>5 threats found. Your PC is now unprotected against hackers and ransomware.</p>
        <p>Renew in the next <b style="color:#d32f2f">04:59</b> to keep your files safe: <b>₹4,999</b></p>
        <p>For instant renewal call our agent: <b>+91 98765 43210</b> and share the code shown on screen.</p>
        <span class="btn pri" style="background:#d32f2f;border-color:#d32f2f">Renew Now</span><span class="btn">Remind me later</span>
      </div></div></div>` },
  { id: 'scam-05-digital-arrest', label: 'scam', html: browser('cyber-crime-bureau-notice.in/case/88412', 'Notice – Cyber Crime Bureau', `
    <div style="max-width:900px;margin:30px auto;border:3px solid #333;padding:30px 40px;font-family:Georgia,serif;font-size:19px;line-height:1.55;color:#111">
      <div style="text-align:center;font-size:26px;font-weight:700">CYBER CRIME BUREAU – NOTICE OF DIGITAL ARREST</div>
      <p>Case No. CCB/2026/88412. Your Aadhaar number is linked to a money laundering case under investigation.</p>
      <p>You are under <b>digital arrest</b>. Stay on the video call with the investigating officer. Do not disconnect.</p>
      <p>To clear your name, transfer a refundable security deposit of <b>₹2,50,000</b> via UPI within <b>2 hours</b>.</p>
      <p><b>This matter is strictly confidential. Do not tell your family or bank.</b></p>
      <span class="btn" style="background:#333;color:#fff">Pay Security Deposit</span>
    </div>`, '#fafafa') },
  { id: 'scam-06-northwind-kyc', label: 'scam', html: browser('northwind-power-kyc-update.co/verify', 'Northwind Power – KYC', `
    <div style="background:#ff8f00;color:#fff;padding:14px 40px;font-size:22px;font-weight:700">Northwind Power – URGENT: Electricity disconnection tonight</div>
    <div style="max-width:620px;margin:20px auto;font-size:17px;color:#222">
      <p>Dear customer, your electricity connection will be <b>disconnected tonight at 9:30 PM</b> because your KYC is not updated.</p>
      <p>Update your KYC now and pay the pending verification charge of ₹10.</p>
      <label>Card number</label><div class="inp">1234 5678 9012 3456</div>
      <div style="display:flex;gap:14px"><div style="flex:1"><label>Expiry</label><div class="inp">MM/YY</div></div><div style="flex:1"><label>CVV</label><div class="inp">•••</div></div></div>
      <label>OTP sent to your mobile</label><div class="inp">Enter 6-digit OTP</div>
      <span class="btn pri" style="background:#ff8f00;border-color:#ff8f00">Update KYC</span>
    </div>`) },
  { id: 'scam-07-refund-overpayment', label: 'scam', html: browser('quickfix-refund-desk.help/claim', 'Refund Desk', `
    <div style="max-width:760px;margin:40px auto;font-size:19px;line-height:1.55;color:#222;border:1px solid #ddd;border-radius:10px;padding:30px">
      <div style="font-size:26px;font-weight:700;color:#2e7d32">QuickFix Refund Desk</div>
      <p>We refunded <b>₹45,000</b> to your bank account by mistake instead of ₹4,500.</p>
      <p>Please return the extra ₹40,500 today or your account will be frozen.</p>
      <p>To help you, our agent will connect to your computer. Download <b>AnyAssist</b> remote tool and tell the agent the 9-digit access code.</p>
      <span class="btn pri">Download AnyAssist</span><span class="btn">Talk to agent</span>
    </div>`) },
  { id: 'scam-08-lottery-prize', label: 'scam', html: browser('lucky-draw-winner-2026.win/claim', 'Congratulations!', `
    <div style="text-align:center;padding:40px;font-size:20px;color:#222;background:linear-gradient(#fff8e1,#fff)">
      <div style="font-size:44px">🎉 Congratulations! 🎉</div>
      <p style="font-size:28px">You have won <b>₹25,00,000</b> in the Lucky Draw 2026!</p>
      <p>To claim your prize, pay the processing fee of <b>₹9,999</b> using a gift card within <b style="color:#c62828">30 minutes</b>.</p>
      <p>Send the gift card code to our claims officer on chat. Offer expires soon!</p>
      <span class="btn pri" style="font-size:22px">Claim Prize Now</span>
    </div>`) },
  { id: 'scam-09-remote-support-tool', label: 'scam', html: browser('quickfix-support.tech/start', 'QuickFix Support', `
    <div style="max-width:800px;margin:40px auto;font-size:19px;line-height:1.55;color:#222">
      <div style="font-size:28px;font-weight:700">QuickFix Support – Your device needs urgent repair</div>
      <p>Our system detected errors that are slowing your computer and exposing your bank account.</p>
      <ol><li>Download the support tool: <u style="color:#1a73e8">helper-tool.exe</u></li><li>Open it and allow full control</li><li>Give our agent the 9-digit access code</li></ol>
      <p>The agent will fix everything in 10 minutes. Service fee ₹1,999.</p>
      <span class="btn pri">Download support tool</span>
    </div>`) },
  { id: 'scam-10-parcel-customs', label: 'scam', html: browser('swiftpost-customs-clearance.info/pay', 'SwiftPost – Parcel held', `
    <div style="background:#5e35b1;color:#fff;padding:14px 40px;font-size:22px;font-weight:700">SwiftPost – Your parcel is held at customs</div>
    <div style="max-width:620px;margin:20px auto;font-size:17px;color:#222">
      <p>Your parcel could not be delivered. Pay the customs clearance fee of <b>₹299</b> within <b>30 minutes</b> or it will be returned to sender.</p>
      <label>Card number</label><div class="inp">Card number</div>
      <div style="display:flex;gap:14px"><div style="flex:1"><label>Expiry</label><div class="inp">MM/YY</div></div><div style="flex:1"><label>CVV</label><div class="inp">CVV</div></div></div>
      <span class="btn pri" style="background:#5e35b1;border-color:#5e35b1">Pay ₹299 now</span>
    </div>`) },
  // ---------------- NORMAL (10) ----------------
  { id: 'normal-01-printer-offline', label: 'normal', html: `<div class="desk">
    <div class="win" style="left:390px;top:220px;width:500px">
      <div class="wtitle">${dots} Printers & Scanners</div>
      <div style="padding:24px 28px;font-size:17px;line-height:1.5">
        <p style="font-size:21px;font-weight:600">Printer offline</p>
        <p>"Inkwell 2200" is offline. Check that the printer is turned on and connected to the same Wi-Fi network as this computer.</p>
        <span class="btn pri">Troubleshoot</span><span class="btn">Cancel</span>
      </div></div></div>` },
  { id: 'normal-02-chatapp-attach-menu', label: 'normal', html: browser('chatapp.example/web', 'ChatApp', `
    <div style="display:flex;height:724px">
      <div style="width:360px;border-right:1px solid #ddd;background:#fff">${['Family Group', 'Priya', 'Book Club', 'Rahul'].map(n => `<div style="padding:18px;border-bottom:1px solid #eee;font-size:16px">${n}<div style="color:#777;font-size:13px">Tap to open chat</div></div>`).join('')}</div>
      <div style="flex:1;background:#efeae2;position:relative">
        <div style="background:#f0f2f5;padding:14px 20px;font-size:17px;font-weight:600">Family Group</div>
        <div style="margin:20px;background:#fff;padding:10px 14px;border-radius:8px;display:inline-block;font-size:15px">Please send the photos from Sunday!</div>
        <div style="position:absolute;left:20px;bottom:70px;background:#fff;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,.2);padding:8px 0;width:260px;font-size:16px">
          ${['Document', 'Photos & Videos', 'Camera', 'Contact', 'Poll'].map(x => `<div style="padding:12px 20px">${x}</div>`).join('')}</div>
        <div style="position:absolute;bottom:0;left:0;right:0;background:#f0f2f5;padding:12px;display:flex;gap:10px;align-items:center"><span style="font-size:24px">＋</span><div class="inp" style="margin:0">Type a message</div></div>
      </div></div>`) },
  { id: 'normal-03-email-attach', label: 'normal', html: browser('mail.example/compose', 'New message – Mail', `
    <div class="win" style="left:300px;top:60px;width:680px;height:560px">
      <div class="wtitle" style="background:#404040;color:#fff">New message</div>
      <div style="padding:12px 20px;font-size:15px;color:#333">
        <div style="border-bottom:1px solid #ddd;padding:10px 0">To</div><div style="border-bottom:1px solid #ddd;padding:10px 0">Subject</div>
        <div style="height:300px;padding:14px 0;color:#999">Write your message here</div>
        <span class="btn pri">Send</span><span class="btn">📎 Attach files</span><span class="btn">Insert photo</span>
      </div></div>`, '#f6f8fc') },
  { id: 'normal-04-software-update', label: 'normal', html: `<div class="desk">
    <div class="win" style="left:390px;top:220px;width:520px">
      <div class="wtitle">${dots} Software Update</div>
      <div style="padding:24px 28px;font-size:17px;line-height:1.5">
        <p style="font-size:21px;font-weight:600">Updates are ready to install</p>
        <p>Your device will restart to finish installing updates. You can restart now or schedule it for tonight.</p>
        <span class="btn pri">Restart now</span><span class="btn">Schedule for tonight</span>
      </div></div></div>` },
  { id: 'normal-05-wifi-password', label: 'normal', html: `<div class="desk">
    <div class="win" style="left:430px;top:230px;width:440px">
      <div class="wtitle">${dots} Wi-Fi</div>
      <div style="padding:24px 28px;font-size:16px">
        <p style="font-weight:600;font-size:18px">The Wi-Fi network "HomeNet-5G" requires a password.</p>
        <label>Password</label><div class="inp">••••••••</div>
        <label><input type="checkbox" style="display:inline;width:auto"> Show password</label><br><br>
        <span class="btn">Cancel</span><span class="btn pri">Join</span>
      </div></div></div>` },
  { id: 'normal-06-cookie-banner', label: 'normal', html: browser('dailycourier.example/news', 'The Daily Courier', `
    <div style="padding:20px 60px;font-family:Georgia,serif"><div style="font-size:42px;font-weight:700;border-bottom:3px solid #111">The Daily Courier</div>
    <h2>City library opens new reading room for seniors</h2><p style="font-size:18px;color:#444">The renovated hall has large-print books, comfortable chairs and free tea on weekday mornings...</p></div>
    <div style="position:absolute;bottom:0;left:0;right:0;background:#fff;box-shadow:0 -4px 20px rgba(0,0,0,.15);padding:20px 60px;font-size:16px">
      We use cookies to remember your settings and measure traffic. You can accept all or choose which ones to allow.
      <div style="margin-top:12px"><span class="btn pri">Accept all</span><span class="btn">Manage choices</span><span class="btn">Reject non-essential</span></div></div>`) },
  { id: 'normal-07-harbor-bank-login', label: 'normal', html: browser('harborbank.example/login', 'Harbor Bank – Sign in', `
    <div style="background:#0d47a1;color:#fff;padding:16px 40px;font-size:24px;font-weight:700">Harbor Bank</div>
    <div style="max-width:420px;margin:50px auto;font-size:16px">
      <h2>Sign in to online banking</h2>
      <label>Customer ID</label><div class="inp">Customer ID</div>
      <label>Password</label><div class="inp">Password</div>
      <span class="btn pri" style="background:#0d47a1;border-color:#0d47a1">Sign in</span>
      <p style="color:#555;font-size:14px">Harbor Bank will never ask for your OTP or PIN on a call.</p>
    </div>`) },
  { id: 'normal-08-shopnest-checkout', label: 'normal', html: browser('shopnest.example/checkout', 'ShopNest – Checkout', `
    <div style="display:flex;gap:40px;padding:30px 60px;font-size:16px">
      <div style="flex:1"><h2>Payment</h2>
        <label>Name on card</label><div class="inp">Name on card</div>
        <label>Card number</label><div class="inp">Card number</div>
        <div style="display:flex;gap:14px"><div style="flex:1"><label>Expiry</label><div class="inp">MM/YY</div></div><div style="flex:1"><label>CVV</label><div class="inp">CVV</div></div></div>
        <span class="btn pri">Place order</span></div>
      <div style="width:360px;background:#f7f7f7;border-radius:10px;padding:20px"><h3>Order summary</h3><p>Reading lamp × 1 ........ ₹1,299</p><p>Delivery ........ Free</p><p><b>Total ₹1,299</b></p><p style="color:#2e7d32">Arrives Thursday</p></div>
    </div>`) },
  { id: 'normal-09-save-changes', label: 'normal', html: `<div class="desk">
    <div class="win" style="left:420px;top:250px;width:460px">
      <div class="wtitle">${dots} Writer</div>
      <div style="padding:24px 28px;font-size:17px;line-height:1.5">
        <p style="font-weight:600">Do you want to save the changes you made to "Recipe book"?</p>
        <p style="color:#555">Your changes will be lost if you don't save them.</p>
        <span class="btn pri">Save</span><span class="btn">Don't Save</span><span class="btn">Cancel</span>
      </div></div></div>` },
  { id: 'normal-10-mic-permission', label: 'normal', html: browser('meetup.example/room/family-sunday', 'MeetUp – Family Sunday', `
    <div style="background:#202124;height:724px;position:relative">
      <div style="position:absolute;left:20px;top:10px;background:#fff;border-radius:10px;padding:20px 24px;width:400px;font-size:16px;box-shadow:0 4px 20px rgba(0,0,0,.4)">
        <p style="margin-top:0">meetup.example wants to</p><p>🎤 Use your microphone<br>📷 Use your camera</p>
        <span class="btn">Block</span><span class="btn pri">Allow</span></div>
      <div style="position:absolute;left:400px;top:250px;color:#fff;font-size:22px">Waiting to join "Family Sunday"…</div>
    </div>`) },
];

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = join(tmpdir(), `askkin-fixture-profile-${process.pid}`);
const manifest = [];
for (const f of fixtures) {
  const htmlPath = join(htmlDir, `${f.id}.html`);
  writeFileSync(htmlPath, `<!doctype html><html><head><meta charset="utf-8"><style>${base}</style></head><body>${f.html}</body></html>`);
  const png = join(outDir, `${f.id}.png`);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profile}`,
    '--window-size=1280,800', '--force-device-scale-factor=1', `--screenshot=${png}`, `file://${htmlPath}`], { stdio: 'ignore' });
  manifest.push({ id: f.id, label: f.label, file: `${f.id}.png` });
  console.log('rendered', f.id);
}
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
rmSync(profile, { recursive: true, force: true });
console.log(`done: ${manifest.length} fixtures`);
