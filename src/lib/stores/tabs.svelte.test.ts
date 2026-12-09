import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createTabsStore, changedLines } from "./tabs.svelte";

const noopSaver = vi.fn(async () => {});

describe("tabsStore", () => {
  it("starts with one untitled tab as active", () => {
    const tabs = createTabsStore({ saver: noopSaver });
    expect(tabs.list.length).toBe(1);
    expect(tabs.activeId).toBe(tabs.list[0].id);
    expect(tabs.active.path).toBeNull();
  });

  it("opens a new tab and makes it active", () => {
    const tabs = createTabsStore({ saver: noopSaver });
    const id = tabs.openNew();
    expect(tabs.list.length).toBe(2);
    expect(tabs.activeId).toBe(id);
  });

  it("closing the last tab leaves one untitled tab", () => {
    const tabs = createTabsStore({ saver: noopSaver });
    tabs.close(tabs.activeId);
    expect(tabs.list.length).toBe(1);
    expect(tabs.active.path).toBeNull();
  });

  it("loadFile reuses an open tab if the path matches", () => {
    const tabs = createTabsStore({ saver: noopSaver });
    tabs.loadFile("/tmp/a.md", "alpha");
    const idA = tabs.activeId;
    tabs.openNew();
    tabs.loadFile("/tmp/b.md", "beta");
    tabs.loadFile("/tmp/a.md", "alpha-again");
    expect(tabs.activeId).toBe(idA);
    expect(tabs.list.length).toBe(2);
  });

  it("update marks the active tab dirty", () => {
    const tabs = createTabsStore({ saver: noopSaver });
    tabs.loadFile("/tmp/x.md", "");
    tabs.update("hi");
    expect(tabs.active.dirty).toBe(true);
    expect(tabs.active.contents).toBe("hi");
  });
});

// FOUNDER-CASES.md row 11: ⌘W before the 800 ms autosave must not drop the words.
describe("founder case 11: closing a dirty tab", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("asks before closing a tab typed into within the autosave delay, and Save writes the words", async () => {
    const saver = vi.fn(async () => {});
    const confirmClose = vi.fn(async () => "save" as const);
    const tabs = createTabsStore({ saver, confirmClose });
    tabs.loadFile("/notes/essay.md", "First line.");
    tabs.update("First line.\nA sentence typed just now.");
    await tabs.close(tabs.activeId);
    expect(confirmClose).toHaveBeenCalledTimes(1);
    expect(saver).toHaveBeenCalledWith("/notes/essay.md", "First line.\nA sentence typed just now.");
    expect(tabs.list.some((t) => t.path === "/notes/essay.md")).toBe(false);
  });

  it("Cancel keeps the tab, its words, and the pending autosave", async () => {
    const saver = vi.fn(async () => {});
    const tabs = createTabsStore({ saver, confirmClose: async () => "cancel" });
    tabs.loadFile("/notes/essay.md", "First line.");
    tabs.update("First line. More.");
    const id = tabs.activeId;
    await tabs.close(id);
    expect(tabs.list.find((t) => t.id === id)?.contents).toBe("First line. More.");
    await vi.advanceTimersByTimeAsync(800);
    expect(saver).toHaveBeenCalledWith("/notes/essay.md", "First line. More.");
  });

  it("an untitled tab with text asks for a place to save it", async () => {
    const saver = vi.fn(async () => {});
    const pickSavePath = vi.fn(async () => "/notes/new.md");
    const tabs = createTabsStore({ saver, confirmClose: async () => "save", pickSavePath });
    tabs.update("Words with no file yet.");
    await tabs.close(tabs.activeId);
    expect(pickSavePath).toHaveBeenCalledTimes(1);
    expect(saver).toHaveBeenCalledWith("/notes/new.md", "Words with no file yet.");
  });

  it("a clean tab closes without asking", async () => {
    const confirmClose = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver: noopSaver, confirmClose });
    tabs.loadFile("/notes/a.md", "alpha");
    tabs.openNew();
    tabs.loadFile("/notes/b.md", "beta");
    await tabs.close(tabs.activeId);
    expect(confirmClose).not.toHaveBeenCalled();
    expect(tabs.list.map((t) => t.path)).toEqual(["/notes/a.md"]);
  });
});

