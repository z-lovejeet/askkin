# DECISIONS.md

Every deviation from `SPEC.md`, and every API fact verified against the official docs or the SDK source. Newest at the bottom of each section.

## Verified SDK facts (firebase JS SDK 13.4.0, `@firebase/ai`)

Sources: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started, `/configuration-options`, `/generate-structured-output`, and `node_modules/@firebase/ai/dist/ai-public.d.ts` + `dist/esm/index.esm.js`.

| Spec says | Reality (docs + SDK source) | What we do |
|---|---|---|
| `InferenceMode.PREFER_ON_DEVICE` etc. | Correct. Values are lowercase strings: `prefer_on_device`, `only_on_device`, `prefer_in_cloud`, `only_in_cloud` | Import the `InferenceMode` const, never hard-code strings |
| `response.inferenceSource` is `ON_DEVICE` / `IN_CLOUD` | Property path correct (`result.response.inferenceSource`), but the **values are `"on_device"` / `"in_cloud"`** (`InferenceSource` const) | Compare against `InferenceSource.ON_DEVICE` / `.IN_CLOUD` |
| `onDeviceParams.createOptions` + `promptOptions.responseConstraint` | Correct: `OnDeviceParams { createOptions?: LanguageModelCreateOptions; promptOptions?: { responseConstraint?: object } }` | As spec |
| `initializeDeviceModel(progress => …)` | It is an **instance method**: `model.initializeDeviceModel(onDownloadProgress?: (0..1) => void): Promise<void>`. Must be called on/after a user gesture or it errors when a download is needed | Onboarding button calls it on the T1 model |
| `tools: [{ googleSearch: {} }]` at the top level of a hybrid model | When `mode` is set, top-level keys other than `mode`/`onDeviceParams`/`inCloudParams` are **ignored with a warning**. `inCloudParams` is a full `ModelParams` | Put `tools`, `generationConfig`, `systemInstruction` **inside `inCloudParams`** |
| Default cloud model `gemini-3.5-flash-lite` | Correct (`DEFAULT_HYBRID_IN_CLOUD_MODEL`, SDK ≥ 13.0.0). Stable on the models page | Default stays; Remote Config `cloud_model` can override |
| On-device image input | Only `image/png` and `image/jpeg` inline data (`SUPPORTED_MIME_TYPES`); the SDK converts base64 → `ImageBitmap` | Send PNG/JPEG only |
| Chrome requirement | Docs: Chrome Desktop 139+; may need `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` for image input | Builder runs Chrome 158 (see Phase 0 results) |

### SDK quirk that matters for privacy (important)

In `getGenerativeModel`, the SDK only builds a `ChromeAdapter` if `globalThis.LanguageModel` exists. **If it doesn't, `generateContent` goes straight to the cloud, even with `mode: ONLY_ON_DEVICE`** (`callCloudOrDevice` → `if (!chromeAdapter) return inCloudCall()`). So `ONLY_ON_DEVICE` alone is not a privacy guarantee in browsers without the Prompt API.

**Decision:** every private task (T1–T4) runs a pre-flight `assertOnDeviceReady()` (API present and `availability() === 'available'`) before calling the model. It also asserts `inferenceSource === InferenceSource.ON_DEVICE` afterwards. If the pre-flight fails, the task uses the deterministic rules (A9 rule 2) and never calls the model.

### App Check in extension contexts

`initializeAppCheck` always calls `provider.initialize()`. For the reCAPTCHA providers, that injects a remote script, which MV3's extension CSP blocks. **Decision:** extension pages use `CustomProvider` (its `initialize()` does nothing) and set `self.FIREBASE_APPCHECK_DEBUG_TOKEN` from the gitignored `.env` at build time. In debug mode, the SDK exchanges the registered debug token instead of calling the provider. The hosted web app uses the reCAPTCHA provider.

## Deviations from SPEC.md

