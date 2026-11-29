# 3-minute video: shot list and script

Target length 2:50 (only the first 3:00 is judged). Record at 1080p in the **SSD Chrome** (`scripts/chrome-askkin.sh`): a clean profile, no personal data, bookmarks bar hidden (Cmd+Shift+B), DevTools closed. Every brand on screen is fictional. Don't show real WhatsApp/Gmail.

## Before you record (10 min)

1. Kin Guard is loaded and **↻ reloaded**. Onboarding is done, the language is English, and Settings has trusted person **Rohan** with a fictional number (+91 00000 00000).
2. Kin Guard is paired with Kin Family. Open `https://askkin.web.app/family` in a **second window on the right** (or on your phone with a screen mirror), signed in as "Rohan".
3. Open each demo page once **while online**, so the site caches them for the offline shot: `/demo/virus-alert`, `/demo/inbox`, `/demo/kyc-update`, `/demo/help/chatapp`.
4. Warm up Nano: press **Help me** once on any page and close the result.
5. Optional live Remote Config beat: in the Firebase console, open **Remote Config → `pause_threshold`** (70), ready to change.

## Shots

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:12 | Phone screen: "Mum calling…" (a fake call screen or a hand holding a phone); text overlay **"324% more likely"** | "Every one of us is our family's IT department. And our parents are 324% more likely to lose money to tech-support scams." |
| 0:12–0:20 | askkin.web.app hero (the Pause card mock) and the three promises | "AskKin helps your parents with any screen, and stops scams at the exact moment they strike. Their screen never leaves their device." |
| 0:20–0:42 | **Turn Wi-Fi off** (show the menu-bar icon). Open `/demo/virus-alert`. The Pause card appears instantly; zoom on **🛡 On this device** | "Wi-Fi is off. A fake virus alert takes over the screen. Gemini Nano, running inside Chrome through Firebase AI Logic, spots it on the laptop, even offline. No screenshot, no server." |
| 0:42–1:10 | Still offline: `/demo/inbox`. Scam messages get red pills; hover one. Click the **Northwind** link, then click **Card number**. The Pause card shows "You arrived here from a message", the three questions and **Call Rohan** | "Scams win in one moment: the OTP, the card, the support app. Kin Guard noticed she came from a message, so the moment she taps the card field, it pauses her and offers to call Rohan." |
| 1:10–1:25 | **Wi-Fi on.** Click **Verify this site** and get "Looks suspicious". Tap the badge to open "What was sent", showing only the domain | "Online, Verify checks just this one address in the cloud. That's all that leaves: never her chats." |
| 1:25–1:55 | `/demo/help/chatapp`. Open the side panel, press **Help me**. The progress steps show (device, device, device, cloud). Arrows land on **Photos & Videos**. Tap **☁ Cloud · redacted** to show the payload (summary, button labels, question) | "Stuck? One click. The screen is read on her laptop. Only a short, redacted summary goes to Gemini for steps, and the arrows are drawn on her own screenshot." |
| 1:55–2:05 | Settings → language **हिंदी**. Re-open `/demo/virus-alert`: the Pause card is in Hindi, with the "Translated: cloud · redacted" badge | "Hindi answers come from the cloud, because Nano doesn't speak Hindi yet. The routing is per task and per language." |
| 2:05–2:30 | Back to English, ChatApp steps → **Still stuck? Ask Rohan** → preview → **Send**. The Kin Family window on the right updates at once. Rohan taps **Calling you now**, and it appears in Mum's side panel | "Still stuck? She asks Rohan. He gets a short, private summary, not her screen, and his reply is back in under a second." |
| 2:30–2:45 | README routing table (GitHub), with a quick flash of `tasks.ts` | "Nine AI tasks, four routing modes, a redaction guard on every cloud call. App Check, Auth, Firestore and Remote Config each do a real job." |
| 2:45–2:52 | (Optional) Remote Config: `pause_threshold` 70 → 60, Publish | "Thresholds are tuned live with Remote Config." |
| 2:52–3:00 | Close card: logo + **"AskKin. Help without the screen share."** + askkin.web.app | "AskKin. Help without the screen share." |

## After recording

- Add English captions (YouTube auto-captions are fine; fix the Hindi line).
- Upload to YouTube as **Public**, then paste the link into README.md ("Demo video") and the Devpost form.
- Keep the raw recordings on the SSD.
