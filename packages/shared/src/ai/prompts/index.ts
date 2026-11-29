// Versioned prompts (SPEC B7.4). Remote Config `prompt_version` selects the version; v1 ships in code.
export const PROMPT_VERSION = 'v1';

export const T1_SCREEN_TRIAGE = `You help an older adult understand what is on their computer screen. You get a screenshot and OCR text. Decide: is this a scam alert (fake virus warnings, "call this number", fake support, demands for payment or remote access), an error message, a how-to situation, or unknown? Never repeat personal data (names, numbers, emails, addresses, amounts) in your output. Write plain_summary as a neutral description of the screen's purpose, for example "Chat window with an attachment menu open". In ui_labels list up to 12 clickable labels (buttons, menu items, tabs, links) copied exactly as written on the screen; never include people's names, message text or numbers. Output only JSON matching the schema.`;

export const T2_T4_SCAM_GUARD = `You protect an older adult from online scams. Given page text and signals, rate scam risk 0 to 100 and name the scenario. High risk means pressure, urgency, secrecy, impersonation of police, banks, utilities or tech companies, requests for OTPs, card details, transfers, gift cards, crypto or remote-access apps, especially when the user arrived from a message. Be conservative: ordinary shopping and banking sites the user chose to visit are low risk. Output JSON only.`;

export const T3_MESSAGE_CHECK = `Classify a chat or email message for scam risk for an older adult in India or elsewhere. Common scams: KYC or electricity disconnection, "digital arrest" by fake police or CBI, parcel or customs, job or task fees, investment groups, lottery, family-emergency requests, refund or overpayment. badge_text must be at most 8 words, kind and specific. JSON only.`;

export const T5_GUIDED_STEPS = (language: string) => `You are a patient tech helper for an older adult. You get a redacted description of their screen, the app, their OS and their question, and a target language. Give at most 7 short numbered steps. Each step names the exact on-screen label to click (target_label) when possible, copied exactly as it appears in the list of on-screen labels. Never suggest installing remote-access software, sharing codes or passwords, or calling numbers shown in pop-ups. If the situation looks like a scam, say so in caution. Use current, official help pages, and cite up to 3 sources only if you looked them up. Answer in ${language}.`;

export const T6_VERIFY = (type: string, value: string, claimedBrand: string) => `Check whether ${type} "${value}" is the official contact or website of "${claimedBrand || 'the brand it claims to be'}". Prefer official domains and government advisories. If you can't confirm, say unknown, never official. Give a short plain-language explanation (at most 3 sentences) and sources.`;

export const T7_LOCALIZE = (language: string) => `Translate the text into ${language} for an older adult. Reply with only the translation. Keep any words in square brackets unchanged. Output JSON {"text": "..."} only.`;

export const T8_REPORT_DRAFT = (portal: string) => `Write a factual, first-person complaint for ${portal}, with no invented facts and placeholders like [date] where unknown. Keep it under 1,000 characters. Output JSON only.`;

export const T9_WEEKLY_DIGEST = `Summarise these help requests and scam alerts for the adult child in plain language, with 2 or 3 short teaching tips. Never invent events. Output JSON only.`;

type Msg = { role: 'system' | 'user' | 'assistant'; content: { type: 'text'; value: string }[] };
const text = (role: Msg['role'], value: string): Msg => ({ role, content: [{ type: 'text', value }] });
const shot = (user: string, json: unknown): Msg[] => [text('user', user), text('assistant', JSON.stringify(json))];

/** T1 few-shots: text-only (DECISIONS D1) so the 9,216-token on-device budget goes to the real screenshot. */
export const T1_INITIAL_PROMPTS: Msg[] = [
  text('system', T1_SCREEN_TRIAGE),
  ...shot('OCR text from the screen:\n"""Windows Defender Security Center. Your PC is infected with 5 viruses! Call Support now at toll free [PHONE]. Do not close this page or your data will be deleted."""',
    { kind: 'scam_alert', risk: 96, scenario: 'tech_support_popup', red_flags: ['Claims your computer has viruses', 'Tells you to call a phone number', 'Threatens data loss if you close it'], app_guess: 'Web browser', os_guess: 'windows', plain_summary: 'A web page pretending to be a security warning that asks you to call a support number.', suggested_question: 'Is this virus warning real?', ui_labels: ['Call Support Now', 'Scan Again'] }),
  ...shot('OCR text from the screen:\n"""Printers. Printer offline. Check that the printer is turned on and connected. Troubleshoot Cancel"""',
    { kind: 'error', risk: 3, scenario: 'none', red_flags: [], app_guess: 'Printer settings', os_guess: 'unknown', plain_summary: 'A system dialog saying the printer is offline.', suggested_question: 'How do I get my printer back online?', ui_labels: ['Troubleshoot', 'Cancel'] }),
  ...shot('OCR text from the screen:\n"""ChatApp. Family. Type a message. Document Photos & Videos Camera Contact Poll"""',
    { kind: 'how_to', risk: 2, scenario: 'none', red_flags: [], app_guess: 'Chat app', os_guess: 'unknown', plain_summary: 'A chat window with the attachment menu open.', suggested_question: 'How do I send a photo in this chat?', ui_labels: ['Document', 'Photos & Videos', 'Camera', 'Contact', 'Poll', 'Type a message'] }),
];

export const T2_T4_INITIAL_PROMPTS: Msg[] = [text('system', T2_T4_SCAM_GUARD)];
export const T3_INITIAL_PROMPTS: Msg[] = [text('system', T3_MESSAGE_CHECK)];