| # | Spec | Change | Why |
|---|---|---|---|
| D1 | T1 few-shots in `initialPrompts` | Few-shots are **text-only** (OCR excerpt → JSON). The real screenshot is sent only in the user turn | Three extra images would use a large share of the 9,216-token on-device budget and slow every new session |
| D2 | tesseract.js v5 | **tesseract.js 7.0.0** with bundled `eng` LSTM `4.0.0_best_int` traineddata | Current stable; same API for words and boxes (`recognize(img, {}, { blocks: true })`) |
| D3 | Schemas as in B7.2 | Every on-device string field gets an explicit **`maxLength`** in the JSON schema passed to `responseConstraint` (not only in zod) | Phase 0: without `maxLength`, Nano hung for more than 90 s on one fixture (runaway generation). With it, all 20 finished in 5–8 s |
| D4 | `runTask` calls `model.generateContent` directly | On-device calls are **serialised per model instance**, and each call gets a fresh `AbortSignal.timeout()` by mutating the `promptOptions` object passed to the SDK | The SDK keeps one session per `ChromeAdapter` and `createSession()` destroys the previous one, so concurrent calls on one model kill each other. The SDK passes `promptOptions` by reference to `session.prompt()`, which accepts `signal` |
| D5 | – | T1 latency is **5.3–7.9 s** per call (avg 6.6 s) on the M4 Air, because the SDK creates a new session per call and re-reads the system prompt + few-shots. The UI shows a "Reading your screen on this computer…" progress state. T2–T4 use shorter prompts | Measured in Phase 0 |
| D6 | T5/T6 use `googleSearch` grounding on the Spark plan | **Accepted (builder: no paid plan, ₹0):** `runTask` tries grounding and, on 429/quota error, falls back to the same task **without tools**. Sources then come from a curated official-link table in Remote Config (`scam_playbook_json`), never from model text. T6 never returns `official` unless the domain/number matches the curated allowlist. If the builder enables Blaze, grounding works with no code change | Phase 0: grounding returns 429 on every model on Spark; ungrounded cloud JSON works; ungrounded model-cited URLs are invented |
| D7 | – | **Storage:** the repo lives on the builder's external SSD at `/Volumes/Seagate/BuildHybridAI/Askkin`; the pnpm store (`/Volumes/Seagate/.pnpm-store`) and Firebase emulator downloads (`~/.cache/firebase/emulators` → SSD) too. The internal disk has ~28 GB free and Chrome's Nano model needs ~22 GB headroom | Builder request |
| D8 | Use the Devpost `@gcplab.me` credits project for grounding | **Rejected**: that project is deleted around Dec 1, before judging (Dec 10–16). The video must match what judges can run | A2, A8 |
| D9 | B9: the child creates the invite; the parent finds the family by code | **Reversed to match the UX in B5.2/B5.4**: the parent's extension creates the family and shows the QR + 6-digit code (15-min expiry); the child enters/scans it and joins by adding exactly their own uid. Enforced in `firestore.rules`, 24 emulator tests | B5 (the video flow) and B9 contradicted each other; B5 is what the user sees |
| D10 | – | **Two AI hosts in the extension:** the offscreen document runs the always-on guard (T2–T4); the side panel runs the user-initiated flows (onboarding download via `initializeDeviceModel`, T1/T5/T6) because Chrome requires a user gesture for the model download and the screenshot lives there. Both use the same `runTask` and routing table | A user gesture can't be forwarded to the offscreen document |
| D11 | Grounded calls with `responseSchema` | Grounded attempts request JSON **in the prompt** (no `responseSchema`); ungrounded attempts use `responseSchema`. Model-cited `sources` are dropped from ungrounded answers; the UI shows curated sources instead | Could not verify tools + responseSchema on Spark (429); prompt-JSON is the spec's documented fallback |
| D12 | T5 input = "redacted summary, app guess, OS, question" | T1 also returns **`ui_labels`** (≤12 clickable labels copied from the screen, never names or message text). T5 sees only those labels + Nano's neutral summary, **not raw OCR**, so chat contents never reach the cloud; arrows match T5's `target_label` back to local OCR boxes (`vision/match.ts`, fuzzy) | Privacy: redaction regexes can't catch people's names in OCR text |
| D13 | – | The side panel keeps one `LanguageModel` session open while it is open, to keep Gemini Nano loaded (a cold first call took ~20 s in Phase 0; warm calls 6–9 s). Arrows are drawn as an SVG overlay on the in-memory screenshot (`blob:` URL), never on the live page | UX; screenshot stays local |
| D14 | /demo/remote-support links a 0-byte helper-tool.exe | No file is hosted (Spark Hosting rejects executables, even empty ones). The link still ends in `.exe`, so the download guard triggers on click; if continued, the SPA page loads instead | Firebase Hosting Spark restriction |
| D15 | T4 risk used as-is | When the user did NOT arrive from a message (first visit only), T4's risk is discounted by 15 and the prompt says a first visit alone is normal. Pop-up Pause cards use fixed plain wording; model text only appears as red flags | Phase 3 check: a normal first-visit checkout scored 65 (pause line 70); B16 says false Pause cards are the top UX risk |
| D16 | B5.2 #7 "Also share a blurred screenshot" toggle (off by default) | **Removed.** Nothing image-like is ever sent to family; the request has redacted text fields only (and the Firestore field allowlist rejects anything else) | B17 "Screenshots never go to the cloud"; NOT DOING "storing screenshots in the cloud" |
| D17 | B9 family doc fields | Added optional `names` map (uid → display name ≤40) so the parent sees "Connected with Rohan ✓". Rules: each member may set only their own key (2 new emulator tests, 26 total) | The parent cannot read the child's `users/{uid}` (owner-only, may hold PII) |
| D18 | – | Web builds pass Firebase env vars **individually** and allow the App Check debug token only in dev; `scripts/check-no-secrets.mjs` fails the web build if the token appears in `apps/web/dist` (it caught one leak during Phase 4) | Referencing `import.meta.env` as an object inlines every VITE_ value into the bundle |
| D19 | App Check on the hosted web app via reCAPTCHA Enterprise (A9.6) | The site key was created in the reCAPTCHA admin console (now a Google Cloud key) and registered under **Fraud Defense (formerly reCAPTCHA Enterprise)**; the Classic reCAPTCHA provider is deprecated in the console. Web uses `ReCaptchaEnterpriseProvider` when `VITE_RECAPTCHA_ENTERPRISE=true`; the extension keeps the debug provider (MV3 can't load remote scripts) | Console deprecation notice for reCAPTCHA Classic |
