# Devpost submission text (paste into the form)

**Project name:** AskKin
**Tagline (≤200 chars):** Tech help and a scam shield for your parents, without ever seeing their screen. Gemini Nano reads it on their laptop; only a redacted summary ever leaves.
**Platform:** Web / Chrome
**Links:** Live site https://askkin.web.app · Code https://github.com/z-lovejeet/askkin · Video _(YouTube link)_

---

## Value proposition

Every one of us is our family's IT department. AskKin helps your parents with any screen they're stuck on, and stops scams at the exact moment they strike: the OTP box, the card form, the "support tool" download. **Their screen never leaves their device.**

## How we use Firebase AI Logic

AskKin is built on the Firebase AI Logic **hybrid inference** SDK for Web. Instead of one model with one mode, it has a routing table of nine AI tasks. Each declares its inference mode, input, output schema and exactly what may leave the device.

- **Private steps run `ONLY_ON_DEVICE` on Gemini Nano in Chrome:** reading a screenshot plus OCR text (multimodal), checking a suspicious page, checking a chat message, and deciding the Pause card at the moment of payment.
- **Steps Nano can't do run `ONLY_IN_CLOUD`:** step-by-step help in any language, verifying a link, a report draft, the weekly digest. They receive only redacted text or a single entity, and a guard re-checks every outgoing payload and blocks leaks.
- **Language routing:** `PREFER_ON_DEVICE` for Nano's languages; Hindi goes to the cloud with redacted text.
- **Every answer shows `inferenceSource`** as a badge, *On this device* or *Cloud · redacted*. Tapping it shows exactly what was sent.
- **App Check** (debug provider in the extension, reCAPTCHA Enterprise on the web), **Auth**, **Firestore** and **Remote Config** each do a real job.

## Inspiration

Our parents call us three or four times a week: "How do I send the photos?", "What is this pop-up?". The tools that help today are screen-sharing apps, and remote access is exactly how tech-support scammers get in. Adults over 60 are 324% more likely to lose money to these scams (FTC). Americans lost $2.1B to tech and customer-support scams in 2025 (FBI IC3). India lost ₹19,813 crore to cyber fraud in 2025, and WhatsApp is the most misused platform. We wanted help that never sees the screen, and protection that steps in *before* the money moves.

## What it does

**Kin Guard** (Chrome extension on the parent's laptop)
- **Help me:** one click. The screen is captured in memory, read locally (OCR) and understood by Gemini Nano on the laptop. A fake alert gets a calm red card ("This is a fake alert. You did nothing wrong."). Anything else gets short steps from Gemini with **numbered arrows drawn on her own screenshot**, plus Read aloud.
- **Scam Shield** (always on):
  - A full-page **Pause card** for fake virus pop-ups (it appears instantly on strong signals, then Nano confirms).
  - The **moment-of-action guard:** a page reached from a chat or email link that asks for a card, OTP, UPI or a "support tool" download gets paused first. A 10-second countdown runs before "Continue anyway", with Call Rohan, Leave this page and Verify this site.
  - A **message radar** that puts gentle warning pills on risky messages.
- **Verify:** sends just one domain or number. Only an allowlist can say "official".
- **Ask my child:** a preview of exactly what will be sent, then a live thread.
- Six languages, a report helper (cybercrime.gov.in / 1930, ReportFraud.ftc.gov), onboarding with a model-download progress bar, and offline protection.

**Kin Family** (phone web app for the adult child): Google sign-in, pairing by QR code or 6-digit code, a realtime inbox of help requests and scam alerts, quick replies, and a weekly digest with teaching tips.

## How we built it

- TypeScript monorepo: a shared package (routing table, `runTask`, zod schemas, redaction, rules), a Chrome MV3 extension (Vite + CRXJS + React + Tailwind) and a web app/PWA on Firebase Hosting.
- An **offscreen document** hosts the always-on AI, so Scam Shield works with the side panel closed. Content scripts load a ~26 KB Firebase-free bundle.
- **Structured output everywhere:** zod → JSON Schema → `responseConstraint` (on device) and `responseSchema` (cloud), validated with one retry.
- **Deterministic code where AI isn't needed:** prefilters, arrival tracking, Luhn-checked redaction, label-to-box matching, the Verify allowlist.
- **Tests:** 78 unit tests (47 for redaction), 26 Firestore rules tests on the emulator, and a real-Firestore end-to-end test (family round trip of about 150 ms).

## Challenges

- **A privacy gap in hybrid mode:** if Chrome's `LanguageModel` is missing, an `ONLY_ON_DEVICE` request silently goes to the cloud. We pre-flight availability before every private task and fall back to deterministic rules.
- **Gemini Nano in practice:** without `maxLength` on every string it could run away for 90 s or more. Concurrent calls on one model kill each other's sessions (we serialize per model). Cold starts take about 20 s (we keep it warm). Translations added advice like "call [PHONE]", so we translate line by line and reject additions.
- **Speed versus certainty:** a Pause card that takes 30 seconds is useless. Strong deterministic signals now show it instantly, and Nano confirms afterwards.
- **False alarms:** we only pause when a sensitive field meets arrival from a message (or a new site). A normal first-visit checkout scored 50 against a Pause line of 70.
- **Free plan:** Google Search grounding has no quota on Spark, so verification and help fall back to curated official sources and an allowlist.

## Accomplishments

- On our test screens: 10/10 scam screens flagged and 10/10 normal screens left clean, on device. 4/4 scam messages badged with 0 false badges. Arrows land on the right buttons.
- Lighthouse accessibility 100 on every hosted page; elder-first design with 18 px type, 48 px targets, keyboard focus traps and reduced motion.
- A privacy promise you can see: badges, "What was sent", and a privacy page generated from the same routing table the code runs.

## What we learned

Hybrid AI is a product decision, not a fallback switch. The interesting work is deciding, per task, what must stay on the device, what the cloud is allowed to see, and making that visible to the person it protects.

## What's next

Android with Gemini Nano; an iPhone app with Apple Foundation Models via the same Firebase SDK; push notifications for the child; a family plan; partnerships with banks and helplines.

## Testing instructions

- No install: https://askkin.web.app/demo (fictional training pages) and https://askkin.web.app/family (child app; sign in with any Google account).
- Extension (desktop Chrome 139+, ~22 GB free disk): download the Kin Guard zip _(private link)_, unzip it, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select the folder. Follow onboarding (it includes the one-time Gemini Nano download). Then try `/demo/virus-alert`, `/demo/inbox` → the Northwind link → **Card number**, and `/demo/help/chatapp` → **Help me**. The extension carries a judging-only App Check debug token that will be revoked after judging.
- Without Gemini Nano, Kin Guard switches to "Basic protection" rules and asks before sending any redacted text to the cloud.

## Built with

firebase-ai-logic, gemini-nano, gemini, chrome-extension, firebase-app-check, firebase-auth, cloud-firestore, firebase-remote-config, firebase-hosting, typescript, react, vite, tailwindcss, zod, tesseract.js, vitest