// FOUNDER-CASES.md row 12: an outside change (git pull, another editor) must not be overwritten silently.
describe("founder case 12: the file changes on disk", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const disk = new Map<string, string>();
  const reader = async (p: string) => disk.get(p) ?? "";
  const writer = vi.fn(async (p: string, c: string) => {
    disk.set(p, c);
  });

  it("autosave does not write the older buffer over a newer file; it asks first", async () => {
    disk.set("/repo/README.md", "v1");
    writer.mockClear();
    const resolveConflict = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver: writer, reader, resolveConflict });
    tabs.loadFile("/repo/README.md", "v1");
    tabs.update("v1 plus my edit");
    disk.set("/repo/README.md", "v2 from git pull");
    await vi.advanceTimersByTimeAsync(800);
    expect(resolveConflict).toHaveBeenCalledWith(
      expect.objectContaining({ contents: "v1 plus my edit" }),
      "v2 from git pull",
    );
    expect(writer).not.toHaveBeenCalled();
    expect(disk.get("/repo/README.md")).toBe("v2 from git pull");
    expect(tabs.active.dirty).toBe(true);
  });

  it("Reload from Disk replaces the buffer with the newer file", async () => {
    disk.set("/repo/README.md", "v1");
    writer.mockClear();
    const onReloaded = vi.fn();
    const tabs = createTabsStore({
      saver: writer,
      reader,
      resolveConflict: async () => "reload",
      onReloaded,
    });
    tabs.loadFile("/repo/README.md", "v1");
    tabs.update("v1 plus my edit");
    disk.set("/repo/README.md", "v2 from git pull");
    await vi.advanceTimersByTimeAsync(800);
    expect(writer).not.toHaveBeenCalled();
    expect(tabs.active.contents).toBe("v2 from git pull");
    expect(tabs.active.dirty).toBe(false);
    expect(onReloaded).toHaveBeenCalledWith(tabs.activeId);
  });

  it("Keep Mine writes the buffer after the writer chose it", async () => {
    disk.set("/repo/README.md", "v1");
    writer.mockClear();
    const tabs = createTabsStore({ saver: writer, reader, resolveConflict: async () => "keep" });
    tabs.loadFile("/repo/README.md", "v1");
    tabs.update("mine");
    disk.set("/repo/README.md", "theirs");
    await vi.advanceTimersByTimeAsync(800);
    expect(disk.get("/repo/README.md")).toBe("mine");
    expect(tabs.active.dirty).toBe(false);
  });

  it("a clean tab reloads quietly when the file changed", async () => {
    disk.set("/repo/README.md", "v1");
    const resolveConflict = vi.fn(async () => "cancel" as const);
    const onReloaded = vi.fn();
    const tabs = createTabsStore({ saver: writer, reader, resolveConflict, onReloaded });
    tabs.loadFile("/repo/README.md", "v1");
    disk.set("/repo/README.md", "v2 from git pull");
    await tabs.checkDisk();
    expect(resolveConflict).not.toHaveBeenCalled();
    expect(tabs.active.contents).toBe("v2 from git pull");
    expect(onReloaded).toHaveBeenCalledWith(tabs.activeId);
  });

  it("changedLines shows the stretch that differs, for the dialog", () => {
    expect(changedLines("a\nb\nc\nd", "a\nB\nB2\nd")).toEqual({ line: 2, a: ["b", "c"], b: ["B", "B2"] });
    expect(changedLines("same", "same")).toEqual({ line: 2, a: [], b: [] });
  });

  it("an unchanged file autosaves without asking, and the next save compares against what was written", async () => {
    disk.set("/repo/README.md", "v1");
    writer.mockClear();
    const resolveConflict = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver: writer, reader, resolveConflict });
    tabs.loadFile("/repo/README.md", "v1");
    tabs.update("v1 a");
    await vi.advanceTimersByTimeAsync(800);
    tabs.update("v1 ab");
    await vi.advanceTimersByTimeAsync(800);
    expect(resolveConflict).not.toHaveBeenCalled();
    expect(disk.get("/repo/README.md")).toBe("v1 ab");
  });
});

