// Today's words (card 16, 9 Dec 2026): words added per file since the day's first open,
// and a ledger of words per day kept for 30 days. Stored on this Mac only; never in the file.
const STORAGE_KEY = "markdusk.words.v1";
const KEEP_DAYS = 30;

export interface WordsState {
  day: string;
  /** Word count of each file when it was first seen today. */
  base: Record<string, number>;
  /** Words added today per file, never below zero. */
  added: Record<string, number>;
  /** Words added per day, "YYYY-MM-DD" → count, last 30 days. */
  ledger: Record<string, number>;
}

export const emptyWords = (): WordsState => ({ day: "", base: {}, added: {}, ledger: {} });

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function oldestKept(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - (KEEP_DAYS - 1)));
}

export function observe(s: WordsState, file: string, count: number, today: string): WordsState {
  const next: WordsState =
    s.day === today
      ? { day: today, base: { ...s.base }, added: { ...s.added }, ledger: { ...s.ledger } }
      : { day: today, base: {}, added: {}, ledger: { ...s.ledger } };
  next.base[file] ??= count;
  next.added[file] = Math.max(0, count - next.base[file]);
  next.ledger[today] = Object.values(next.added).reduce((a, b) => a + b, 0);
  const cut = oldestKept(today);
  for (const k of Object.keys(next.ledger)) if (k < cut) delete next.ledger[k];
  return next;
}

export function ledgerRows(ledger: Record<string, number>): { day: string; words: number }[] {
  return Object.entries(ledger)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, words]) => ({ day, words }));
}

export function loadWords(): WordsState {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    const p = raw ? JSON.parse(raw) : null;
    if (!p || typeof p !== "object" || typeof p.day !== "string") return emptyWords();
    return { day: p.day, base: p.base ?? {}, added: p.added ?? {}, ledger: p.ledger ?? {} };
  } catch {
    return emptyWords();
  }
}

export function saveWords(s: WordsState): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // localStorage unavailable — the count still shows for this session.
  }
}
