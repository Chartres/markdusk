type Saver = (path: string, contents: string) => Promise<void>;

export type CloseChoice = "save" | "discard" | "cancel";
export type ConflictChoice = "reload" | "keep" | "save-as" | "cancel";

export interface Tab {
  id: string;
  path: string | null;
  contents: string;
  dirty: boolean;
  /** The file's text when this tab last loaded or saved it. Disk text that differs was changed by someone else. */
  base: string;
}

export interface TabsStore {
  readonly list: Tab[];
  readonly activeId: string;
  readonly active: Tab;
  openNew(): string;
  loadFile(path: string, contents: string): string;
  setActive(id: string): void;
  close(id: string): Promise<void>;
  /** Before the window closes or the app quits: writes pending autosaves, asks for what cannot be written. False means stay open. */
  closeAll(): Promise<boolean>;
  update(next: string): void;
  saveActiveNow(): Promise<void>;
  checkDisk(): Promise<void>;
}

interface Deps {
  saver: Saver;
  debounceMs?: number;
  /** Reads the file on disk. When given, a save first checks that nobody else changed the file. */
  reader?: (path: string) => Promise<string>;
  /** Asked before a dirty tab closes. Without it, a dirty tab stays open. */
  confirmClose?: (tab: Tab) => Promise<CloseChoice>;
  /** Asked when the file changed on disk and the tab has unsaved edits. Without it, nothing is written. */
  resolveConflict?: (tab: Tab, disk: string) => Promise<ConflictChoice>;
  /** Asks where to save a tab (untitled, or "Save Mine As…"). Null means the writer cancelled. */
  pickSavePath?: (tab: Tab) => Promise<string | null>;
  /** Called after a tab's text was replaced from disk, so the editor can show it. */
  onReloaded?: (id: string) => void;
}

/**
 * The changed stretch between two texts: the lines left after dropping the shared
 * start and end, from 1-based line `line`. Enough for a dialog to show what differs.
 */
export function changedLines(a: string, b: string, max = 6) {
  const x = a.split("\n");
  const y = b.split("\n");
  let head = 0;
  while (head < x.length && head < y.length && x[head] === y[head]) head++;
  let tail = 0;
  while (
    tail < x.length - head &&
    tail < y.length - head &&
    x[x.length - 1 - tail] === y[y.length - 1 - tail]
  )
    tail++;
  return {
    line: head + 1,
    a: x.slice(head, x.length - tail).slice(0, max),
    b: y.slice(head, y.length - tail).slice(0, max),
  };
}

let nextId = 1;
const newId = () => `tab-${nextId++}`;
const untitled = (): Tab => ({ id: newId(), path: null, contents: "", dirty: false, base: "" });