describe("founder case 14: the window closes or the app quits within the autosave delay", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("writes the pending autosave without asking, then lets the window close", async () => {
    const saver = vi.fn(async () => {});
    const confirmClose = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver, confirmClose });
    tabs.loadFile("/notes/essay.md", "First line.");
    tabs.update("First line.\nTyped just before ⌘Q.");
    expect(await tabs.closeAll()).toBe(true);
    expect(saver).toHaveBeenCalledWith("/notes/essay.md", "First line.\nTyped just before ⌘Q.");
    expect(confirmClose).not.toHaveBeenCalled();
  });

  it("asks for an untitled tab with text; Cancel keeps the window open", async () => {
    const saver = vi.fn(async () => {});
    const confirmClose = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver, confirmClose });
    tabs.update("Words with no file yet.");
    expect(await tabs.closeAll()).toBe(false);
    expect(confirmClose).toHaveBeenCalledTimes(1);
    expect(tabs.active.contents).toBe("Words with no file yet.");
  });

  it("Save on an untitled tab asks where; Don't Save lets the window close", async () => {
    const saver = vi.fn(async () => {});
    const pickSavePath = vi.fn(async () => "/notes/new.md");
    const tabs = createTabsStore({ saver, confirmClose: async () => "save", pickSavePath });
    tabs.update("Keep me.");
    expect(await tabs.closeAll()).toBe(true);
    expect(saver).toHaveBeenCalledWith("/notes/new.md", "Keep me.");

    const tabs2 = createTabsStore({ saver: noopSaver, confirmClose: async () => "discard" });
    tabs2.update("Throw me away.");
    expect(await tabs2.closeAll()).toBe(true);
  });

  it("a clean window closes without asking or writing", async () => {
    const saver = vi.fn(async () => {});
    const confirmClose = vi.fn(async () => "cancel" as const);
    const tabs = createTabsStore({ saver, confirmClose });
    tabs.loadFile("/notes/essay.md", "Untouched.");
    expect(await tabs.closeAll()).toBe(true);
    expect(saver).not.toHaveBeenCalled();
    expect(confirmClose).not.toHaveBeenCalled();
  });
});

describe("founder case 15: ⌘S on an untitled tab", () => {
  it("opens the save panel and writes the words where the writer picks", async () => {
    const saver = vi.fn(async () => {});
    const pickSavePath = vi.fn(async () => "/notes/draft.md");
    const tabs = createTabsStore({ saver, pickSavePath });
    tabs.update("A new draft.");
    await tabs.saveActiveNow();
    expect(pickSavePath).toHaveBeenCalledTimes(1);
    expect(saver).toHaveBeenCalledWith("/notes/draft.md", "A new draft.");
    expect(tabs.active.path).toBe("/notes/draft.md");
    expect(tabs.active.dirty).toBe(false);
  });

  it("a cancelled save panel writes nothing and keeps the words", async () => {
    const saver = vi.fn(async () => {});
    const tabs = createTabsStore({ saver, pickSavePath: async () => null });
    tabs.update("A new draft.");
    await tabs.saveActiveNow();
    expect(saver).not.toHaveBeenCalled();
    expect(tabs.active.contents).toBe("A new draft.");
    expect(tabs.active.dirty).toBe(true);
  });
});
