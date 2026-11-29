# AskKin — Build Spec for a Coding Agent

**Tech help and scam shield for your parents, without ever seeing their screen.**
Entry for **#BuildHybridAI 2026** (Google × Devpost). Primary category: **Web/Chrome**; stretch: **iOS** (multi-platform).

> **How to use this file (Claude Code):** read it top to bottom before writing code. Part A is the contest context shared with the sibling project (FairCart). Part B is AskKin. Follow the build phases in B12 in order, and run the **kill tests (B12, Phase 0)** before any product code. When an SDK API here disagrees with the official docs, **the docs win**: fix the code and note it in `DECISIONS.md`. Don't add scope beyond B4 "Must" items until every Must works end to end.

## Table of contents

- Part A: Hackathon context (shared)
- Part B: AskKin
  - B1 One-liner, story and why it wins
  - B2 Problem and evidence
  - B3 Personas and user stories
  - B4 Scope: Must / Should / Could / Not doing
  - B5 Product surfaces and screens (visual spec)
  - B6 Architecture
  - B7 AI task routing table, prompts and schemas
  - B8 Redaction and privacy design
  - B9 Firebase design (Auth, Firestore, rules, Remote Config, App Check, Hosting)
  - B10 Repo structure and tech stack
  - B11 Demo assets (fictional, safe)
  - B12 Build phases with acceptance criteria
  - B13 Judging optimisation checklist
  - B14 3-minute video script
  - B15 README and Devpost description templates
  - B16 Risks and mitigations
  - B17 Glossary of decisions already made
---

# PART A — HACKATHON CONTEXT (identical in both project files)

> Read Part A fully before writing code. It defines what "done" means. Every requirement marked **HARD** can disqualify the entry if missed.

## A1. The contest in one paragraph

**#BuildHybridAI 2026** is a skill contest sponsored by **Google LLC** and run by **Devpost** (`firebasehybridaihackathon.devpost.com`). Build a **Gen AI application on the Firebase AI Logic Hybrid Inference SDK**. The app runs prompts **on-device when a local model is available** and **falls back to the cloud when it isn't**. Supported platforms:

| Platform | On-device model | How |
|---|---|---|
| **Web (Chrome)**: web app or Chrome extension | Gemini Nano in Chrome | Firebase JS SDK `firebase/ai`, hybrid mode |
| Android | Gemini Nano 4 | Firebase Android SDK + `firebase-ai-ondevice` |
| iOS | Apple Foundation Models | Firebase Apple SDK (FirebaseAI), hybrid model |

Build for at least one platform. **Apps that run across multiple platforms get "strong consideration" for the Grand Prize**, but "an outstanding single-platform app can still win". Firebase AI Logic **requires App Check** (debug tokens are accepted in submissions). Entrants are encouraged to use **Remote Config, Firestore and Authentication**. Coding agents (Claude Code, Antigravity, etc.) with **Firebase Agent Skills** are explicitly encouraged.

## A2. Dates (the builder is in India, IST = UTC+05:30)

| Event | Pacific time | India (IST) |
|---|---|---|
| Submission deadline (**HARD**) | Mon Nov 30, 2026, 2:00 PM PT | **Tue Dec 1, 2026, 03:30 AM IST** |
| Judging | Dec 10 to Dec 16, 2026 | |
| Winners announced | ~Dec 21, 2026 | |

- **Commits pushed after the deadline are NOT evaluated.** Freeze the repo before 03:30 IST on Dec 1.
- The app must stay **free and testable until judging ends (Dec 16)**. Never host it on a project that expires.
- Target: submit by **Mon Nov 30, ~11 PM IST**, with buffer.

## A3. Prizes ($30,000 total)

| Prize | Cash | Extras |
|---|---|---|
| Grand Prize | $10,000 | Interview, featured Firebase blog post, social mention |
| 1st Runner Up | $7,000 | Interview, featured blog post, social mention |
| 2nd Runner Up | $4,000 | Social mention |
| Best iOS App | $3,000 | Social mention |
| Best Android App | $3,000 | Social mention |
| Best Web/Chrome App | $3,000 | Social mention |

One submission can win one Grand-tier prize **plus** up to one "Best of" prize. The Grand Prize goes to the highest-scoring submission across all categories. **Multiple submissions are allowed if each is substantially different**, so the two projects in this pair (AskKin and FairCart) can be submitted separately.

## A4. Build requirements

- **HARD:** Gen AI app built on **Firebase AI Logic**, using **hybrid inference** on at least one platform (Web/Chrome, Android or iOS).
- **HARD:** **App Check** initialized (debug token OK).
- **HARD:** Firebase AI Logic must be **imported and actually called at runtime**. A README mention alone doesn't count; judges and possibly automated AI analysis will check the code.
- **HARD:** The app must "install and run consistently on the platform" and "function as depicted in the video and text description".
- **HARD:** The app must support **English**. All submission materials are in English.
- **HARD:** Original work. Disclose any pre-existing code. Frameworks, libraries, templates and AI coding assistants are allowed.
- **HARD:** No **production API keys, live Google Cloud secrets, confidential data or PII** in the repo, submission form or testing instructions. (The Firebase *web config* object is public by design. Restrict that API key in Google Cloud console to the needed APIs and referrers.)
- **HARD:** The submission must not show **third-party logos, trademarks or ads**, or imply sponsorship by a third party. Use **fictional brands** in demo pages (for example "Northwind Power" or "ShopNest"), and avoid showing real brand logos in the video. Blur them if unavoidable.
- No offensive or unlawful content; must fit the spirit of the contest.

## A5. What to submit on Devpost

1. **Project** built with the required tools, and **at least one platform selected**. The submission is judged in that category; choose **Web/Chrome** for both projects in this pair.
2. **Text description** covering: how Firebase AI Logic is used, a summary of features and functionality, and the **value proposition**.
3. **Public GitHub repo** with all source, assets and setup instructions. It must state the value proposition and show Firebase AI Logic used at runtime.
4. **Open-source LICENSE file** (Apache-2.0 preferred), detected by GitHub and visible in the repo's About panel.
5. **Demo video:** **3:00 or less** (only the first 3 minutes are judged), **public on YouTube**, in English or with English subtitles. It must show the app **running on the platform(s)** it was built for.
6. Strongly encouraged: a **hosted URL** for testing (web app, Chrome extension, etc.). Provide test credentials if anything is gated.
7. For an existing app (not the case here): a summary of what was built during the submission period.

## A6. Judging (how points are actually won)

**Stage One: pass/fail.** Is every submission requirement present, does the project reasonably address the challenge, and does it reasonably apply the requirements?

**Stage Two: four equally weighted criteria, each scored 1 to 5, then averaged.**

