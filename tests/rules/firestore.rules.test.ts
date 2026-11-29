// Firestore rules emulator tests. Run: pnpm test:rules
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, updateDoc, addDoc, collection, getDocs, deleteDoc,
  serverTimestamp, Timestamp, arrayUnion, query,
} from 'firebase/firestore';

let env: RulesTestEnvironment;
const PARENT = 'parent-uid', CHILD = 'child-uid', STRANGER = 'stranger-uid';
const FID = 'fam1', CODE = '482913';

const db = (uid: string) => env.authenticatedContext(uid).firestore();
const inMinutes = (m: number) => Timestamp.fromMillis(Date.now() + m * 60_000);

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-askkin',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

/** Seed a family (parent only) plus a live invite, bypassing rules. */
async function seedFamily({ inviteExpires = inMinutes(10), withChild = false } = {}) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const f = ctx.firestore();
    await setDoc(doc(f, 'families', FID), {
      name: 'Asha family', createdBy: PARENT,
      memberUids: withChild ? [PARENT, CHILD] : [PARENT], parentUids: [PARENT], childUids: withChild ? [CHILD] : [],
      createdAt: Timestamp.now(),
    });
    await setDoc(doc(f, 'families', FID, 'invites', CODE), { createdBy: PARENT, expiresAt: inviteExpires });
    await setDoc(doc(f, 'inviteIndex', CODE), { familyId: FID, createdBy: PARENT, expiresAt: inviteExpires });
  });
}

const validRequest = (uid = PARENT) => ({
  type: 'help', scenario: 'none', risk: 5, redactedSummary: 'Chat window with the attachment menu open.',
  appGuess: 'Chat app', language: 'en', status: 'open', createdBy: uid, createdAt: serverTimestamp(),
  question: 'How do I send a photo?', stepsTried: ['Clicked the plus button'],
});

describe('families: create', () => {
  it('parent creates a family with only themselves', async () => {
    await assertSucceeds(setDoc(doc(db(PARENT), 'families', 'f2'), {
      name: 'Asha family', createdBy: PARENT, memberUids: [PARENT], parentUids: [PARENT], childUids: [], createdAt: serverTimestamp(),
    }));
  });
  it('cannot create a family that already includes someone else', async () => {
    await assertFails(setDoc(doc(db(PARENT), 'families', 'f2'), {
      name: 'x', createdBy: PARENT, memberUids: [PARENT, STRANGER], parentUids: [PARENT], childUids: [], createdAt: serverTimestamp(),
    }));
  });
  it('cannot create a family on behalf of another uid', async () => {
    await assertFails(setDoc(doc(db(STRANGER), 'families', 'f2'), {
      name: 'x', createdBy: PARENT, memberUids: [PARENT], parentUids: [PARENT], childUids: [], createdAt: serverTimestamp(),
    }));
  });
  it('unauthenticated users cannot create', async () => {
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'families', 'f2'), { name: 'x' }));
  });
});

describe('families: read', () => {
  it('member reads, non-member cannot', async () => {
    await seedFamily();
    await assertSucceeds(getDoc(doc(db(PARENT), 'families', FID)));
    await assertFails(getDoc(doc(db(STRANGER), 'families', FID)));
  });
});

