// Family relay (SPEC B6 flow 6, B9). Only redacted fields are written; firestore.rules enforces the
// same field allowlist server-side. Parent = extension (anonymous auth), child = PWA (Google).
import {
  addDoc, arrayUnion, collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc,
  Timestamp, updateDoc, type Firestore, type Unsubscribe,
} from 'firebase/firestore';
import { assertRedacted, redact } from '../privacy/redact';

export type RequestType = 'help' | 'scam_card' | 'pause_event' | 'message_flag';
export interface FamilyDoc { name: string; createdBy: string; memberUids: string[]; parentUids: string[]; childUids: string[]; names?: Record<string, string>; createdAt?: Timestamp }
export interface FamilyRequest {
  id: string; type: RequestType; scenario: string; risk: number; redactedSummary: string; appGuess: string;
  question?: string; stepsTried?: string[]; language: string; status: 'open' | 'answered' | 'resolved'; createdBy: string; createdAt?: Timestamp;
}
export interface FamilyMessage { id: string; fromUid: string; text: string; createdAt?: Timestamp }
export type NewRequest = Omit<FamilyRequest, 'id' | 'status' | 'createdBy' | 'createdAt'>;

export async function createFamily(db: Firestore, uid: string, parentName: string): Promise<string> {
  const ref = await addDoc(collection(db, 'families'), {
    name: `${parentName}'s family`.slice(0, 60), createdBy: uid, memberUids: [uid], parentUids: [uid], childUids: [],
    names: { [uid]: parentName.slice(0, 40) }, createdAt: serverTimestamp(),
  });
  return ref.id;
}

/** 6-digit code, 15-minute expiry (14 min client-side for clock skew). Retries on collision. */
export async function createInvite(db: Firestore, fid: string, uid: string): Promise<{ code: string; expiresAt: number }> {
  for (let i = 0; i < 5; i++) {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, '0');
    const expiresAt = Date.now() + 14 * 60_000;
    try {
      await setDoc(doc(db, 'families', fid, 'invites', code), { createdBy: uid, expiresAt: Timestamp.fromMillis(expiresAt) });
      await setDoc(doc(db, 'inviteIndex', code), { familyId: fid, createdBy: uid, expiresAt: Timestamp.fromMillis(expiresAt) });
      return { code, expiresAt };
    } catch (e) { if (i === 4) throw e; }
  }
  throw new Error('Could not create a code');
}

export async function joinFamily(db: Firestore, uid: string, code: string, name: string): Promise<string> {
  const idx = await getDoc(doc(db, 'inviteIndex', code));
  if (!idx.exists()) throw new Error('That code was not found. Check the 6 digits on the laptop.');
  const { familyId, expiresAt } = idx.data() as { familyId: string; expiresAt: Timestamp };
  if (expiresAt.toMillis() < Date.now()) throw new Error('That code has expired. Ask for a new one on the laptop.');
  await updateDoc(doc(db, 'families', familyId), {
    memberUids: arrayUnion(uid), childUids: arrayUnion(uid), joinCode: code, [`names.${uid}`]: name.slice(0, 40) || 'Family',
  });
  await setDoc(doc(db, 'users', uid), { role: 'child', language: 'en', familyId, displayName: (name || 'Family').slice(0, 60) });
  return familyId;
}

/** Writes a request after re-checking that nothing personal is left (the family relay is "leaving the device"). */
export async function sendRequest(db: Firestore, fid: string, uid: string, r: NewRequest): Promise<string> {
  const clean: NewRequest = {
    ...r,
    redactedSummary: redact(r.redactedSummary).text.slice(0, 600),
    appGuess: redact(r.appGuess).text.slice(0, 60),
    scenario: r.scenario.slice(0, 40),
    ...(r.question !== undefined ? { question: redact(r.question).text.slice(0, 200) } : {}),
    ...(r.stepsTried ? { stepsTried: r.stepsTried.slice(0, 7).map((s) => redact(s).text.slice(0, 140)) } : {}),
  };
  assertRedacted(clean);
  const ref = await addDoc(collection(db, 'families', fid, 'requests'), { ...clean, risk: Math.round(clean.risk), status: 'open', createdBy: uid, createdAt: serverTimestamp() });
  return ref.id;
}

export const sendMessage = (db: Firestore, fid: string, rid: string, uid: string, text: string) =>
  addDoc(collection(db, 'families', fid, 'requests', rid, 'messages'), { fromUid: uid, text: text.slice(0, 1000), createdAt: serverTimestamp() });
export const setStatus = (db: Firestore, fid: string, rid: string, status: 'answered' | 'resolved') =>
  updateDoc(doc(db, 'families', fid, 'requests', rid), { status });

export const watchFamily = (db: Firestore, fid: string, cb: (f: FamilyDoc | null) => void): Unsubscribe =>
  onSnapshot(doc(db, 'families', fid), (s) => cb(s.exists() ? (s.data() as FamilyDoc) : null), () => cb(null));
export const watchRequests = (db: Firestore, fid: string, cb: (r: FamilyRequest[]) => void): Unsubscribe =>
  onSnapshot(query(collection(db, 'families', fid, 'requests'), orderBy('createdAt', 'desc'), limit(50)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyRequest, 'id'>) }))));
export const watchMessages = (db: Firestore, fid: string, rid: string, cb: (m: FamilyMessage[]) => void): Unsubscribe =>
  onSnapshot(query(collection(db, 'families', fid, 'requests', rid, 'messages'), orderBy('createdAt', 'asc'), limit(100)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyMessage, 'id'>) }))));
