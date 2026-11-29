export type Lang = 'en' | 'hi' | 'es' | 'de' | 'fr' | 'ja';
export const LANGS: Record<Lang, { label: string; name: string; speech: string }> = {
  en: { label: 'English', name: 'English', speech: 'en-IN' }, hi: { label: 'हिंदी', name: 'Hindi', speech: 'hi-IN' },
  es: { label: 'Español', name: 'Spanish', speech: 'es-ES' }, de: { label: 'Deutsch', name: 'German', speech: 'de-DE' },
  fr: { label: 'Français', name: 'French', speech: 'fr-FR' }, ja: { label: '日本語', name: 'Japanese', speech: 'ja-JP' },
};
export async function getLang(): Promise<Lang> { return (((await chrome.storage.local.get('askkin.lang'))['askkin.lang']) as Lang) ?? 'en'; }
export async function setLang(l: Lang) { await chrome.storage.local.set({ 'askkin.lang': l }); }
