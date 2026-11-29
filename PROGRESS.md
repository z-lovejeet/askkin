# PROGRESS.md

Resume point for any fresh session. Source of truth for scope: `SPEC.md`. Deviations: `DECISIONS.md`.

**Deadline:** Tue Dec 1, 03:30 AM IST (hard). **Feature freeze:** Mon Nov 30, 8:00 PM IST.

## Status

| Phase | State |
|---|---|
| 0 Kill tests | **In progress** (started Sun Nov 29, 17:15 IST) |
| 1 Foundations | Not started (waits for go-ahead after Phase 0) |
| 2 Help me | – |
| 3 Scam Shield | – |
| 4 Family loop | – |
| 5 Polish (MUST parts only) | – |
| 7 Ship | – |

## Phase 0 kill tests

| # | Test | Result |
|---|---|---|
| 1 | `LanguageModel.availability()` on builder's Mac | `downloadable` → download triggered (in progress) |
| 2 | Hybrid ONLY_ON_DEVICE + image + JSON, web page and extension offscreen/side panel | pending |
| 3 | App Check debug token accepted from extension context | pending (needs Firebase project) |
| 4 | T1 accuracy ≥8/10 scam flagged, ≥8/10 normal clean | pending |
| 5 | tesseract.js in extension: words + boxes for 1280 px in < 3 s | pending |
| 6 | Cloud call with googleSearch returns grounded JSON (or prompt-JSON) for T5 | pending (needs Firebase project) |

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

- none yet
