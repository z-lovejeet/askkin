// Phase 4 acceptance: parent → child request and child → parent reply, measured on the real project.
// Two independent Firebase app instances (separate anonymous users) go through the real pairing flow.
// Run: pnpm test:e2e
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, terminate } from 'firebase/firestore';
import { createFamily, createInvite, joinFamily, sendMessage, sendRequest, watchMessages, watchRequests } from '../../packages/shared/src/family/family';

it('family round trip < 3 s (real Firestore)', async () => {
const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const config = { apiKey: env.VITE_FB_API_KEY, authDomain: env.VITE_FB_AUTH_DOMAIN, projectId: env.VITE_FB_PROJECT_ID, appId: env.VITE_FB_APP_ID };
const mk = async (name: string) => { const app = initializeApp(config, name); const user = (await signInAnonymously(getAuth(app))).user; return { db: getFirestore(app), uid: user.uid }; };

const parent = await mk('parent'), child = await mk('child');
const fid = await createFamily(parent.db, parent.uid, 'Latency test');
const { code } = await createInvite(parent.db, fid, parent.uid);
await joinFamily(child.db, child.uid, code, 'Tester');
console.log('paired via code', code.replace(/\d/g, '•'));

const results: number[] = [], replies: number[] = [];
for (let i = 0; i < 3; i++) {
  // parent → child
  let t0 = 0;
  const got = new Promise<string>((res) => {
    const off = watchRequests(child.db, fid, (rs) => { const r = rs.find((x) => x.question === `Round trip ${i}`); if (r && t0) { off(); res(r.id); } });
  });
  t0 = performance.now();
  await sendRequest(parent.db, fid, parent.uid, { type: 'help', scenario: 'none', risk: 2, redactedSummary: 'A chat window with the attachment menu open.', appGuess: 'Chat app', question: `Round trip ${i}`, stepsTried: ['Clicked Photos & Videos'], language: 'en' });
  const rid = await got;
  results.push(Math.round(performance.now() - t0));
  // child → parent
  let t1 = 0;
  const back = new Promise<void>((res) => { const off = watchMessages(parent.db, fid, rid, (ms) => { if (ms.some((m) => m.fromUid === child.uid) && t1) { off(); res(); } }); });
  t1 = performance.now();
  await sendMessage(child.db, fid, rid, child.uid, 'Calling you now');
  await back;
  replies.push(Math.round(performance.now() - t1));
}
console.log('parent → child (ms):', results.join(', '));
console.log('child → parent (ms):', replies.join(', '));
const worst = Math.max(...results, ...replies);
console.log(worst < 3000 ? `PASS: worst ${worst} ms < 3000 ms` : `FAIL: worst ${worst} ms`);
await terminate(parent.db); await terminate(child.db);
expect(worst).toBeLessThan(3000);
}, 60_000);