| Criterion | Official question | What a 3/5 looks like | What a 5/5 looks like |
|---|---|---|---|
| **Technological Implementation** (**tie-breaker #1**) | How well is the project built, and how effectively does it use Firebase AI Logic hybrid inference? | One model in `PREFER_ON_DEVICE` that silently falls back | **Deliberate routing per task** (by privacy, modality, language, length, connectivity) across several model instances; structured JSON on-device; cloud only for what Nano can't do; deterministic code where AI isn't needed; graceful degradation; App Check, Auth, Firestore and Remote Config doing real jobs |
| **Design** | A complete, coherent product experience, not just a technical proof of concept? | A nice UI around a prompt box | One job done end to end: onboarding, model-download progress, empty, offline and error states, history, a share or export moment. It looks shipped |
| **Potential Impact** | A credible, specific case for solving a real problem for a real audience, addressed by what's demonstrated? | "Everyone needs this" | A named audience, a real number in the first 15 seconds of the video, and a demo that visibly removes the pain |
| **Quality of the Idea** | A creative, non-obvious use of Firebase AI Logic, with genuine understanding of the problem space? | Summarizer, chatbot or translator with a hybrid switch | The on-device vs cloud split is a **product promise users can feel**, plus edge cases only someone who knows the problem would handle |

**Ties** are broken by comparing scores in this order: Tech, then Design, then Impact, then Idea. If still tied, the judges vote.

**Critical facts:**

- **Judges may not run the app.** They "may choose to judge based solely on the text description, images, and video". The video is the product.
- The rules allow **"automated AI-driven analysis"**. The README must name each criterion and point to the files that satisfy it. `firebase/ai` imports and calls must be easy to find.
- ~5,680 people registered. Expect roughly 400 to 600 submissions, mostly in Web/Chrome. Generic summarizers, chatbots and notes apps will drown.

## A7. Firebase AI Logic hybrid inference: facts the code must respect

> Verify every API name below against the current docs before coding. The SDK moves fast. Docs: https://firebase.google.com/docs/ai-logic/hybrid · Web: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started · Web config: https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options · iOS: https://firebase.google.com/docs/ai-logic/hybrid/ios/get-started · Install the **Firebase Agent Skills** for Claude Code first: `claude plugin marketplace add firebase/agent-skills` then `claude plugin install firebase@firebase` (https://firebase.google.com/docs/ai-assistance/agent-skills).

**Inference modes (Web/Android):**

| Mode | Behaviour | Use for |
|---|---|---|
| `InferenceMode.PREFER_ON_DEVICE` | Local if available, else cloud | Frequent, short, non-sensitive tasks |
| `InferenceMode.ONLY_ON_DEVICE` | Local or throw | **Private data that must never leave the device** |
| `InferenceMode.PREFER_IN_CLOUD` | Cloud if reachable, else local | Quality-first tasks that must still work offline |
| `InferenceMode.ONLY_IN_CLOUD` | Cloud or throw | Long context, grounding/tools, unsupported languages, chat |

- A model instance keeps its mode for life. **Create several model instances, one per task type, and route in code.** That is what turns "fallback" into deliberate hybrid design.
- Every response exposes **`response.inferenceSource`** (`ON_DEVICE` / `IN_CLOUD`) on Web. **Show it in the UI as a badge on every AI result.**
- `onDeviceParams.createOptions` sets the local session: expected input and output types and languages, and a system prompt via `initialPrompts`. `inCloudParams` sets the cloud `model` and `generationConfig`. Structured output (JSON schema / enum) works on-device on Web.
- Web on-device model download: call the SDK's device-model initialisation (documented as `initializeDeviceModel(progress => …)`; verify the name) **after a user gesture**, and show a progress bar. This is the onboarding moment.
- **Cloud default model** in recent JS SDKs: `gemini-3.5-flash-lite`. Grounding uses the `googleSearch` tool on cloud models. Gemini Live API, server prompt templates and token counting are **not supported in hybrid**.
- Firebase console AI monitoring shows **cloud calls only**. On-device calls leave no server logs, which is itself a privacy proof point worth saying in the video.

**Platform limits:**

| | Web (Chrome) | iOS (Apple FM) | Android (Nano 4) |
|---|---|---|---|
| On-device input | Text + **JPEG/PNG image** | **Text only** | Text + 1 bitmap |
| On-device output | Text, streaming, **structured JSON**, enums | Text, streaming, structured output, function calling | Text, streaming, JSON |
| Not on-device | Multi-turn chat, tools, audio, video, PDF, grounding, image gen | Images, audio, PDF, built-in tools | Chat, tools, audio, multi-image |
| Token cap | **9,216** (multimodal) | **4,096** | 4,000 (keep output under 256 tokens) |
| On-device languages | English, Spanish, Japanese, German, French (Chrome 149+) | Apple Intelligence languages | English, Korean validated |
| Hardware | Desktop Chrome only (Win/macOS/Linux/ChromeOS); 22 GB free disk; GPU over 4 GB VRAM or 16 GB RAM + 4 cores | Apple Intelligence device, foreground only | Supported AICore phones |

- **There is no Gemini Nano in mobile Chrome.** On-device web inference is desktop Chrome only.
- **Hindi and other Indian languages are not on-device.** Route them to the cloud, sending only redacted text. This language routing is a visible, credible hybrid rule.
- Firebase auto-enforces App Check for AI Logic. Initialise App Check before any AI call.

## A8. Builder's machine and accounts

- **MacBook Air M4, 16 GB RAM** (base model) plus an external SSD. Chrome on-device works (16 GB RAM, 10 cores). **Keep 22 GB free on the internal SSD**: the model lives with the Chrome profile.
- Day-one check: open `chrome://on-device-internals`, then run `await LanguageModel.availability()` in DevTools. It should report available or downloadable.
- **iOS Simulator + Foundation Models** works only if the Mac runs **macOS 26 (Tahoe) with Apple Intelligence on**, with matching Xcode and simulator versions. **Not yet confirmed by the builder.** Treat iOS as a stretch phase, gated on this.
- **Google credits account (`@gcplab.me`)**: issued Nov 27, valid ~4 days; **its Cloud project is deleted on expiry**. Use it only for paid-tier experiments. **Create the real app in the builder's own Firebase project** (Spark plan, Gemini Developer API backend) so the hosted demo survives until Dec 16. Never commit any credentials.
- **Cloud Functions require the paid Blaze plan.** Design so the MVP needs **no Cloud Functions**: client SDKs, Firestore security rules and Hosting only. Anything needing a server (for example FCM push) is a stretch goal.

## A9. Engineering rules for the coding agent (apply to both projects)

1. **Routing per task, never one global mode.** Every AI task has a declared mode, input, output schema and "data that leaves the device" line, in a single routing table in code (`src/ai/tasks.ts`).
2. **Private steps use `ONLY_ON_DEVICE`.** If on-device isn't available, private steps fall back to **deterministic local rules** (regex, heuristics) and ask explicit consent before sending **redacted text only** to the cloud. Never silently upload private content.
3. **Structured output everywhere.** Use JSON schemas for all model outputs, and validate with zod before use. On a parse failure, retry once, then degrade gracefully.
4. **Deterministic code beats the model** for arithmetic, ranges, dates, price deltas, regex PII detection and timer checks. Let the model do language understanding only.
5. **Every AI result shows a source badge** from `inferenceSource`: "On this device" vs "Cloud (redacted)". Add a "What was sent" panel that shows the exact cloud payload.
6. **App Check first, then AI.** Use the debug provider in dev and extension contexts, and reCAPTCHA Enterprise on the hosted web app.
7. **Remote Config holds** prompt versions, thresholds, taxonomies and model names. Ship sensible in-code defaults.
8. **Accessibility:** WCAG AA contrast, keyboard navigation, visible focus, `aria-live` for verdicts, reduced-motion support.
9. **No secrets, no PII** in the repo. Use fictional brands and synthetic data in all demo assets.
10. **README maps to the four judging criteria**, with file links. Include an architecture diagram and a routing table.
11. **Apache-2.0 LICENSE** at the repo root.
12. **Small, reviewable commits**, and a working `main` at all times. Tag `v1.0-submission` before the deadline.

## A10. Stage One submission checklist (tick on submission day)

- [ ] Firebase AI Logic hybrid inference used and **called at runtime**
- [ ] App Check initialised
- [ ] Platform selected on the Devpost form (Web/Chrome)
- [ ] Public GitHub repo with source, assets and setup instructions
- [ ] LICENSE (Apache-2.0) detected in the About panel
- [ ] README: value proposition, features, architecture, routing table, judging-criteria map, setup, and testing instructions
- [ ] Devpost text description: Firebase AI Logic usage, features, value proposition
- [ ] YouTube video, public, 3:00 or less, English, showing the app running
- [ ] Hosted URL live on the builder's **own** Firebase project; test instructions included
- [ ] No secrets, PII or third-party logos
- [ ] Pre-existing code and AI-assistant use disclosed
- [ ] Submitted before **Tue Dec 1, 03:30 AM IST**; repo frozen

## A11. Reference links

- Devpost: https://firebasehybridaihackathon.devpost.com/ (rules, resources, Discord `#hackathon-help`)
- Build Session recording: https://youtu.be/lEsZMYkftiU
- Firebase AI Logic: https://firebase.google.com/products/firebase-ai-logic
- Hybrid inference explained: https://firebase.blog/posts/2025/10/understand-ai-logic-hybrid-inference/
- Chrome hybrid prompting guide: https://developer.chrome.com/docs/ai/firebase-ai-logic
- Chrome built-in AI hardware: https://developer.chrome.com/docs/ai/get-started
- Prompt API in Chrome extensions: https://developer.chrome.com/docs/extensions/ai/prompt-api
- Production checklist (App Check, Remote Config, Firestore, Auth): https://firebase.google.com/docs/ai-logic/production-checklist
- iOS hybrid: https://firebase.google.com/docs/ai-logic/hybrid/ios/get-started

---

# PART B — ASKKIN

## B1. One-liner, story and why it wins

**One-liner:** *Every one of us is our family's IT department. AskKin helps your parents with any screen they're stuck on, and stops scams at the exact moment they strike. Their screen never leaves their device.*

**What it is:** one product with three surfaces.

1. **Kin Guard**: a Chrome extension on the parent's laptop. It has two halves:
   - **Help me** (from the original AskKin idea): one click captures the screen, explains it on the device, and shows arrows for what to click. If the parent is still stuck, one more click asks the child.
   - **Scam Shield** (merged from the Pause idea): always on. It detects fake virus pop-ups, scores incoming messages on WhatsApp Web, Gmail and Telegram Web, and **pauses the parent at the moment of action** (OTP, card, UPI or bank transfer, gift card, crypto, or remote-access download) when the page was reached from a message or an unfamiliar site.
2. **Kin Family**: a phone web app (PWA) for the adult child. It shows help requests, scam alerts, replies and a weekly digest.
3. **Kin for iPhone** (stretch): a parent app that checks screenshots and suspicious messages shared to it, using Apple Foundation Models on the device.

**The hybrid promise (say it everywhere):** *"Mum's screen and messages are read on her device. Only a short, redacted text summary ever goes to the cloud or to you."*

**Story for the video:** Asha, 63, in Pune, retired teacher, uses a laptop for WhatsApp, email and banking. Her son Rohan works in Bengaluru and gets 3 to 4 "how do I…" calls a week. One evening a full-screen "virus alert" tells Asha to call a number. Later, a WhatsApp message says her electricity will be cut unless she "updates KYC". AskKin catches both, offline and privately, and tells Rohan she's safe.

**Why it wins:**

| Criterion | Why AskKin scores high |
|---|---|
| Tech | Nine AI tasks, each with a deliberate mode. Multimodal on-device triage. Local OCR plus arrow overlay. Redaction pipeline. Language routing. Google Search grounding. Firestore family relay. Remote Config playbook. App Check. Two (or three) platforms |
| Design | Two clear personas. An elder-first UI: big type, one button, calm language. A full-screen Pause card. Onboarding with a model-download progress bar. Offline states |
| Impact | Tech-support scams cost $2.1B in 2025. Adults 60+ are 324% more likely to lose money to them. Indian cyber-fraud losses reached ₹19,813 crore in 2025, and WhatsApp is the most misused platform. Every judge has parents |
| Idea | The inverse of remote-support tools: no screen sharing (the scammer's favourite tool). It intervenes at the moment of action rather than after. Privacy is a promise the user can see |

## B2. Problem and evidence (use these numbers in the video, README and Devpost)

- Tech and customer-support scams cost Americans **$2.1 billion** in 2025 (FBI IC3, via AARP: https://www.aarp.org/money/scams-fraud/fbi-ftc-report-2025-losses.html).
- Adults 60+ were **324% more likely** than younger adults to report losing money to a tech-support scam (FTC report, via https://ppc.land/older-americans-lost-3-billion-to-fraud-in-2025-ftc-tells-congress/).
- Older US adults reported about **$3B** lost to fraud in 2025, up roughly fivefold since 2020. The FTC estimates the true cost could be as high as **$119.5B** (https://www.ftc.gov/node/338049).
- The "phantom hacker" pattern: a pop-up or call, then **remote-access software**, then bank impersonation (https://fraud.org/?p=4067).
- US fraud losses were **$15.9B** across 3M reports in 2025, and **text messages** were the top contact method (https://www.ftc.gov/news-events/news/press-releases/2026/03/ftc-testifies-joint-economic-committee-agencys-efforts-combat-fraud ; https://www.spokesman.com/stories/2026/apr/03/americans-lost-a-record-159-billion-to-scams-in-20).
- India: **₹19,813 crore** lost across 21.7 lakh complaints in 2025 (I4C, via https://www.lokmattimes.com/technology/indians-lose-over-rs-52976-crore-to-cyber-frauds-over-six-years-report-1/amp). 77% went to investment schemes and 8% to "digital arrest". Ministry data elsewhere reports ₹22,495 crore; cite one source consistently.
- **WhatsApp is the most misused platform** in India: 43,797 complaints in Q1 2024 alone (https://www.business-standard.com/technology/tech-news/whatsapp-telegram-instagram-online-scams-mha-report-2024-125010100633_1.html).
- **Competitive gap:** helpmee.ai ("TeamViewer with AI") relies on screen sharing (https://www.producthunt.com/posts/helpmee-ai). Chrome's Enhanced Protection uses Gemini Nano against tech-support scam pages only (https://blog.google/security/using-ai-to-stop-tech-support-scams-in/). Screenshot-checker chatbots upload private chats. **Nobody combines private, screen-free family tech help with moment-of-action scam interception.**

## B3. Personas and user stories

**Asha (parent, 63):** low confidence with tech. Prefers Hindi or simple English. Uses a Chrome laptop and sometimes an iPhone.

- A1. When I'm stuck on a screen, I press one button and see what to click, with arrows, in my language.
- A2. If something says "virus" or "call this number", I'm told clearly whether it's fake and what to do.
- A3. If a message asks me to pay, share an OTP or install an app, I'm stopped and reminded to check with Rohan.
- A4. I can ask Rohan for help without him seeing my bank or chats.
- A5. It works even if the internet is off.

**Rohan (child, 34):** busy and protective. Uses his phone.

- R1. I see when Mum needs help, with a short summary of the problem, and I can reply in text.
- R2. I'm alerted when Mum paused on a likely scam, with the scenario but not her private content.
- R3. Each week I see what Mum found hard, so I can teach her.
- R4. Setup takes 2 minutes: I scan a QR code on her laptop.

## B4. Scope

**MUST (MVP; the video depends on these):**

1. Extension onboarding: language choice, model-download progress, pairing by QR or 6-digit code.
2. **Help me:** captures the visible tab, runs on-device triage, and shows either a scam card or a help flow.
3. **Help flow:** redacted summary goes to cloud guided steps (with grounding) in the chosen language. Arrows are drawn on the local screenshot from OCR label matching.
4. **Scam pop-up auto-detection** on page load. A prefilter triggers on-device classification, and a full-page **Pause card** appears.
5. **Moment-of-action guard:** sensitive-input detection plus arrival context lead to on-device judgement and the Pause card.
6. **Message radar** on the **Kin Demo Inbox** (B11), plus WhatsApp Web and Gmail adapters (best effort).
7. **Verify** (cloud plus grounding) for a link, number or brand. It receives that entity only.
8. **Ask my child:** a Firestore request, shown in Kin Family in real time; the child's reply appears in the parent's side panel.
9. **Source badges and a "What was sent" panel** on every AI result.
10. Kin Family PWA: sign-in, pairing, inbox, alert feed, reply.
11. Hosted landing page plus demo pages (B11). App Check, Remote Config and Auth wired in.

**SHOULD:**

12. Language routing: on-device for en/es/ja/de/fr; Hindi and others via cloud using redacted text.
13. Report helper: drafts for cybercrime.gov.in and the 1930 helpline (IN), or ReportFraud.ftc.gov (US).
14. Weekly digest for the child (cloud, redacted records only).
15. Trusted-person "Call Rohan" button (a `tel:` link with the stored number) on the Pause card.

**COULD (stretch, in this order):**

16. **iOS parent app** (Kin for iPhone): share sheet for screenshots and messages, Vision OCR, Foundation Models triage, same Firestore. Gated on macOS 26 availability.
17. FCM web push to the child (needs Cloud Functions, which needs the Blaze plan).
18. Telegram Web adapter.

**NOT DOING:** remote control, live screen sharing, voice calls, Android app, automatic clicking, blocking payments automatically, phone-call monitoring, reading SMS on phones, storing screenshots in the cloud.

## B5. Product surfaces and screens (visual spec)

### B5.1 Design language

- **Feel:** calm, kind, trustworthy, like a patient grandchild. Never alarmist except on the Pause card, which is firm but warm.
- **Type:** Inter, or system UI, for Latin; **Noto Sans Devanagari** for Hindi. **Parent UI base size 18 px**, headings 24 to 28 px, buttons at least 48 px tall. Child UI base 16 px.
- **Colour tokens (WCAG AA on white):**

| Token | Hex | Use |
|---|---|---|
| `kin-teal-700` | #0F766E | Primary actions, "On this device" badge |
| `kin-indigo-600` | #4F46E5 | "Cloud (redacted)" badge |
| `safe-green-700` | #15803D | Safe verdicts |
| `caution-amber-700` | #B45309 | Caution verdicts |
| `danger-red-700` | #B91C1C | Scam verdicts, Pause card accent |
| `ink-900` / `ink-600` | #0F172A / #475569 | Text / secondary text |
| `surface-50` | #F8FAFC | Backgrounds |

- **Icons:** Lucide (shield-check, cloud, hand-heart, pause-circle, phone, arrow-big-right).
- **Badges** (on every AI result): `🛡 On this device` (teal pill) or `☁ Cloud · redacted` (indigo pill). Tapping a badge opens "What was sent" (empty for on-device; for cloud, it shows the exact JSON payload).
- **Motion:** 150 to 200 ms fades only. Honour `prefers-reduced-motion`. The Pause-card countdown ring is the only animated element.
- **Voice:** short sentences, no jargon, never blame. "This is a fake alert. You did nothing wrong."

### B5.2 Kin Guard (extension) screens

1. **Welcome:** "AskKin helps you with any screen, and protects you from scams. Your screen never leaves this computer." Then a language picker: English, हिंदी, Español, Deutsch, Français, 日本語.
2. **Get the helper ready:** a button starts the on-device model download, with a progress bar, a "~a few minutes, one time only" note and a fallback message if the device isn't capable.
3. **Connect with family:** shows a QR code and a 6-digit code. Status turns to "Connected with Rohan ✓".
4. **Side panel home:** a big **Help me** button; a status line ("Scam Shield is on · Device AI ready · Offline OK"); and recent items.
5. **Triage result, scam:** a red card with three red flags in plain words and one instruction ("Close this tab: press Ctrl+W, or Cmd+W on a Mac"). Buttons: *I closed it* · *Tell Rohan* · *Verify*.
6. **Triage result, help:** the local screenshot with numbered arrows, and a numbered step list beside it. Buttons: *It worked* · *Still stuck → Ask Rohan* · *Read aloud* (Web Speech API, local).
7. **Ask Rohan:** a preview of exactly what will be sent (the redacted summary and the steps tried). Toggle: "Also share a blurred screenshot" (off by default). Then *Send*.
8. **Conversation:** Rohan's replies in a chat-like thread.
9. **Settings:** language, trusted person's phone number, the sites Scam Shield watches, data controls ("Delete all local history").

### B5.3 In-page overlays (content scripts)

- **Pause card:** full-viewport dim overlay with a centred white card and a red top bar.
  - Heading: "Pause. This could be a scam."
  - Scenario line: "This page wants your card details. You arrived here from a message."
  - Three questions as large checkboxes: "Is someone on the phone telling you to do this?" · "Were you told it's urgent or secret?" · "Did a message ask you to pay or share a code?"
  - A 10-second countdown ring before *Continue anyway* becomes enabled.
  - Primary buttons: **Call Rohan** · **Leave this page** · *Verify this site*.
  - Must be keyboard accessible, and dismissible after the countdown.
- **Message badges:** a small pill next to risky messages ("⚠ Possible job scam: asks for a fee"). Clicking it opens a details popover with *Verify* and *Ask Rohan*.

### B5.4 Kin Family (child PWA) screens

1. Sign in with Google.
2. Pair: scan the parent's QR code or enter the 6-digit code.
3. **Inbox:** cards per request (help or scam alert), showing time, scenario icon, redacted summary and status.
4. **Request detail:** the summary, steps already tried, and a reply box. Quick replies: "Calling you now", "Don't click anything", "Try step 2 again".
5. **Alerts feed:** Pause events and scam cards, by scenario.
6. **Weekly digest** (Should): "Mum needed help 4 times: WhatsApp photos ×2, printer, Gmail attachment. 1 scam blocked (fake KYC)."

### B5.5 Hosted website (Firebase Hosting)

- `/`: landing page. Hero line, a 30-second loop GIF, the three promises ("Screen stays on Mum's device · Stops scams at the moment of action · Keeps you in the loop"), install instructions for the extension, and a link to the child app.
- `/family`: the Kin Family PWA.
- `/demo/*`: demo pages (B11), each labelled "Training demo, fictional brand".
- `/privacy`: what runs where, in plain words.

## B6. Architecture

```
┌──────────────────────── Parent's laptop (Chrome) ────────────────────────┐
│ Content scripts (all sites)                                               │
│  • prefilter: scam-popup signals, sensitive inputs, arrival context       │
│  • message adapters: Kin Demo Inbox, WhatsApp Web, Gmail (DOM read only)  │
│  • overlays: Pause card, message badges                                   │
│        │ chrome.runtime messages                                           │
│        ▼                                                                   │
│ Background service worker (router, tab capture, state)                    │
│        │                                                                   │
│        ▼                                                                   │
│ AI host = Offscreen document (fallback: side panel)                        │
│  • Firebase app + App Check + Auth + Remote Config                        │
│  • firebase/ai model instances per task (B7)                              │
│  • tesseract.js OCR worker (local)                                        │
│  • redaction pipeline (regex + Nano)                                       │
│ Side panel UI (React): Help me, results, arrows canvas, Ask Rohan         │
└───────────────┬───────────────────────────────┬──────────────────────────┘
                │ redacted text only            │ redacted request docs
                ▼                               ▼
     ┌─────────────────────┐          ┌────────────────────────┐
     │ Gemini (cloud) via   │          │ Cloud Firestore        │
     │ Firebase AI Logic    │          │ families/… requests/…  │
     │ + Google Search      │          │ (security rules)       │
     │ grounding            │          └───────────┬────────────┘
     └─────────────────────┘                      │ realtime listener
                                                  ▼
                                   ┌────────────────────────────┐
                                   │ Kin Family PWA (child)      │
                                   │ Firebase Hosting            │
                                   └────────────────────────────┘
   (Stretch) Kin for iPhone: Share sheet → Vision OCR → Foundation Models
   via Firebase AI Logic HybridModel → same Firestore + same cloud tasks
```

**Key flows:**

1. **Help me:** `chrome.tabs.captureVisibleTab` produces a PNG (in memory). OCR words and boxes are computed locally, and T1 `screen_triage` (on-device) returns `kind`.
   - If `kind = scam_alert`: show the scam card. A Firestore alert is sent only if paired and allowed.
   - If `kind = how_to` or `error`: redact the text, call T5 `guided_steps` (cloud), match `target_label`s to OCR boxes, and draw arrows on a canvas.
2. **Pop-up guard:** on page load, the content-script prefilter (B7.3) fires. When signals cross the threshold, it sends a text excerpt for T2 `page_scam_check` (on-device). On high risk, the Pause card appears.
3. **Moment-of-action:** the content script detects a sensitive input focus or a download link and gathers arrival context (`document.referrer`, the opener's tab URL from background tracking, first visit to this domain). T4 `action_guard` (on-device) decides, and on high risk the Pause card appears.
4. **Message radar:** a MutationObserver sees new incoming messages. A deterministic prefilter (links, money, OTP and urgency words) selects candidates for T3 `message_check` (on-device), and a badge is added to risky ones.
5. **Verify:** the entity (domain, phone number or brand claim) is sent to T6 `verify_entity` (cloud plus grounding), which returns a verdict card with sources.
6. **Ask my child:** `families/{fid}/requests/{rid}` is written with redacted fields. The child's PWA `onSnapshot` updates, and the reply in `messages` subcollection appears live in the side panel.

**Where AI runs (must verify in Phase 0):** the Chrome Prompt API is exposed to extension *pages*. Run Firebase AI Logic in an **offscreen document**, created with the `WORKERS` and `DOM_PARSER` reasons, so the guard works when the side panel is closed. If the Prompt API or Firebase hybrid doesn't work there, run it in the side panel and require it to be open. Record the choice in `DECISIONS.md`.

## B7. AI task routing table, prompts and schemas

### B7.1 Routing table (implement as `src/ai/tasks.ts`; show it in the README)

| ID | Task | Mode | Input | Output | Leaves device? |
|---|---|---|---|---|---|
| T1 | `screen_triage` | `ONLY_ON_DEVICE` | Screenshot PNG (downscaled to 1280 px wide) + OCR text (≤1,500 tokens) | `ScreenTriage` | **No** |
| T2 | `page_scam_check` | `ONLY_ON_DEVICE` | Page text excerpt (≤1,200 tokens) + prefilter signals | `PageRisk` | **No** |
| T3 | `message_check` | `ONLY_ON_DEVICE` | Message text + sender display name + channel | `MessageRisk` | **No** |
| T4 | `action_guard` | `ONLY_ON_DEVICE` | Form labels, page excerpt, arrival context | `ActionRisk` | **No** |
| T5 | `guided_steps` | `ONLY_IN_CLOUD` + `googleSearch` | Redacted summary, app guess, OS, question, language | `GuidedSteps` | Redacted text only |
| T6 | `verify_entity` | `ONLY_IN_CLOUD` + `googleSearch` | `{type: domain\|phone\|brand, value, claimed_brand}` | `VerifyResult` | That entity only |
| T7 | `localize` | `PREFER_ON_DEVICE` if language ∈ {en,es,ja,de,fr}, else `ONLY_IN_CLOUD` | Short UI or explanation text (already redacted) | `{text}` | Only if the language isn't supported on-device |
| T8 | `report_draft` | `ONLY_IN_CLOUD` | Scenario + redacted facts + country | `ReportDraft` | Redacted facts |
| T9 | `weekly_digest` | `ONLY_IN_CLOUD` (child app) | Last 7 days of redacted request docs | `{summary, topics[], tips[]}` | Already-redacted Firestore data |

**Fallback when device AI is unavailable** (other browsers, low-spec machines, model still downloading):

- T1 to T4 run **deterministic rules** (B7.3) and show the badge "Basic protection (device AI unavailable)".
- T1 offers: "Send a redacted text description to the cloud for help?" After explicit consent, the redacted OCR text goes to T5.
- **Never** send a screenshot or raw messages to the cloud. This is a product promise; enforce it in code with a single `assertRedacted(payload)` guard before every cloud call.

### B7.2 Schemas (TypeScript + zod; JSON Schema generated for `responseConstraint` / `responseSchema`)

```ts
type Scenario = 'tech_support_popup'|'digital_arrest'|'kyc_update'|'job_fee'|'parcel_customs'|'refund_overpayment'|'investment'|'lottery_prize'|'romance'|'family_emergency'|'remote_access'|'other'|'none';

ScreenTriage = { kind: 'scam_alert'|'error'|'how_to'|'unknown', risk: 0-100, scenario: Scenario,
  red_flags: string[≤4], app_guess: string, os_guess: 'windows'|'macos'|'chromeos'|'linux'|'unknown',
  plain_summary: string(≤280, no personal data), suggested_question: string(≤120) }
PageRisk   = { risk: 0-100, scenario: Scenario, red_flags: string[≤4], instruction: string(≤140) }
MessageRisk= { risk: 0-100, scenario: Scenario, red_flags: string[≤3], badge_text: string(≤60) }
ActionRisk = { risk: 0-100, scenario: Scenario, sensitive_action: 'otp'|'card'|'upi'|'bank_transfer'|'gift_card'|'crypto'|'remote_access_download'|'login'|'other',
  why: string(≤160) }
GuidedSteps= { steps: {n:number, instruction:string(≤140), target_label?:string(≤40)}[≤7],
  caution?: string, sources: {title:string,url:string}[≤3] }
VerifyResult={ verdict: 'official'|'suspicious'|'unknown', explanation: string(≤300), sources: {title,url}[≤4] }
ReportDraft = { portal_name:string, portal_url:string, helpline?:string, body:string(≤1200), evidence_checklist:string[] }
```

Keep on-device outputs short. Nano is small, so terse schemas with enums improve reliability.

### B7.3 Deterministic prefilters and rules (`src/guard/rules.ts`)

- **Pop-up signals** (score 0 to 100):
  - page requested fullscreen, or uses `onbeforeunload`, or opens many alerts (+20)
  - text matches `/(virus|infected|hacked|security alert|call (now|immediately)|toll.?free|do not (close|shut down))/i` (+25)
  - a visible phone number plus a brand claim such as "Windows Defender" or "Apple Support" (+25)
  - audio autoplay (+10)
  - domain first seen today (+10)
  - At ≥40, run T2.
- **Sensitive input detection:**
  - `input[autocomplete~="cc-number"]`, `input[name*=card|cvv|otp|upi|ifsc|account]`, `inputmode="numeric"` with maxlength 4 to 8 near the word "OTP"
  - links ending in `.exe|.msi|.dmg|.apk`, or containing "anydesk|teamviewer|quicksupport|rustdesk|ultraviewer"
  - text containing "gift card|crypto|bitcoin|USDT|wallet address"
- **Arrival context:**
  - referrer or opener domain in {`web.whatsapp.com`, `mail.google.com`, `web.telegram.org`, `kin-demo-inbox`}
  - or a link clicked from a message (tracked in background by tabId → sourceUrl)
  - or the domain is not in the user's history set (keep a local hashed set of visited eTLD+1s, built going forward)
  - **Trigger T4 only when sensitive input AND (arrival from message OR new domain).** This keeps false alarms on normal shopping near zero.
- **Message prefilter:** contains a URL, an amount (₹, Rs, $, INR, USD), an OTP, KYC, PAN, Aadhaar, account, "blocked", "suspended", "urgent", "police", "CBI", "customs", "parcel", "job", "work from home", "investment", "profit", or a "+91/+1 unknown sender" marker. Only matching messages go to T3.
- **Risk thresholds** live in Remote Config: `pause_threshold=70`, `badge_threshold=55`, `popup_prefilter=40`.

### B7.4 Prompts (put in `src/ai/prompts/*.ts`, versioned; Remote Config can override `prompt_version`)

**T1 screen_triage (system, on-device):**
> You help an older adult understand what is on their computer screen. You get a screenshot and OCR text. Decide: is this a scam alert (fake virus warnings, "call this number", fake support, demands for payment or remote access), an error message, a how-to situation, or unknown? Never repeat personal data (names, numbers, emails, addresses, amounts) in your output. Write plain_summary as a neutral description of the screen's purpose, for example "WhatsApp chat window with an attachment menu open". Output only JSON matching the schema.

Include **3 few-shot examples** in `initialPrompts`: a fake Windows Defender page leads to `scam_alert` / `tech_support_popup`; a printer offline dialog leads to `error`; the WhatsApp attachment menu leads to `how_to`.

**T2 page_scam_check / T4 action_guard (system, on-device):**
> You protect an older adult from online scams. Given page text and signals, rate scam risk 0 to 100 and name the scenario. High risk means pressure, urgency, secrecy, impersonation of police, banks, utilities or tech companies, requests for OTPs, card details, transfers, gift cards, crypto or remote-access apps, especially when the user arrived from a message. Be conservative: ordinary shopping and banking sites the user chose to visit are low risk. Output JSON only.

**T3 message_check (system, on-device):**
> Classify a chat or email message for scam risk for an older adult in India or elsewhere. Common scams: KYC or electricity disconnection, "digital arrest" by fake police or CBI, parcel or customs, job or task fees, investment groups, lottery, family-emergency requests, refund or overpayment. badge_text must be at most 8 words, kind and specific. JSON only.

**T5 guided_steps (cloud, with googleSearch):**
> You are a patient tech helper for an older adult. You get a redacted description of their screen, the app, their OS and their question, and a target language. Give at most 7 short numbered steps. Each step names the exact on-screen label to click (target_label) when possible, copied exactly as it appears in the screen description. Never suggest installing remote-access software, sharing codes or passwords, or calling numbers shown in pop-ups. If the situation looks like a scam, say so in caution. Use current, official help pages, and cite up to 3 sources. Answer in {language}.

**T6 verify_entity (cloud, with googleSearch):**
> Check whether {type} "{value}" is the official contact or website of "{claimed_brand}". Prefer official domains and government advisories. If you can't confirm, say unknown, never official. Give a short plain-language explanation and sources.

**T8 report_draft:** Write a factual, first-person complaint for {portal}, with no invented facts and placeholders like [date] where unknown. **T9 weekly_digest:** Summarise the topics in plain language for the child, with 2 or 3 teaching tips.

### B7.5 Code sketch (verify names against docs; adapt)

```ts
// src/ai/firebase.ts
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, CustomProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';

export const app = initializeApp(firebaseConfig);
// Extension contexts: set self.FIREBASE_APPCHECK_DEBUG_TOKEN = '<debug token from console>' in dev builds;
// hosted web: ReCaptchaEnterpriseProvider(siteKey).
initializeAppCheck(app, { provider: appCheckProvider(), isTokenAutoRefreshEnabled: true });
export const ai = getAI(app, { backend: new GoogleAIBackend() });

export const triageModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_ON_DEVICE,
  onDeviceParams: {
    createOptions: { expectedInputs: [{ type: 'image' }, { type: 'text' }], initialPrompts: TRIAGE_FEWSHOT },
    promptOptions: { responseConstraint: ScreenTriageJsonSchema },
  },
});
export const stepsModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: { model: rc('cloud_model', 'gemini-3.5-flash-lite'),
    generationConfig: { responseMimeType: 'application/json', responseSchema: GuidedStepsSchema } },
  tools: [{ googleSearch: {} }], // if grounding + JSON schema can't be combined, request JSON in the prompt and parse
});

// src/ai/run.ts — one entry point for every task
export async function runTask<T>(task: TaskId, parts: Part[]): Promise<{ data: T; source: 'ON_DEVICE'|'IN_CLOUD' }> {
  const spec = TASKS[task];
  if (spec.leaves === 'redacted') assertRedacted(parts);
  const res = await spec.model.generateContent(parts);
  const data = spec.schema.parse(JSON.parse(res.response.text()));
  log(task, res.response.inferenceSource);      // dev telemetry only, local
  return { data, source: res.response.inferenceSource };
}
```

## B8. Redaction and privacy design

**Pipeline (`src/privacy/redact.ts`), run before anything leaves the device:**

1. **Regex pass (deterministic):**
   - emails; phone numbers (E.164, Indian 10-digit, with spaces)
   - card numbers (Luhn check); IBAN and Indian account numbers (9 to 18 digits); IFSC
   - PAN (`[A-Z]{5}[0-9]{4}[A-Z]`); Aadhaar (12 digits, optionally spaced 4-4-4); UPI IDs (`\S+@\w+`)
   - OTP-like 4 to 8 digit codes near the word "OTP"; amounts; URLs (keep the eTLD+1, drop the path and query); street addresses (a heuristic)
   - Each match becomes a typed placeholder: `[EMAIL]`, `[PHONE]`, `[CARD]`, `[AADHAAR]`, `[AMOUNT]`, `[LINK:example.com]`.
2. **Names pass:** T1 already produces `plain_summary` without personal data. For other text, an optional on-device call returns person names found in the OCR text, which are then replaced with `[NAME]`.
3. **Guard:** `assertRedacted(payload)` re-runs the regex detectors on the outgoing JSON and throws if anything matches. Unit-test it with 30+ cases.
4. **Transparency:** the "What was sent" panel renders the exact payload. The privacy page explains each task's routing.

**Storage:** screenshots live in memory only and are never persisted. Local history keeps redacted summaries in `chrome.storage.local` with a "Delete all" button. Firestore holds only redacted fields (B9).

## B9. Firebase design

**Project:** the builder's own Firebase project (Spark plan), with Gemini Developer API backend enabled in Firebase AI Logic. Products:

- **Authentication:** Google sign-in for the child PWA. **Anonymous auth** for the extension, upgraded by linking after pairing.
- **Firestore** (Native mode), with this data model:

```
users/{uid}            { role: 'parent'|'child', familyId, language, displayName, trustedPhone? }
families/{fid}         { name, createdBy, memberUids: [uid], parentUids: [uid], childUids: [uid], createdAt }
families/{fid}/invites/{code}   { createdBy, expiresAt }          // 6-digit code, 15-minute expiry
families/{fid}/requests/{rid}   { type: 'help'|'scam_card'|'pause_event'|'message_flag',
                                  scenario, risk, redactedSummary, appGuess, question?, stepsTried?: string[],
                                  language, status: 'open'|'answered'|'resolved', createdBy, createdAt }
families/{fid}/requests/{rid}/messages/{mid}  { fromUid, text, createdAt }
inviteIndex/{code}     { familyId, expiresAt }                     // lets the parent find the family by code
```

- **Security rules (sketch):**
  - `users/{uid}`: read and write only if `request.auth.uid == uid`.
  - `inviteIndex/{code}`: `get` allowed for any signed-in user (no `list`); `create` only by a child; delete by the creator.
  - `families/{fid}`: read if `request.auth.uid in resource.data.memberUids`. Allow an update that **adds exactly the caller's uid** to `memberUids` and `parentUids` when `exists(/databases/$(database)/documents/families/$(fid)/invites/$(request.resource.data.joinCode))` and the invite hasn't expired.
  - `requests` and `messages`: read and create only for members. A field allowlist on create. `redactedSummary` is a string of at most 600 characters.
  - Rules emulator tests are in `firestore.rules.test.ts`.
- **App Check:** the reCAPTCHA Enterprise provider for the hosted PWA; the **debug provider** for extension contexts (a debug token registered in the console; the rules allow this for submissions). Enforce on AI Logic and Firestore.
- **Remote Config keys (with in-code defaults):** `cloud_model`, `prompt_version`, `pause_threshold`, `badge_threshold`, `popup_prefilter`, `scam_playbook_json` (scenario names, example phrases and the country-specific report portals: IN → cybercrime.gov.in + 1930, US → reportfraud.ftc.gov, UK → Action Fraud), `supported_ondevice_languages` (default `["en","es","ja","de","fr"]`), `features_json` (flags for digest, Telegram, iOS).
- **Hosting:** landing page, `/family` PWA, `/demo/*`, `/privacy`. SPA rewrites.
- **No Cloud Functions in MVP.** The child gets realtime updates while the PWA is open, plus `Notification` API alerts when the tab is backgrounded. FCM push is a stretch goal that needs Blaze.

## B10. Repo structure and tech stack

```
askkin/
  LICENSE (Apache-2.0)   README.md   DECISIONS.md   .env.example
  firebase.json  firestore.rules  firestore.indexes.json  remoteconfig.template.json
  packages/shared/        # TS: schemas (zod), prompts, task routing table, redaction, rules, firebase init
  apps/extension/         # Chrome MV3: Vite + @crxjs/vite-plugin + React + TS + Tailwind
    src/background/  src/offscreen/  src/sidepanel/  src/content/{guard,adapters,overlays}/
    manifest.config.ts   # permissions: activeTab, tabs, scripting, storage, sidePanel, offscreen; host_permissions <all_urls>
  apps/web/               # Vite + React + TS + Tailwind; routes: /, /family, /demo/*, /privacy; PWA manifest
  apps/ios/ (stretch)     # SwiftUI app + Share Extension, FirebaseAI via SPM
  scripts/                # seed demo data, generate JSON schemas from zod
  tests/                  # vitest unit tests (redaction, rules, schemas), Playwright smoke for demo pages
```

- **Stack:** TypeScript, React 18, Tailwind, zod, `firebase` (JS SDK ≥ the version with hybrid on Web; recent docs reference v12.5+ and v13), `tesseract.js` v5 (the eng plus hin traineddata bundled locally; CSP `wasm-unsafe-eval`), Vitest, Playwright. Package manager: **pnpm** workspaces.
- **Extension CSP:** MV3 needs `"content_security_policy": {"extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"}` for tesseract WASM. Bundle the tesseract worker and language data inside the extension; no CDN.
- **Commands:**
  - `pnpm i`
  - `pnpm dev:web`
  - `pnpm dev:ext` (load `apps/extension/dist` unpacked)
  - `pnpm test`
  - `pnpm build`
  - `firebase deploy --only hosting,firestore:rules,remoteconfig`
- `.env.example` holds the Firebase web config keys (`VITE_FB_*`), the reCAPTCHA site key and `VITE_APPCHECK_DEBUG` (dev only).

## B11. Demo assets (fictional and safe; host under `/demo`)

All demo pages carry a visible footer: **"AskKin training demo · fictional brand · nothing is collected."** Forms must not submit anywhere. Use no real brand names or logos.

1. `/demo/virus-alert`: a fake "SecureSoft Defender" full-screen warning with a red banner, a fictional toll-free number, beeping (muted by default) and a fullscreen request on click. It must trigger the prefilter and T2.
2. `/demo/kyc-update`: a "Northwind Power" electricity KYC page asking for card details and OTP. Reached from the inbox link. It must trigger T4.
3. `/demo/job-fee`: a "TaskStar Jobs" page requesting a ₹1,499 registration fee via UPI.
4. `/demo/remote-support`: a "QuickFix Support" page with a "Download support tool" link (`helper-tool.exe`, a 0-byte dummy file).
5. `/demo/inbox`: the **Kin Demo Inbox**, a fictional chat and email inbox UI. It shows a scripted feed of 8 messages (4 scam, 4 normal) that appear over time, so the radar can be shown without real WhatsApp branding in the video. Its adapter is the reference adapter.
6. `/demo/help/*`: harmless how-to screens for the help flow, such as a fictional "ChatApp" attachment menu, a printer-offline dialog, and an email "attach file" screen.
7. `tests/fixtures/screens/`: 20 PNGs (10 scam pop-ups, 10 normal dialogs) for the T1 kill test. Generate them from the demo pages.

## B12. Build phases with acceptance criteria

**Phase 0: kill tests (≤2 h; stop and switch to the fallback if these fail)**

- [ ] `LanguageModel.availability()` reports available on the builder's Mac.
- [ ] A Firebase AI Logic hybrid call with `ONLY_ON_DEVICE`, **image input** and a JSON schema works in a plain web page, **and** inside the extension offscreen document or side panel.
- [ ] App Check debug token accepted from the extension context.
- [ ] T1 accuracy: at least 8 of 10 scam screenshots flagged and at least 8 of 10 normal ones not flagged, using the fixture set.
- [ ] tesseract.js inside the extension returns words with boxes for a 1280 px screenshot in under 3 s.
- [ ] A cloud call with `googleSearch` returns grounded JSON (or prompt-JSON) for T5.

**Phase 1: foundations.** Monorepo, shared schemas and task table, Firebase project, Auth, Firestore rules, App Check, Remote Config defaults, Hosting deploy of the landing page. *Accept:* `pnpm build` is green; hosting is live.

**Phase 2: Help me.** Capture, OCR, T1, scam card or help flow, T5, arrows canvas, badges, "What was sent". *Accept:* on `/demo/help/*` the arrows land on the correct labels for 3 screens; `/demo/virus-alert` triggers the scam card offline (DevTools set to offline).

**Phase 3: Scam Shield.** Prefilters, T2 pop-up guard, T4 moment-of-action guard with arrival tracking, Pause card, T3 message radar on `/demo/inbox` (plus WhatsApp Web and Gmail adapters, best effort), T6 Verify. *Accept:* the demo journey "inbox → KYC link → Pause card" works offline; Verify returns sources online; zero Pause cards on 5 normal sites.

**Phase 4: Family loop.** Pairing (QR + code), the Ask Rohan preview and send, the Kin Family PWA inbox and reply, live thread in the side panel, alerts feed. *Accept:* the round trip between two browsers completes in under 3 s.

**Phase 5: polish.** Onboarding with download progress, empty, offline and error states, language routing T7 (Hindi via cloud with a badge), report helper T8, weekly digest T9, accessibility pass, landing page GIF. *Accept:* full demo run without dev tools visible; Lighthouse accessibility ≥ 90 on the PWA.

**Phase 6 (stretch): iOS parent app.** Share Extension accepts images and text. Vision `VNRecognizeTextRequest` runs OCR. FirebaseAI hybrid (Foundation Models primary, cloud secondary; verify the API, documented as `HybridModel(primary:secondary:)`) runs the T1/T3 equivalents on text, then the same Firestore writes. *Accept:* the iPhone Simulator flags a scam message and Rohan's PWA receives the alert.

**Phase 7: ship.** README, architecture diagram, video, Devpost text, tag `v1.0-submission`, and the Stage One checklist (A10).

## B13. Judging optimisation checklist

**Technological Implementation:**

- [ ] The routing table (B7.1) is in the README *and* in `packages/shared/src/ai/tasks.ts`.
- [ ] At least 3 distinct inference modes are used, with a written reason for each.
- [ ] `inferenceSource` badges are visible in every result in the video.
- [ ] The `assertRedacted` guard and its unit tests exist and are linked in the README.
- [ ] Graceful degradation is demonstrated: a non-Nano browser shows "Basic protection", with a consent prompt for cloud help.
- [ ] Remote Config changes a threshold live during the video (optional 5-second beat).

**Design:**

- [ ] Onboarding with a model-download progress bar.
- [ ] Offline state ("Offline: Scam Shield still on").
- [ ] Elder-friendly type and contrast, and read-aloud.
- [ ] One continuous story in the video.

**Potential Impact:**

- [ ] The first 15 seconds of the video: the "family IT department" line plus the 324% or $2.1B statistic.
- [ ] The India angle: the ₹19,813 crore figure and WhatsApp as the most misused platform.
- [ ] A clear "who pays today": parents lose money; children lose time and peace of mind.

**Quality of the Idea:**

- [ ] Say explicitly: "Remote-access apps are how scammers get in. AskKin helps without ever seeing the screen."
- [ ] Show expert edge cases: scam pages that block the keyboard (the guard works from the extension); a false-alarm rule (only arrival-from-message + sensitive input); no screenshots in the cloud, ever.

## B14. 3-minute video script

| Time | Shot | Voice-over (English; Hindi UI moments subtitled) |
|---|---|---|
| 0:00–0:12 | Phone ringing: "Mum calling" for the 4th time this week | "Every one of us is our family's IT department. And our parents are 324% more likely to lose money to tech-support scams." |
| 0:12–0:20 | Logo; three promises on screen | "AskKin helps your parents with any screen and stops scams at the exact moment they strike, and their screen never leaves their device." |
| 0:20–0:45 | Wi-Fi off. `/demo/virus-alert` goes full screen. Pause card appears; badge "On this device" | "Gemini Nano, running inside Chrome through Firebase AI Logic, spots the fake alert even offline." |
| 0:45–1:15 | Kin Demo Inbox: a KYC message gets a badge; clicking it opens a card form; Pause card with three questions and Call Rohan | "Scams win in one moment: the OTP, the card, the 'support app'. AskKin pauses Asha right there." |
| 1:15–1:30 | Tap Verify (online); grounded verdict with sources; badge "Cloud · redacted"; "What was sent" shows only the domain | "Only the link is checked in the cloud, with Google Search grounding. Never her chats." |
| 1:30–2:00 | Help me on a ChatApp attachment screen; arrows appear; switch the language to Hindi | "Stuck? One click. The screen is read on her device; only a redacted summary goes to Gemini for steps. Hindi answers come from the cloud, because Nano doesn't speak Hindi yet." |
| 2:00–2:20 | Still stuck, so Ask Rohan; his phone (PWA) shows the request; he replies; the reply appears for Asha | "Rohan gets a short, private summary, not her screen." |
| 2:20–2:40 | (If done) iPhone: a screenshot shared to Kin; Foundation Models flags a scam | "Same protection on iPhone, with Apple's on-device model through the same Firebase SDK." |
| 2:40–2:55 | Architecture diagram plus the routing table | "Nine tasks, four routing modes, App Check, Remote Config, Firestore." |
| 2:55–3:00 | Close card | "AskKin. Help without the screen share." |

Record at 1080p. Hide dev tools and bookmarks bar. Use the Chrome profile without personal data. Add English captions.

## B15. README and Devpost templates

**README outline:**

1. Title, one-liner, and links to the hosted app and video.
2. Problem (3 statistics with sources).
3. What it does (GIF).
4. **How Firebase AI Logic hybrid is used**: the routing table, the reason for each mode, and links to `tasks.ts` and `run.ts`.
5. Architecture diagram.
6. Privacy design: the redaction pipeline and the "never leaves the device" list.
7. Firebase products and their jobs.
8. **Judging criteria map**: four short sections with file links.
9. Setup: prerequisites (Chrome version, `chrome://on-device-internals`, 22 GB free); env vars; `pnpm` commands; loading the unpacked extension; App Check debug token.
10. Testing instructions for judges: demo URLs and a 2-minute walkthrough.
11. Limitations and roadmap.
12. Disclosures: AI coding assistant (Claude Code), libraries.
13. License.

**Devpost description:** *Inspiration* (the family IT story) · *What it does* · *How we built it* (hybrid routing table, Firebase products) · *Challenges* (offscreen AI host, OCR-to-arrow matching, false-alarm control) · *Accomplishments* · *What we learned* · *What's next* (Android with Gemini Nano 4, a family plan, bank partnerships). Include the value proposition sentence and the "how Firebase AI Logic is used" paragraph near the top.

## B16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Prompt API unavailable in the offscreen document | Fall back to running in the side panel; guard features work while the panel is open; document it |
| Nano misclassifies | Deterministic prefilters plus conservative thresholds; Remote Config tuning; the "Verify" escape hatch |
| False Pause cards annoy users | Trigger only on sensitive input AND (arrival from a message OR a new domain); user allowlist |
| WhatsApp Web or Gmail markup changes | The Kin Demo Inbox is the reference for the video; real adapters are best effort and read-only |
| Wrong help steps | Grounding, short steps, an "Ask Rohan" fallback, never suggesting remote tools or calling pop-up numbers |
| Judges can't run Nano | The video shows everything; the hosted demo pages work with cloud fallback; test instructions included |
| No Blaze plan, so no FCM push | Realtime in-app updates plus the Notification API; push listed as roadmap |
| Third-party trademarks in the video | Use the Kin Demo Inbox and fictional brands; avoid real logos |
| iOS not possible | Ship Web (extension + PWA); mention iOS in the roadmap; the category remains Web/Chrome |

## B17. Decisions already made (don't re-litigate)

- Name **AskKin**. The parent extension is **Kin Guard**, the child app is **Kin Family**, and the iOS app is **Kin for iPhone**.
- Help me plus Scam Shield form **one extension**, not two products.
- Screenshots and messages **never** go to the cloud. Only redacted text, or a single entity for Verify.
- MVP uses **no Cloud Functions**. Devpost category: **Web/Chrome**.
- Demo pages use **fictional brands only**.
- Build order: B12 phases; iOS only after Phase 5 is demo-ready.
