# PROGRESS.md

Resume point for any fresh session. Source of truth for scope: `SPEC.md`. Deviations: `DECISIONS.md`.

**Deadline:** Tue Dec 1, 03:30 AM IST (hard). **Feature freeze:** Mon Nov 30, 8:00 PM IST.

## Status

| Phase | State |
|---|---|
| 0 Kill tests | **Done** – 5/6 pass; grounding blocked on Spark (awaiting builder decision) |
| 1 Foundations | Not started (waits for go-ahead after Phase 0) |
| 2 Help me | – |
| 3 Scam Shield | – |
| 4 Family loop | – |
| 5 Polish (MUST parts only) | – |
| 7 Ship | – |

## Phase 0 kill tests

| # | Test | Result |
|---|---|---|
| 1 | `LanguageModel.availability()` on builder's Mac | **PASS**: was `downloadable`; download triggered by a click, now `available` (text and image+text). Hindi: `unavailable` (confirms cloud routing for hi) |
| 2 | Hybrid ONLY_ON_DEVICE + image + JSON, web page and extension offscreen/side panel | **Web: PASS** (`inferenceSource: on_device`, valid JSON). **Extension offscreen document: PASS** (`on_device`, scam risk 95 / printer risk 3, 5.7–6.8 s). `LanguageModel` is also exposed in the extension service worker |
| 3 | App Check debug token accepted from extension context | **PASS** (offscreen doc: token exchanged in 0.7 s; AI Logic already enforces App Check: unregistered token → 401) |
| 4 | T1 accuracy ≥8/10 scam flagged, ≥8/10 normal clean | **PASS: 10/10 scam flagged, 10/10 normal clean** (normal risk 2–15). Synthetic fixtures; real-world accuracy will be lower |
| 5 | tesseract.js in extension: words + boxes for 1280 px in < 3 s | **Web: PASS** (init 0.2 s, 0.2–1.6 s per 1280×800 screen, words with bboxes). **Extension offscreen: PASS** (init 45 ms, 168–322 ms per screen, 47 words with boxes) |
| 6 | Cloud call with googleSearch returns grounded JSON (or prompt-JSON) for T5 | **FAIL for grounding**: every model + `googleSearch` → 429 "check your plan and billing" on the Spark project. **Cloud JSON without grounding PASSES** (`gemini-3.5-flash-lite`, responseSchema, 1.5 s, `in_cloud`). Larger models (3.8-flash, 4-*) time out or 429 on free tier. Ungrounded sources are hallucinated → must not be shown. Decision pending (see DECISIONS D6) |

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
