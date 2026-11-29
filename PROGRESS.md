# PROGRESS.md

Resume point for any fresh session. Source of truth for scope: `SPEC.md`. Deviations: `DECISIONS.md`.

**Deadline:** Tue Dec 1, 03:30 AM IST (hard). **Feature freeze:** Mon Nov 30, 8:00 PM IST.

## Status

| Phase | State |
|---|---|
| 0 Kill tests | **Done** – 5/6 pass; grounding blocked on Spark (awaiting builder decision) |
| 1 Foundations | **Done** (Sun Nov 29, 22:45 IST). Hosting live: https://askkin.web.app |
| 2 Help me | **Code complete**, pipeline verified on 3 demo screens (see below); in-extension check by builder pending |
| 3 Scam Shield | **Code complete**, logic verified (see below); in-extension journey check by builder pending |
| 4 Family loop | **Code complete**; round trip measured **~150 ms** each way on real Firestore (`pnpm test:e2e`); UI pairing check by builder pending |
| 5 Polish (MUST parts only) | **Code complete**: onboarding (language → Nano download progress → family), Settings (trusted phone → Call button), offline banner; Lighthouse a11y 100 on `/`, `/family/`, `/privacy`, `/demo/inbox` and the onboarding page. Hosted App Check verified: reCAPTCHA Enterprise (Fraud Defense) token issued on askkin.web.app (Kin Family footer shows "Protected by Firebase App Check ✓") |
| 7 Ship | README + LICENSE done; **public repo** https://github.com/z-lovejeet/askkin (Apache-2.0 detected). Devpost text in `docs/DEVPOST.md`, video shot list in `docs/VIDEO.md`, judge zip via `scripts/build-judge-zip.sh` (→ `/Volumes/Seagate/BuildHybridAI/askkin-kin-guard-v1.0.zip`, judging-only debug token from gitignored `.env.judge`). Remaining: builder registers judge token, records video, uploads zip privately, video link in README, tag `v1.0-submission`, A10 checklist |

## Phase 0 kill tests

| # | Test | Result |
|---|---|---|
| 1 | `LanguageModel.availability()` on builder's Mac | **PASS**: was `downloadable`; download triggered by a click, now `available` (text and image+text). Hindi: `unavailable` (confirms cloud routing for hi) |
| 2 | Hybrid ONLY_ON_DEVICE + image + JSON, web page and extension offscreen/side panel | **Web: PASS** (`inferenceSource: on_device`, valid JSON). **Extension offscreen document: PASS** (`on_device`, scam risk 95 / printer risk 3, 5.7–6.8 s). `LanguageModel` is also exposed in the extension service worker |
| 3 | App Check debug token accepted from extension context | **PASS** (offscreen doc: token exchanged in 0.7 s; AI Logic already enforces App Check: unregistered token → 401) |
| 4 | T1 accuracy ≥8/10 scam flagged, ≥8/10 normal clean | **PASS: 10/10 scam flagged, 10/10 normal clean** (normal risk 2–15). Synthetic fixtures; real-world accuracy will be lower |
| 5 | tesseract.js in extension: words + boxes for 1280 px in < 3 s | **Web: PASS** (init 0.2 s, 0.2–1.6 s per 1280×800 screen, words with bboxes). **Extension offscreen: PASS** (init 45 ms, 168–322 ms per screen, 47 words with boxes) |
| 6 | Cloud call with googleSearch returns grounded JSON (or prompt-JSON) for T5 | **FAIL for grounding**: every model + `googleSearch` → 429 "check your plan and billing" on the Spark project. **Cloud JSON without grounding PASSES** (`gemini-3.5-flash-lite`, responseSchema, 1.5 s, `in_cloud`). Larger models (3.8-flash, 4-*) time out or 429 on free tier. Ungrounded sources are hallucinated → must not be shown. Decision pending (see DECISIONS D6) |

## SHOULD items (after all MUSTs)

- #12 Language routing: fixed UI strings in code (6 languages); T7 translates dynamic red flags. Verified: es/fr/ja/de **on device**, hi **in cloud** (redacted payload shown in "What was sent").
- #13 Report helper (T8) in the side panel scam card: portal + helpline (IN 1930) + copyable draft. Verified in cloud.
- #14 Weekly digest (T9) in Kin Family. Verified in cloud (summary + 3 teaching tips). Remote Config `features_json.digest=true`.
- #15 Call Rohan: trusted phone in Settings → Pause card `tel:` button (done in Phase 5).

## Phase 4 (Family loop)

- Shared: `packages/shared/src/family/family.ts` (createFamily, createInvite, joinFamily, sendRequest with assertRedacted, messages, watchers).
- Extension: Connect (anonymous auth, QR + 6-digit code, live "Connected with Rohan ✓"), Ask family preview → send → live thread, family inbox; Scam Shield pause/badge events relayed by the offscreen host (scenario line only, throttled 10 min).
- Kin Family PWA (`apps/web/src/family/main.tsx`): Google sign-in, pair (code auto-filled from QR `?code=`), Help / Scam alerts tabs, detail with quick replies, mark resolved, Notification API when backgrounded.
- `pnpm test:e2e`: two independent clients pair with a real code; parent→child 151–154 ms, child→parent 147–170 ms (PASS < 3 s).

