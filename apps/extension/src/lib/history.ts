// Local history: redacted summaries only, in chrome.storage.local, with "Delete all" (SPEC B8).
export interface HistoryItem { id: string; at: number; kind: 'scam' | 'help' | 'error'; title: string; summary: string; source: 'on_device' | 'in_cloud' | 'rules' }
const KEY = 'askkin.history';
export async function loadHistory(): Promise<HistoryItem[]> { return ((await chrome.storage.local.get(KEY))[KEY] as HistoryItem[] | undefined) ?? []; }
export async function addHistory(item: Omit<HistoryItem, 'id' | 'at'>) {
  const list = await loadHistory();
  list.unshift({ ...item, id: crypto.randomUUID(), at: Date.now() });
  await chrome.storage.local.set({ [KEY]: list.slice(0, 30) });
}
export async function clearHistory() { await chrome.storage.local.remove(KEY); }
