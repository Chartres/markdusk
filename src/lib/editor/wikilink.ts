import { syntaxTree } from "@codemirror/language";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { type Extension, RangeSetBuilder } from "@codemirror/state";
import {
  autocompletion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";

export interface WikiFile {
  path: string;
  name: string;
}

export interface WikilinkConfig {
  getFiles: () => WikiFile[];
  onOpen: (path: string) => void;
}

// [[target]] or [[target|label]] — single line, no nested brackets.
const WIKILINK_RE = /\[\[([^[\]\n]+?)\]\]/g;

const MD_EXT_RE = /\.(md|markdown|mdown|mdwn|mkd)$/i;

/** "Notes.md" → "Notes" — wikilink targets omit the extension. */
export function stemOf(name: string): string {
  return name.replace(MD_EXT_RE, "");
}

/**
 * Resolve a wikilink target against the workspace file list.
 * Matches the file stem case-insensitively; a target with slashes
 * ("notes/foo") must match the tail of the file's path instead, so
 * same-named files in different folders stay addressable.
 */
export function resolveWikilink(target: string, files: WikiFile[]): string | null {
  const t = target.split("|")[0].trim().toLowerCase();
  if (!t) return null;
  if (!t.includes("/")) {
    for (const f of files) {
      if (stemOf(f.name).toLowerCase() === t) return f.path;
    }
    return null;
  }
  for (const f of files) {
    const p = f.path.toLowerCase().replace(MD_EXT_RE, "");
    if (p === t || p.endsWith(`/${t}`)) return f.path;
  }
  return null;
}

// Code spans and fences keep their literal text — a [[link]] inside a code
// example is content, not navigation.
function inCode(view: EditorView, pos: number): boolean {
  let node = syntaxTree(view.state).resolveInner(pos, 1);
  for (let n: typeof node | null = node; n; n = n.parent) {
    if (n.name === "InlineCode" || n.name === "FencedCode" || n.name === "CodeBlock") {
      return true;
    }
  }
  return false;
}

const HIDDEN = Decoration.replace({});

function buildDecorations(view: EditorView, config: WikilinkConfig): DecorationSet {
  const ranges: { from: number; to: number; deco: Decoration }[] = [];
  const activeLine = view.state.doc.lineAt(view.state.selection.main.head).number;
  const files = config.getFiles();

  for (const { from, to } of view.visibleRanges) {
    const text = view.state.sliceDoc(from, to);
    WIKILINK_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = WIKILINK_RE.exec(text))) {
      const start = from + m.index;
      const end = start + m[0].length;
      if (inCode(view, start + 2)) continue;

      const inner = m[1];
      const pipe = inner.indexOf("|");
      const target = pipe === -1 ? inner : inner.slice(0, pipe);
      const resolved = resolveWikilink(target, files);
      const onActiveLine = view.state.doc.lineAt(start).number === activeLine;

      const cls = resolved ? "cm-md-wikilink" : "cm-md-wikilink cm-md-wikilink-unresolved";
      const mark = Decoration.mark({
        class: cls,
        attributes: { "data-wikilink": target.trim() },
      });

      if (onActiveLine) {
        // Cursor on the line: show the raw [[target|label]] and make it all clickable.
        ranges.push({ from: start, to: end, deco: mark });
      } else {
        // Inactive line: hide the brackets (and "target|" when aliased) so the
        // link reads as prose, consistent with live-preview marker hiding.
        const labelFrom = pipe === -1 ? start + 2 : start + 2 + pipe + 1;
        ranges.push({ from: start, to: labelFrom, deco: HIDDEN });
        ranges.push({ from: labelFrom, to: end - 2, deco: mark });
        ranges.push({ from: end - 2, to: end, deco: HIDDEN });
      }
    }
  }

  ranges.sort((a, b) => a.from - b.from || a.to - b.to);
  const builder = new RangeSetBuilder<Decoration>();
  for (const r of ranges) builder.add(r.from, r.to, r.deco);
  return builder.finish();
}

function wikilinkCompletionSource(getFiles: () => WikiFile[]) {
  return (ctx: CompletionContext): CompletionResult | null => {
    const before = ctx.matchBefore(/\[\[[^[\]]*$/);
    if (!before) return null;
    const files = getFiles();
    if (files.length === 0) return null;
    const from = before.from + 2;
    return {
      from,
      options: files.map((f) => {
        const stem = stemOf(f.name);
        return {
          label: stem,
          detail: f.path.split("/").slice(-2, -1)[0],
          type: "text",
          apply: (view: EditorView, _c: unknown, applyFrom: number, applyTo: number) => {
            const closing = view.state.sliceDoc(applyTo, applyTo + 2) === "]]";
            const insert = closing ? stem : `${stem}]]`;
            view.dispatch({
              changes: { from: applyFrom, to: applyTo, insert },
              selection: { anchor: applyFrom + stem.length + 2 },
            });
          },
        };
      }),
      validFor: /^[^[\]]*$/,
    };
  };
}

/**
 * Wikilink support: [[file]] spans styled as links (markers hidden on
 * inactive lines), Cmd+click navigation within the workspace, and filename
 * autocompletion triggered by "[[".
 */
export function wikilinks(config: WikilinkConfig): Extension {
  const plugin = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, config);
      }

      update(u: ViewUpdate) {
        if (u.docChanged || u.viewportChanged || u.selectionSet) {
          this.decorations = buildDecorations(u.view, config);
        }
      }
    },
    { decorations: (v) => v.decorations },
  );

  const click = EditorView.domEventHandlers({
    mousedown(e) {
      if (!e.metaKey) return false;
      const el = (e.target as HTMLElement | null)?.closest?.("[data-wikilink]");
      const target = el?.getAttribute("data-wikilink");
      if (!target) return false;
      const path = resolveWikilink(target, config.getFiles());
      if (!path) return false;
      e.preventDefault();
      config.onOpen(path);
      return true;
    },
  });

  return [plugin, click, autocompletion({ override: [wikilinkCompletionSource(config.getFiles)] })];
}