## Phase 3 (Scam Shield)

- Content scripts: `apps/extension/src/content/index.ts` (pop-up guard, moment-of-action guard, risky downloads, message radar), `main-world.ts` (takeover signals), `overlay/pause.ts` (Pause card), `overlay/badge.ts`, `adapters/` (Kin Demo Inbox reference; WhatsApp Web + Gmail best effort). Firebase-free per-page bundle (~26 KB) via `@askkin/shared/content`.
- Background tracks arrival (opener tab, clicked message links, hashed first-visit domains) and routes guard ops to the offscreen host; `packages/shared/src/guard/scamShield.ts` runs T2/T3/T4/T6 with rules fallback (also on cold-start timeouts).
- Verify: allowlist-only "official", lookalike-domain flags, one entity to the cloud (`guard/verify.ts`, 8 tests).
- Logic check (`runShield()` in `spikes/phase0/pipeline.html`): 4/4 scam messages badged, 0 false; virus page 95; KYC-from-message 95; normal first-visit checkout 50 (< 70); Verify scam domain → suspicious (cloud); cybercrime.gov.in → official (allowlist).
- Site service worker caches demo pages so the inbox → KYC journey works offline after one online visit.

## Phase 2 (Help me)

- Side panel flow: `apps/extension/src/sidepanel/help/useHelpFlow.ts` (capture → OCR → T1 on device → scam card | T5 cloud → arrows), views in `HelpViews.tsx`. Source badge on every result opens "What was sent".
- No Nano → `basicTriage` rules + explicit consent before redacted text goes to the cloud.
- Demo pages: `/demo/help/chatapp`, `/demo/help/printer`, `/demo/help/email`, `/demo/virus-alert`.
- Pipeline check (`spikes/phase0/pipeline.html`, same shared code): T1 `on_device` (6–20 s), T5 `in_cloud` (2–3 s, ungrounded on Spark). Arrows matched: ChatApp → Document / Photos & Videos / Camera; Printer → Troubleshoot; Mail → To. Virus alert → `scam_alert` risk 98 on device. Images in `docs/evidence/arrows-*.png`.
- Known misses: OCR didn't box "Printer settings" and the "Type a message" placeholder (no arrow drawn; the step still says "Look for …").

## Phase 1 (foundations)

Repo lives on the external SSD: `/Volumes/Seagate/BuildHybridAI/Askkin` (D7). pnpm workspaces:

- `packages/shared`: zod schemas (`ai/schemas.ts`), **routing table** (`ai/tasks.ts`), `runTask` (`ai/run.ts`), prompts, redaction + guard (`privacy/redact.ts`), Remote Config defaults (`config/defaults.ts`), Firebase bootstrap (`firebase/init.ts`).
- `apps/extension`: Chrome MV3 (Vite + CRXJS + React + Tailwind). Background SW, offscreen AI host, side panel shell. Loads from `apps/extension/dist`.
- `apps/web`: landing `/`, `/privacy` (renders the routing table from code), `/demo`, `/family` PWA shell.
- `firestore.rules` + `tests/rules/` (24 emulator tests), `remoteconfig.template.json` (generated by `scripts/gen-remoteconfig.mjs`).

| Check | Result |
|---|---|
| `pnpm test` (unit) | 55/55 pass (47 redaction, 8 routing invariants) |
| `pnpm test:rules` (emulator) | 24/24 pass |
| `pnpm build` (shared typecheck, extension, web) | green |
| Firestore DB (asia-south1) / Auth (Anonymous + Google) | created by builder |
| Deploy: rules, indexes, Remote Config (8 params), Hosting | live; `/`, `/privacy`, `/demo`, `/family/` all 200 |

Commands: `pnpm i` · `pnpm test` · `pnpm test:rules` · `pnpm build` · `pnpm dev:web` · `pnpm --filter @askkin/extension build` then Load unpacked `apps/extension/dist` in the SSD Chrome (`scripts/chrome-askkin.sh`).

## How to run the Phase 0 harness

```bash
cd spikes/phase0 && pnpm i && node copy-assets.mjs
pnpm report            # terminal 1: result sink on :5199 (writes spikes/phase0/results/*.json)
pnpm dev               # terminal 2: plain web page at http://localhost:5173/web.html
pnpm build:ext         # then chrome://extensions → Developer mode → Load unpacked → spikes/phase0/dist-ext
```

Fixtures: `node tests/fixtures/screens-src/gen.mjs` re-renders the 20 PNGs into `tests/fixtures/screens/`.

## Environment (verified)

- macOS 27.2.1, Chrome 158.0.8127.88, Node 24.11.1, pnpm 10.34.4, firebase-tools 15.10.0 (logged in with the builder's personal Gmail), 32 GB free on the data volume.
- `.env` (gitignored) holds the Firebase web config and the App Check debug token. `.env.example` is committed.

## Known issues

- T1 on-device latency is 5–8 s per call (see DECISIONS D5).
- Fixture set is synthetic and clean; expect lower accuracy on real-world pop-ups.
