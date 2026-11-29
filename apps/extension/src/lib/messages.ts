// Typed message protocol: content scripts ⇄ background service worker ⇄ offscreen AI host / side panel.
// Raw page and message text only ever travels between these local extension contexts.
import type { ActionInput, Entity, GuardVerdict, PopupSignals, VerifyOutcome } from '@askkin/shared';

export type GuardOp =
  | { op: 'page'; signals: PopupSignals }
  | { op: 'message'; text: string; sender: string; channel: string }
  | { op: 'action'; input: ActionInput }
  | { op: 'verify'; entity: Entity }
  | { op: 'localize'; lines: string[]; lang: string };
export type GuardReply = GuardVerdict | (GuardVerdict & { badge: string }) | VerifyOutcome;

export type ToOffscreen = { target: 'offscreen'; type: 'status' } | ({ target: 'offscreen'; type: 'guard' } & GuardOp)
  | { target: 'offscreen'; type: 'family-alert'; kind: 'pause' | 'badge'; scenario: string; risk: number; line: string };
export type OffscreenStatus = {
  deviceAi: string; appCheck: 'ok' | 'error' | 'pending'; thresholds: { pause: number; badge: number; popup: number }; cloudModel: string;
};

export type ToBackground =
  | { type: 'ensure-offscreen' }
  | ({ type: 'guard' } & GuardOp)
  | { type: 'settings' }
  | { type: 'arrival'; url: string; referrer: string }
  | { type: 'link-clicked'; href: string }
  | { type: 'close-tab' }
  | { type: 'shield-event'; kind: 'pause' | 'badge'; scenario: string; risk: number; line: string; source: string };

export interface ShieldSettings { pause: number; badge: number; popup: number; trustedPhone: string; trustedName: string; enabled: boolean; lang: string }
export interface Arrival { fromMessage: boolean; newDomain: boolean; source?: string }

export async function sendToOffscreen<T>(msg: ToOffscreen): Promise<T> { return chrome.runtime.sendMessage(msg) as Promise<T>; }
export async function toBackground<T>(msg: ToBackground): Promise<T> { return chrome.runtime.sendMessage(msg) as Promise<T>; }
