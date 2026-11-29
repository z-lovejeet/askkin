// Light entry point for content scripts that run on every page: deterministic rules only,
// no Firebase SDK (keeps per-page cost tiny). AI calls go through the background → offscreen host.
export * from './guard/rules';
export * from './guard/verify';
export { registrableDomain } from './privacy/redact';
export type { GuardVerdict, VerifyOutcome, ActionInput } from './guard/scamShield';
export type { PopupSignals, SensitiveKind } from './guard/rules';
export * from './i18n/strings';
