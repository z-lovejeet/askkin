// Parent side of the family loop. Anonymous Firebase Auth (no account needed on Mum's laptop);
// the family id lives in chrome.storage.local so the offscreen host can relay alerts too.
import { onAuthStateChanged, signInAnonymously, type User } from 'firebase/auth';
import type { Auth } from 'firebase/auth';

export interface FamilyLink { fid: string; uid: string; parentName: string }
const KEY = 'askkin.family';
export async function getFamilyLink(): Promise<FamilyLink | null> { return ((await chrome.storage.local.get(KEY))[KEY] as FamilyLink | undefined) ?? null; }
export async function setFamilyLink(f: FamilyLink | null) { if (f) await chrome.storage.local.set({ [KEY]: f }); else await chrome.storage.local.remove(KEY); }

export function currentUser(auth: Auth): Promise<User | null> {
  return new Promise((res) => { const off = onAuthStateChanged(auth, (u) => { off(); res(u); }); });
}
export async function ensureParentUser(auth: Auth): Promise<User> {
  return (await currentUser(auth)) ?? (await signInAnonymously(auth)).user;
}