describe('invites + inviteIndex', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'families', FID), {
        name: 'Asha family', createdBy: PARENT, memberUids: [PARENT], parentUids: [PARENT], childUids: [], createdAt: Timestamp.now(),
      });
    });
  });
  it('parent creates invite and index with 10-minute expiry', async () => {
    await assertSucceeds(setDoc(doc(db(PARENT), 'families', FID, 'invites', CODE), { createdBy: PARENT, expiresAt: inMinutes(10) }));
    await assertSucceeds(setDoc(doc(db(PARENT), 'inviteIndex', CODE), { familyId: FID, createdBy: PARENT, expiresAt: inMinutes(10) }));
  });
  it('expiry beyond 15 minutes is rejected', async () => {
    await assertFails(setDoc(doc(db(PARENT), 'families', FID, 'invites', CODE), { createdBy: PARENT, expiresAt: inMinutes(60) }));
    await assertFails(setDoc(doc(db(PARENT), 'inviteIndex', CODE), { familyId: FID, createdBy: PARENT, expiresAt: inMinutes(60) }));
  });
  it('non-parent cannot create an invite or index entry for the family', async () => {
    await assertFails(setDoc(doc(db(STRANGER), 'families', FID, 'invites', CODE), { createdBy: STRANGER, expiresAt: inMinutes(10) }));
    await assertFails(setDoc(doc(db(STRANGER), 'inviteIndex', CODE), { familyId: FID, createdBy: STRANGER, expiresAt: inMinutes(10) }));
  });
  it('non-6-digit codes are rejected', async () => {
    await assertFails(setDoc(doc(db(PARENT), 'inviteIndex', 'abc'), { familyId: FID, createdBy: PARENT, expiresAt: inMinutes(10) }));
  });
  it('an existing inviteIndex entry cannot be overwritten', async () => {
    await seedFamily();
    await assertFails(setDoc(doc(db(PARENT), 'inviteIndex', CODE), { familyId: FID, createdBy: PARENT, expiresAt: inMinutes(5) }));
  });
  it('signed-in child can get by code, but nobody can list codes', async () => {
    await seedFamily();
    await assertSucceeds(getDoc(doc(db(CHILD), 'inviteIndex', CODE)));
    await assertFails(getDocs(query(collection(db(CHILD), 'inviteIndex'))));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'inviteIndex', CODE)));
  });
  it('creator can delete the index entry; others cannot', async () => {
    await seedFamily();
    await assertFails(deleteDoc(doc(db(CHILD), 'inviteIndex', CODE)));
    await assertSucceeds(deleteDoc(doc(db(PARENT), 'inviteIndex', CODE)));
  });
});

describe('families: child joins', () => {
  const join = (uid: string, extra: Record<string, unknown> = {}) =>
    updateDoc(doc(db(uid), 'families', FID), { memberUids: arrayUnion(uid), childUids: arrayUnion(uid), joinCode: CODE, ...extra });

  it('child joins with a live code, adding only themselves', async () => {
    await seedFamily();
    await assertSucceeds(join(CHILD));
    await assertSucceeds(getDoc(doc(db(CHILD), 'families', FID)));
  });
  it('cannot join with an expired invite', async () => {
    await seedFamily({ inviteExpires: Timestamp.fromMillis(Date.now() - 60_000) });
    await assertFails(join(CHILD));
  });
  it('cannot join with a wrong code', async () => {
    await seedFamily();
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID), { memberUids: arrayUnion(CHILD), childUids: arrayUnion(CHILD), joinCode: '000000' }));
  });
  it('cannot add someone else or make themselves a parent', async () => {
    await seedFamily();
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID), { memberUids: arrayUnion(CHILD, STRANGER), childUids: arrayUnion(CHILD), joinCode: CODE }));
    await assertFails(join(CHILD, { parentUids: arrayUnion(CHILD) }));
    await assertFails(join(CHILD, { name: 'hijacked' }));
  });
  it('cannot sneak in extra fields', async () => {
    await seedFamily();
    await assertFails(join(CHILD, { screenshot: 'data:image/png;base64,AAAA' }));
  });
  it('child may set only their own name while joining', async () => {
    await seedFamily();
    await assertSucceeds(updateDoc(doc(db(CHILD), 'families', FID), { memberUids: arrayUnion(CHILD), childUids: arrayUnion(CHILD), joinCode: CODE, [`names.${CHILD}`]: 'Rohan' }));
  });
  it('child cannot set someone else\'s name or a huge name', async () => {
    await seedFamily();
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID), { memberUids: arrayUnion(CHILD), childUids: arrayUnion(CHILD), joinCode: CODE, [`names.${PARENT}`]: 'Hacked' }));
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID), { memberUids: arrayUnion(CHILD), childUids: arrayUnion(CHILD), joinCode: CODE, [`names.${CHILD}`]: 'x'.repeat(41) }));
  });
  it('parent can rename only', async () => {
    await seedFamily();
    await assertSucceeds(updateDoc(doc(db(PARENT), 'families', FID), { name: 'Family Kulkarni' }));
    await assertFails(updateDoc(doc(db(PARENT), 'families', FID), { childUids: arrayUnion(STRANGER), memberUids: arrayUnion(STRANGER) }));
  });
});