export function createTabsStore(deps: Deps): TabsStore {
  const debounceMs = deps.debounceMs ?? 800;
  const initial = untitled();
  let list = $state<Tab[]>([initial]);
  let activeId = $state(initial.id);
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const indexOf = (id: string) => list.findIndex((t) => t.id === id);
  const find = (id: string): Tab | undefined => list[indexOf(id)];
  const patch = (id: string, fields: Partial<Tab>) => {
    const i = indexOf(id);
    if (i >= 0) list[i] = { ...list[i], ...fields };
  };
  const clearTimer = (id: string) => {
    const t = timers.get(id);
    if (t) clearTimeout(t);
    timers.delete(id);
  };
  const reloaded = (id: string, disk: string) => {
    patch(id, { contents: disk, base: disk, dirty: false });
    deps.onReloaded?.(id);
  };

  /** Writes a dirty tab. Returns true when nothing unsaved is left, false when the words stay only in the tab. */
  const flush = async (id: string, saveAs?: string): Promise<boolean> => {
    clearTimer(id);
    const tab = find(id);
    if (!tab?.dirty) return true;
    const path = saveAs ?? tab.path;
    if (!path) return false;
    if (!saveAs && deps.reader) {
      let disk: string | null = null;
      try {
        disk = await deps.reader(path);
      } catch {
        // ponytail: unreadable (deleted, moved) → the write below recreates it, as before
      }
      if (disk !== null && disk !== tab.base) {
        const choice = (await deps.resolveConflict?.(find(id) ?? tab, disk)) ?? "cancel";
        if (choice === "reload") {
          reloaded(id, disk);
          return true;
        }
        if (choice === "save-as") {
          const target = await deps.pickSavePath?.(find(id) ?? tab);
          return target ? flush(id, target) : false;
        }
        if (choice !== "keep") return false;
      }
    }
    const contents = (find(id) ?? tab).contents;
    await deps.saver(path, contents);
    const now = find(id);
    if (now) patch(id, { path, base: contents, dirty: now.contents !== contents });
    return true;
  };

  /** Asks Save / Don't Save / Cancel for a dirty tab. True when the tab may go. */
  const settle = async (id: string): Promise<boolean> => {
    const tab = find(id);
    // Design spec, Data flow: "⌘W → if dirty: prompt → close Tab → if last: new untitled".
    if (!tab?.dirty) return true;
    const choice = (await deps.confirmClose?.(tab)) ?? "cancel";
    if (choice === "cancel") return false;
    if (choice === "discard") return true;
    const target = tab.path ? undefined : await deps.pickSavePath?.(tab);
    if (!tab.path && !target) return false;
    return flush(id, target ?? undefined);
  };

  const scheduleFlush = (id: string) => {
    clearTimer(id);
    timers.set(
      id,
      setTimeout(() => {
        void flush(id);
      }, debounceMs),
    );
  };

  return {
    get list() {
      return list;
    },
    get activeId() {
      return activeId;
    },
    get active() {
      return list[indexOf(activeId)] ?? list[0];
    },
    openNew() {
      const tab = untitled();
      list = [...list, tab];
      activeId = tab.id;
      return tab.id;
    },
    loadFile(path, contents) {
      const existing = list.findIndex((t) => t.path === path);
      if (existing >= 0) {
        list[existing] = { ...list[existing], contents, base: contents, dirty: false };
        activeId = list[existing].id;
        return list[existing].id;
      }
      const tab: Tab = { id: newId(), path, contents, dirty: false, base: contents };
      const activeIdx = indexOf(activeId);
      const activeTab = activeIdx >= 0 ? list[activeIdx] : null;
      if (
        activeTab &&
        activeTab.path === null &&
        activeTab.contents === "" &&
        !activeTab.dirty
      ) {
        list = list.map((t, i) => (i === activeIdx ? tab : t));
      } else {
        list = [...list, tab];
      }
      activeId = tab.id;
      return tab.id;
    },
    setActive(id) {
      if (indexOf(id) >= 0) activeId = id;
    },
    async close(id) {
      if (!find(id) || !(await settle(id))) return;
      const i = indexOf(id);
      if (i < 0) return;
      clearTimer(id);
      list = list.filter((t) => t.id !== id);
      if (list.length === 0) list = [untitled()];
      if (activeId === id) {
        activeId = list[Math.min(i, list.length - 1)].id;
      }
    },
    update(next) {
      const i = indexOf(activeId);
      if (i < 0) return;
      const tab = list[i];
      if (next === tab.contents) return;
      list[i] = { ...tab, contents: next, dirty: true };
      scheduleFlush(tab.id);
    },
    async closeAll() {
      for (const tab of [...list]) {
        // Autosave would have written a file-backed tab; write it now instead of losing the last 800 ms.
        if (tab.path) await flush(tab.id);
        if (!(await settle(tab.id))) return false;
      }
      return true;
    },
    async saveActiveNow() {
      const tab = find(activeId);
      if (tab?.dirty && !tab.path) {
        const target = await deps.pickSavePath?.(tab);
        if (target) await flush(tab.id, target);
        return;
      }
      await flush(activeId);
    },
    // Design spec: "file change on disk → if not dirty: silent reload; if dirty: reload dialog".
    // ponytail: checked when the window gets focus, not by a notify watcher; a dirty tab
    // gets its dialog from the autosave check above. Add a watcher if changes made while
    // Markdusk is frontmost need to show up live.
    async checkDisk() {
      if (!deps.reader) return;
      for (const tab of list) {
        if (!tab.path || tab.dirty) continue;
        let disk: string;
        try {
          disk = await deps.reader(tab.path);
        } catch {
          continue;
        }
        const now = find(tab.id);
        // Only if nothing was typed or saved while we read.
        if (now && !now.dirty && now.base === tab.base && disk !== now.base) reloaded(tab.id, disk);
      }
    },
  };
}
