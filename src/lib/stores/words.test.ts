import { describe, it, expect, beforeEach, vi } from "vitest";
import { dayKey, emptyWords, observe, ledgerRows, loadWords, saveWords } from "./words";

const D = "2026-12-09";

describe("today's words", () => {
  it("counts from the day's first open: the opening count is the baseline", () => {
    let s = observe(emptyWords(), "/a.md", 1000, D);
    expect(s.added["/a.md"]).toBe(0);
    s = observe(s, "/a.md", 1412, D);
    expect(s.added["/a.md"]).toBe(412);
    expect(s.ledger[D]).toBe(412);
  });

  it("does not go below zero when words are cut", () => {
    let s = observe(emptyWords(), "/a.md", 500, D);
    s = observe(s, "/a.md", 300, D);
    expect(s.added["/a.md"]).toBe(0);
  });

  it("sums every file into the day's ledger entry", () => {
    let s = observe(emptyWords(), "/a.md", 100, D);
    s = observe(s, "/b.md", 0, D);
    s = observe(s, "/a.md", 150, D);
    s = observe(s, "/b.md", 30, D);
    expect(s.ledger[D]).toBe(80);
  });

  it("starts again at midnight and keeps yesterday in the ledger", () => {
    let s = observe(emptyWords(), "/a.md", 100, "2026-12-08");
    s = observe(s, "/a.md", 300, "2026-12-08");
    s = observe(s, "/a.md", 310, D);
    expect(s.added["/a.md"]).toBe(0);
    s = observe(s, "/a.md", 360, D);
    expect(s.added["/a.md"]).toBe(50);
    expect(s.ledger).toEqual({ "2026-12-08": 200, [D]: 50 });
  });

  it("keeps 30 days and drops older ones", () => {
    let s = emptyWords();
    s.ledger = { "2026-11-09": 7, "2026-11-10": 9, "2026-11-30": 11 };
    s = observe(s, "/a.md", 0, D);
    // 9 Dec back 29 days is 10 Nov: kept. 9 Nov is the 31st day: dropped.
    expect(Object.keys(s.ledger).sort()).toEqual(["2026-11-10", "2026-11-30", D]);
  });

  it("lists the ledger newest first", () => {
    const rows = ledgerRows({ "2026-12-01": 5, "2026-12-08": 200, [D]: 0 });
    expect(rows).toEqual([
      { day: D, words: 0 },
      { day: "2026-12-08", words: 200 },
      { day: "2026-12-01", words: 5 },
    ]);
  });

  it("dayKey is the local calendar date", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("words persistence", () => {
  // Node 25+ shadows jsdom's localStorage with its own, which is undefined without a file.
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
  });

  it("round-trips through localStorage", () => {
    const s = observe(observe(emptyWords(), "/a.md", 10, D), "/a.md", 25, D);
    saveWords(s);
    expect(loadWords()).toEqual(s);
  });

  it("falls back to empty on a corrupt entry", () => {
    globalThis.localStorage.setItem("markdusk.words.v1", "{nope");
    expect(loadWords()).toEqual(emptyWords());
  });
});