describe('requests', () => {
  it('member creates a valid request; others cannot read', async () => {
    await seedFamily({ withChild: true });
    await assertSucceeds(addDoc(collection(db(PARENT), 'families', FID, 'requests'), validRequest()));
    await assertSucceeds(getDocs(collection(db(CHILD), 'families', FID, 'requests')));
    await assertFails(getDocs(collection(db(STRANGER), 'families', FID, 'requests')));
  });
  it('non-member cannot create', async () => {
    await seedFamily();
    await assertFails(addDoc(collection(db(STRANGER), 'families', FID, 'requests'), validRequest(STRANGER)));
  });
  it('rejects oversize summary, extra fields, bad enums, wrong owner and non-open status', async () => {
    await seedFamily();
    const c = collection(db(PARENT), 'families', FID, 'requests');
    await assertFails(addDoc(c, { ...validRequest(), redactedSummary: 'x'.repeat(601) }));
    await assertFails(addDoc(c, { ...validRequest(), screenshot: 'data:image/png;base64,AAAA' }));
    await assertFails(addDoc(c, { ...validRequest(), type: 'admin' }));
    await assertFails(addDoc(c, { ...validRequest(), risk: 101 }));
    await assertFails(addDoc(c, { ...validRequest(), createdBy: CHILD }));
    await assertFails(addDoc(c, { ...validRequest(), status: 'resolved' }));
    await assertFails(addDoc(c, { ...validRequest(), stepsTried: ['1', '2', '3', '4', '5', '6', '7', '8'] }));
    await assertFails(addDoc(c, { ...validRequest(), createdAt: Timestamp.fromMillis(0) }));
  });
  it('members may only change status forward', async () => {
    await seedFamily({ withChild: true });
    const ref = await addDoc(collection(db(PARENT), 'families', FID, 'requests'), validRequest());
    await assertSucceeds(updateDoc(doc(db(CHILD), 'families', FID, 'requests', ref.id), { status: 'answered' }));
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID, 'requests', ref.id), { redactedSummary: 'changed' }));
    await assertFails(updateDoc(doc(db(CHILD), 'families', FID, 'requests', ref.id), { status: 'open' }));
    await assertFails(deleteDoc(doc(db(PARENT), 'families', FID, 'requests', ref.id)));
  });
});

describe('messages', () => {
  it('member posts as themselves; spoofing and strangers rejected', async () => {
    await seedFamily({ withChild: true });
    const ref = await addDoc(collection(db(PARENT), 'families', FID, 'requests'), validRequest());
    const msgs = (uid: string) => collection(db(uid), 'families', FID, 'requests', ref.id, 'messages');
    await assertSucceeds(addDoc(msgs(CHILD), { fromUid: CHILD, text: 'Calling you now', createdAt: serverTimestamp() }));
    await assertFails(addDoc(msgs(CHILD), { fromUid: PARENT, text: 'spoof', createdAt: serverTimestamp() }));
    await assertFails(addDoc(msgs(CHILD), { fromUid: CHILD, text: 'x'.repeat(1001), createdAt: serverTimestamp() }));
    await assertFails(addDoc(msgs(STRANGER), { fromUid: STRANGER, text: 'hi', createdAt: serverTimestamp() }));
    await assertSucceeds(getDocs(msgs(PARENT)));
    await assertFails(getDocs(msgs(STRANGER)));
  });
});

describe('users', () => {
  it('owner-only read/write with a strict schema; role is immutable', async () => {
    await assertSucceeds(setDoc(doc(db(PARENT), 'users', PARENT), { role: 'parent', language: 'hi', trustedPhone: '+910000000000' }));
    await assertFails(getDoc(doc(db(STRANGER), 'users', PARENT)));
    await assertFails(setDoc(doc(db(STRANGER), 'users', PARENT), { role: 'parent', language: 'en' }));
    await assertFails(setDoc(doc(db(PARENT), 'users', PARENT), { role: 'admin', language: 'en' }));
    await assertFails(updateDoc(doc(db(PARENT), 'users', PARENT), { role: 'child' }));
    await assertFails(updateDoc(doc(db(PARENT), 'users', PARENT), { isAdmin: true }));
    await assertSucceeds(updateDoc(doc(db(PARENT), 'users', PARENT), { language: 'en' }));
  });
});
