// Matches a step's target_label ("Photos & Videos") to OCR word boxes so arrows can be drawn on the
// local screenshot (SPEC B4 #3). Pure and deterministic; tolerant of OCR noise (fuzzy per-word match).

export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface OcrWord { text: string; conf?: number; bbox: Box }
export interface LabelMatch { box: Box; score: number; text: string }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}&]+/gu, ' ').trim();
const tokens = (s: string) => norm(s).split(/\s+/).filter(Boolean);

function lev(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n]!;
}
const sim = (a: string, b: string) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

/** Group words into lines by vertical overlap (Tesseract word order is already reading order). */
function lines(words: OcrWord[]): OcrWord[][] {
  const out: OcrWord[][] = [];
  for (const w of words) {
    const last = out.at(-1);
    const prev = last?.at(-1);
    const sameLine = prev && Math.abs((prev.bbox.y0 + prev.bbox.y1) / 2 - (w.bbox.y0 + w.bbox.y1) / 2) < Math.max(8, (prev.bbox.y1 - prev.bbox.y0) * 0.6) && w.bbox.x0 >= prev.bbox.x0;
    if (sameLine && last) last.push(w); else out.push([w]);
  }
  return out;
}

const union = (ws: OcrWord[]): Box => ({
  x0: Math.min(...ws.map((w) => w.bbox.x0)), y0: Math.min(...ws.map((w) => w.bbox.y0)),
  x1: Math.max(...ws.map((w) => w.bbox.x1)), y1: Math.max(...ws.map((w) => w.bbox.y1)),
});

/** Best match for `label` among OCR words, or null when nothing is close enough (score < minScore). */
export function matchLabel(label: string, words: OcrWord[], minScore = 0.72): LabelMatch | null {
  const target = tokens(label);
  if (!target.length) return null;
  let best: LabelMatch | null = null;
  for (const line of lines(words.filter((w) => norm(w.text)))) {
    const lt = line.map((w) => norm(w.text));
    for (let start = 0; start < line.length; start++) {
      // compare a window the same length as the label (±1 to absorb split/merged words)
      for (const len of [target.length, target.length - 1, target.length + 1]) {
        if (len < 1 || start + len > line.length) continue;
        const win = lt.slice(start, start + len);
        const joined = win.join(' ');
        const s = Math.max(sim(joined, target.join(' ')), sim(joined.replace(/\s/g, ''), target.join('').replace(/\s/g, '')));
        // penalise windows that are much shorter than the label
        const score = s * Math.min(1, joined.length / Math.max(1, target.join(' ').length) + 0.25);
        if (!best || score > best.score) best = { box: union(line.slice(start, start + len)), score, text: line.slice(start, start + len).map((w) => w.text).join(' ') };
      }
    }
  }
  return best && best.score >= minScore ? best : null;
}
