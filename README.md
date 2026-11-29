# AskKin

**Tech help and scam shield for your parents, without ever seeing their screen.**

Every one of us is our family's IT department. AskKin helps your parents with any screen they're stuck on, and stops scams at the exact moment they strike. **Their screen never leaves their device:** Gemini Nano reads it inside Chrome, and only a short, redacted text summary ever goes to the cloud or to you.

- **Live site:** https://askkin.web.app · **Kin Family (child PWA):** https://askkin.web.app/family · **Demo pages:** https://askkin.web.app/demo
- **Demo video (3 min):** _link added at submission_
- Built for **#BuildHybridAI 2026** on **Firebase AI Logic hybrid inference** (Web / Chrome). Category: **Web/Chrome**.

| Kin Guard spots a fake virus page on the device | Arrows drawn on the local screenshot |
|---|---|
| ![Pause card](docs/evidence/pause-card.png) | ![Arrows on the ChatApp demo](docs/evidence/arrows-chatapp.png) |

---

## 1. The problem

- Adults over 60 are **324% more likely** than younger adults to report losing money to a tech-support scam ([FTC, via ppc.land](https://ppc.land/older-americans-lost-3-billion-to-fraud-in-2025-ftc-tells-congress/)).
- Tech and customer-support scams cost Americans **$2.1 billion** in 2025 ([FBI IC3, via AARP](https://www.aarp.org/money/scams-fraud/fbi-ftc-report-2025-losses.html)).
- India lost **₹19,813 crore** to cyber fraud in 2025 across 21.7 lakh complaints ([I4C, via Lokmat Times](https://www.lokmattimes.com/technology/indians-lose-over-rs-52976-crore-to-cyber-frauds-over-six-years-report-1/amp)), and WhatsApp is the most misused platform ([MHA, via Business Standard](https://www.business-standard.com/technology/tech-news/whatsapp-telegram-instagram-online-scams-mha-report-2024-125010100633_1.html)).

The "phantom hacker" playbook is a pop-up or call, then **remote-access software**, then a bank transfer. Today's family tech help *is* screen sharing, which is the scammer's favourite tool. Parents lose money; children lose time and peace of mind.

## 2. What it does

One product, two surfaces:

**Kin Guard**: Chrome extension on the parent's laptop
- **Help me.** One click captures the visible tab *in memory*, runs OCR locally, and Gemini Nano works out what the screen is, on the device. A fake alert gets a calm red scam card ("This is a fake alert. You did nothing wrong. Press Cmd + W"). Anything else gets short step-by-step help with **numbered arrows drawn on the local screenshot**, plus Read aloud.
- **Scam Shield** (always on):
  - **Pop-up guard:** takeover tricks (fullscreen, `beforeunload`), scary wording and phone-number-plus-brand claims trigger an on-device check and a full-page **Pause card**.
  - **Moment-of-action guard:** when a page **reached from a chat/email link** (or a first-visit site) asks for a card, OTP, UPI, bank details or a "support tool" download, she's paused first. A 10-second countdown runs before "Continue anyway", with **Call Rohan**, **Leave this page** and **Verify this site**.
  - **Message radar:** the Kin Demo Inbox (plus best-effort WhatsApp Web and Gmail adapters) gets gentle warning pills on risky messages.
  - **Verify:** sends just one domain/number/brand to the cloud. Only an allowlist can say "official".
- **In her language:** six languages. The Pause and scam cards are translated in code, and red flags are translated by Nano on device for es/de/fr/ja. Hindi goes through the cloud with redacted text and a visible badge, because Nano doesn't speak Hindi yet.
- **Report helper:** drafts a factual complaint for cybercrime.gov.in / 1930 (IN), ReportFraud.ftc.gov (US) or Action Fraud (UK) from redacted facts only.
- **Ask my child:** a preview of exactly what will be sent (redacted summary + steps tried), then a live thread. Rohan's reply appears in the side panel (~150 ms round trip).

**Kin Family**: phone web app (PWA) for the adult child. Google sign-in, pair with the parent's QR code or 6-digit code, then a realtime inbox of help requests and scam alerts, quick replies, notifications while the tab is open, and a **weekly digest** with teaching tips (cloud, from already-redacted records).

Every AI result carries a source badge, **🛡 On this device** or **☁ Cloud · redacted**. Tapping it opens **"What was sent"** with the exact payload, or *"Nothing left this computer"*.

## 3. How Firebase AI Logic hybrid inference is used

Routing is **per task, never one global mode**. One routing table in code, [`packages/shared/src/ai/tasks.ts`](packages/shared/src/ai/tasks.ts), declares each task's mode, input, output schema and what may leave the device. One entry point, [`packages/shared/src/ai/run.ts`](packages/shared/src/ai/run.ts), enforces those declarations at runtime.

| ID | Task | Inference mode | Input | Leaves the device? | Why this mode |
|---|---|---|---|---|---|
| T1 | `screen_triage` | `ONLY_ON_DEVICE` (image + text) | Screenshot PNG ≤1280 px + local OCR text | **No** | The screen can show bank pages and private chats; multimodal Nano reads it locally |
| T2 | `page_scam_check` | `ONLY_ON_DEVICE` | Page text excerpt + deterministic signals | **No** | Runs on suspicious page loads; must be private, offline and fast |
| T3 | `message_check` | `ONLY_ON_DEVICE` | One message + sender + channel | **No** | Private chats never leave the laptop |
| T4 | `action_guard` | `ONLY_ON_DEVICE` | Form labels + page excerpt + arrival context | **No** | Decides the Pause card at the moment of payment/OTP entry |
| T5 | `guided_steps` | `ONLY_IN_CLOUD` (+ `googleSearch` when quota allows) | Nano's neutral summary, its list of on-screen button labels, app/OS, question, language | Redacted text only | Needs current app knowledge and any language (incl. Hindi) |
| T6 | `verify_entity` | `ONLY_IN_CLOUD` (+ `googleSearch` when quota allows) | `{type, value, claimed_brand}` | That one entity only | Checking a link or number needs the web |
| T7 | `localize` | `PREFER_ON_DEVICE` for en/es/ja/de/fr, else `ONLY_IN_CLOUD` | Short, already-redacted text | Only for languages Nano lacks | Language-based routing (Hindi → cloud) |
| T8 | `report_draft` | `ONLY_IN_CLOUD` | Scenario + redacted facts + country | Redacted facts | Longer formal draft |
| T9 | `weekly_digest` | `ONLY_IN_CLOUD` | The family's redacted Firestore docs | Already-redacted data | Runs on the child's phone (no Nano in mobile Chrome) |

**Hybrid details we handle deliberately** (all in [`run.ts`](packages/shared/src/ai/run.ts); see [`DECISIONS.md`](DECISIONS.md)):

- **Several model instances** (`getGenerativeModel(ai, { mode, onDeviceParams, inCloudParams })`), one per task and mode, created lazily.
- **Structured output on device:** zod schemas → JSON Schema → `onDeviceParams.promptOptions.responseConstraint`; the same schema → `inCloudParams.generationConfig.responseSchema`. Every output is zod-validated, with one retry, then graceful degradation ([`schemas.ts`](packages/shared/src/ai/schemas.ts)).
- **`response.inferenceSource`** drives the badge on every result. Private tasks also *assert* it is `on_device`.
- **A privacy gap we found and closed:** if `LanguageModel` is missing, the SDK builds no on-device adapter and an `ONLY_ON_DEVICE` request goes to the cloud. Every private task pre-flights `LanguageModel.availability()` first, and falls back to deterministic rules instead of the model.
- **Onboarding download** uses `model.initializeDeviceModel(onProgress)` from a click, with a progress bar ([`Onboarding.tsx`](apps/extension/src/sidepanel/Onboarding.tsx)).
- **Gemini Nano realities:** every string in an on-device schema has a `maxLength` (without it Nano can run away); calls are serialized per model (the adapter's `createSession()` destroys the previous session) with per-call `AbortSignal` timeouts; the model is kept warm to avoid a ~20 s cold start.
- **Grounding with fallback:** on the free Spark plan, Google Search grounding returns 429. `runTask` falls back to the same task without tools, drops model-invented links, and shows curated official sources from Remote Config instead.
- **Deterministic code where AI isn't needed:** prefilters, redaction, Luhn checks, arrival tracking, the Verify allowlist, label-to-box matching ([`guard/rules.ts`](packages/shared/src/guard/rules.ts), [`vision/match.ts`](packages/shared/src/vision/match.ts)).

## 4. Architecture

```mermaid
flowchart TB
  subgraph Laptop["Parent's laptop · desktop Chrome"]
    CS["Content scripts (every site)<br/>prefilters · arrival context · message adapters<br/>Pause card · message badges"]
    BG["Background service worker<br/>router · arrival tracking"]
    OFF["Offscreen document = always-on AI host<br/>Firebase app + App Check + AI Logic<br/>T2 · T3 · T4 · T6"]
    SP["Side panel (React)<br/>Help me: capture → OCR → T1 → T5 → arrows<br/>Ask family · onboarding · settings"]
    NANO[("Gemini Nano<br/>in Chrome")]
    CS -- chrome.runtime messages --> BG --> OFF
    SP --- NANO
    OFF --- NANO
  end
  subgraph Cloud["Firebase (Spark plan, no Cloud Functions)"]
    GEM["Gemini via Firebase AI Logic<br/>(redacted text / one entity only)"]
    FS[("Cloud Firestore<br/>families · requests · messages<br/>security rules")]
    RC["Remote Config<br/>thresholds · playbook · model"]
    AC["App Check<br/>debug token (extension) · reCAPTCHA Enterprise (web)"]
  end
  PWA["Kin Family PWA (child's phone)<br/>Firebase Hosting · Google sign-in"]
  SP -- "assertRedacted() text" --> GEM
  OFF -- "assertRedacted() entity" --> GEM
  SP -- "redacted request docs" --> FS
  OFF -- "scam alert: scenario line only" --> FS
  FS <-- realtime --> PWA
  RC --> OFF
  RC --> SP
```

## 5. Privacy design

- **Never leaves the device:** screenshots, OCR text, page text, chat and email text, form values, browsing history (first-visit detection uses a local set of hashed domains).
- **Redaction pipeline** ([`privacy/redact.ts`](packages/shared/src/privacy/redact.ts)): emails, phone numbers (IN/US/E.164), Luhn-valid cards, Aadhaar, PAN, UPI IDs, bank accounts, IFSC, OTPs, amounts and addresses become typed placeholders such as `[PHONE]`. Links keep only the site name: `[LINK:example.com]`.
- **The guard:** `assertRedacted(payload)` re-scans the **exact** outgoing payload before every cloud call and every family request, and throws instead of leaking. **47 unit tests** cover it ([`redact.test.ts`](packages/shared/src/privacy/redact.test.ts)).
- **No raw OCR to the cloud:** T5 sees only Nano's neutral summary and its list of clickable labels, never chat contents. Arrows are matched back to local OCR boxes.
- **Firestore holds redacted fields only:** [`firestore.rules`](firestore.rules) enforces strict field allowlists (a `screenshot` field is rejected), size limits, membership checks and a 15-minute pairing code. **26 emulator tests** cover it ([`tests/rules`](tests/rules/firestore.rules.test.ts)).
- **Transparency:** a source badge plus "What was sent" on every AI result, and a [privacy page](https://askkin.web.app/privacy) generated from the routing table in code. On-device calls leave no server logs at all.

## 6. Firebase products and their jobs

| Product | Job in AskKin |
|---|---|
| **Firebase AI Logic** (Gemini Developer API, hybrid) | T1–T4 on device with Gemini Nano; T5, T6 (and T7–T9) in the cloud with redacted text |
| **App Check** | Debug provider in the extension (MV3 can't load remote scripts); **reCAPTCHA Enterprise** on the hosted PWA. AI Logic enforcement is on |
| **Authentication** | Anonymous auth for the parent's extension (no account needed); Google sign-in for the child |
| **Cloud Firestore** | Family pairing, help requests, scam alerts, reply threads (realtime, ~150 ms round trip) |
| **Remote Config** | Pause/badge/prefilter thresholds, cloud model name, prompt version, scam playbook with curated official sources and the Verify allowlist, on-device language list ([template](remoteconfig.template.json), generated from [code defaults](packages/shared/src/config/defaults.ts)) |
| **Hosting** | Landing page, Kin Family PWA, training demo pages (offline-capable via a service worker), privacy page |

## 7. Judging criteria map

**Technological implementation**
- Per-task routing table across **4 inference modes** with a reason for each: [`tasks.ts`](packages/shared/src/ai/tasks.ts). Invariants are tested ([`tasks.test.ts`](packages/shared/src/ai/tasks.test.ts)): private tasks are `ONLY_ON_DEVICE`, only T1 takes an image, Hindi routes to the cloud.
- One enforcing entry point, [`run.ts`](packages/shared/src/ai/run.ts): on-device pre-flight, `inferenceSource` assertion, redaction guard, zod validation with retry, per-model serialization, timeouts, grounding→ungrounded fallback with cooldown.
- Multimodal on-device triage (screenshot + OCR) → cloud steps → deterministic label matching → arrows: [`useHelpFlow.ts`](apps/extension/src/sidepanel/help/useHelpFlow.ts), [`match.ts`](packages/shared/src/vision/match.ts).
- An always-on AI host in an **offscreen document**, so Scam Shield works with the side panel closed: [`offscreen/main.ts`](apps/extension/src/offscreen/main.ts). Content scripts load a Firebase-free bundle (~26 KB): [`content-safe.ts`](packages/shared/src/content-safe.ts).
- Graceful degradation: rules-only "Basic protection" with explicit consent for cloud help when Nano is unavailable or times out ([`scamShield.ts`](packages/shared/src/guard/scamShield.ts)).
- App Check, Auth, Firestore (+ rules tests), Remote Config and Hosting each do a real job. Tests: **77 unit · 26 rules · 1 real-Firestore e2e**.

**Design**
- Elder-first side panel: 18 px base, 48 px+ targets, one big **Help me**, calm copy ("You did nothing wrong"), Read aloud, a full-page Pause card with a 10-second ring.
- Onboarding with a model-download progress bar, plus offline ("Scam Shield is still on"), empty and error states: [`sidepanel/`](apps/extension/src/sidepanel).
- Lighthouse accessibility **100** on the landing page, Kin Family, privacy and demo pages. Keyboard focus is visible, the Pause card traps focus, verdicts use `aria-live`, and reduced motion is respected.

**Potential impact**
- A named audience (parents 60+ and their adult children; India and the US), the numbers above, and the exact moments that drain money: fake virus pop-ups, KYC/"digital arrest" messages and remote-access downloads.

**Quality of the idea**
- The inverse of remote-support tools: **help without screen sharing**, because screen sharing is how scammers get in.
- It intervenes **at the moment of action** (sensitive input AND arrival from a message), not after the money is gone. This rule keeps false alarms near zero (a normal first-visit checkout scored 50 against a Pause line of 70).
- The on-device vs cloud split is a promise the user can see: badges, "What was sent", and a privacy page generated from code.

## 8. Setup

**Prerequisites:** desktop Chrome 139+ (tested on 158) with ~22 GB free disk for the on-device model; Node 20+ and pnpm 10; a Firebase project (Spark is fine) with Firebase AI Logic (Gemini Developer API), Firestore, Authentication (Anonymous + Google) and App Check.

```bash
pnpm i
cp .env.example .env        # fill in your Firebase web config (see below)
pnpm test                   # 77 unit tests (redaction, routing, rules, matching, verify)
pnpm test:rules             # 26 Firestore rules tests (emulator, needs Java)
pnpm build                  # shared typecheck + extension + web (web build fails if a debug token leaks)
pnpm dev:web                # site + Kin Family on http://localhost:5175
pnpm --filter @askkin/extension build
firebase deploy --only hosting,firestore:rules,remoteconfig
```

`.env` keys: `VITE_FB_*` (Firebase web config, public by design), `VITE_RECAPTCHA_SITE_KEY` + `VITE_RECAPTCHA_ENTERPRISE=true` (hosted App Check), and `VITE_APPCHECK_DEBUG_TOKEN` (extension builds only; register it in **App Check → Apps → Manage debug tokens**). `.env` is gitignored.

**Load the extension:** open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select `apps/extension/dist`. A welcome tab walks through language, the one-time Gemini Nano download and pairing. If the model doesn't download, check `chrome://on-device-internals`.

## 9. Testing instructions for judges

Everything is shown in the video. To try it yourself:

1. **No install needed:** open https://askkin.web.app/demo for the fictional training pages (Kin Demo Inbox, Northwind Power KYC, SecureSoft virus alert, TaskStar job fee, QuickFix remote support, ChatApp help screens) and https://askkin.web.app/family for the child app.
2. **With the extension** (desktop Chrome): a pre-built extension zip with a judging App Check debug token is linked in the Devpost testing instructions (revoked after judging). Load it unpacked as above. Then, in about 2 minutes:
   1. Open `/demo/virus-alert`. A Pause card appears with the **On this device** badge. Turn Wi-Fi off and reload; it still works.
   2. Open `/demo/inbox`. Scam messages get warning pills; click one, then **Verify the link** (cloud: only the domain is sent; tap the badge to see it).
   3. Click the Northwind link and tap **Card number**. The Pause card appears (you arrived from a message).
   4. Open `/demo/help/chatapp` and press **Help me** in the side panel. Arrows point at **Photos & Videos**; tap the badges to see what was sent.
   5. **Connect with family** shows a QR code. Open `/family` on a phone, sign in and enter the code. Then **Still stuck? Ask Rohan** sends the request, and the reply shows up live in the side panel.
3. **No Gemini Nano on your machine?** Kin Guard switches to **Basic protection** (deterministic rules) and asks before sending a redacted description to the cloud.

## 10. Limitations and roadmap

- On-device inference needs desktop Chrome on capable hardware; there is no Gemini Nano in mobile Chrome (the PWA is the child's side).
- On the Spark plan, Google Search grounding has no quota, so T5/T6 use curated official sources and an allowlist. Grounding switches on automatically with quota.
- WhatsApp Web / Gmail adapters are best effort; the Kin Demo Inbox is the reference.
- Push notifications need Cloud Functions (Blaze), so Kin Family alerts while the page is open.
- **Next:** Android with Gemini Nano, an iPhone app with Apple Foundation Models via the same Firebase SDK, a weekly digest, report helpers for cybercrime.gov.in / 1930 and ReportFraud.ftc.gov, and bank partnerships.

## 11. Disclosures

- Built during the #BuildHybridAI 2026 submission period. No pre-existing code. The Phase 0 kill-test harness lives in [`spikes/phase0`](spikes/phase0), and every deviation from the original brief is logged in [`DECISIONS.md`](DECISIONS.md).
- Built with an AI coding assistant (**Claude Code**), plus the Firebase Agent Skills.
- Submission materials: [`docs/DEVPOST.md`](docs/DEVPOST.md) (description) and [`docs/VIDEO.md`](docs/VIDEO.md) (shot list).
- Libraries: Firebase JS SDK 13.4, React 18, Vite 8, Tailwind CSS 4, zod 4, tesseract.js 7 (bundled locally, no CDN), qrcode, lucide-react, CRXJS, Vitest.
- All brands in the demo pages and video are fictional (SecureSoft, Northwind Power, TaskStar, QuickFix, ChatApp, Harbor Bank, ShopNest). No real logos.

## 12. License

[Apache-2.0](LICENSE)
