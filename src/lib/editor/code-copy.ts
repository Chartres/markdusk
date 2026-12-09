import { syntaxTree } from "@codemirror/language";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { type Extension, type Range } from "@codemirror/state";

// Unobtrusive click-to-copy for code. Fenced blocks get a hover button in the
// top-right corner; inline code gets a faint copy glyph after it. Both are
// widget decorations, so nothing touches the user's bytes.

/** Strip the opening and closing fence lines from a fenced-code block slice. */
export function fenceInner(block: string): string {
  const lines = block.split("\n");
  if (lines.length && /^\s*(`{3,}|~{3,})/.test(lines[0])) lines.shift();
  if (
    lines.length &&
    /^\s*(`{3,}|~{3,})\s*$/.test(lines[lines.length - 1])
  )
    lines.pop();
  return lines.join("\n");
}

/** Strip the surrounding backtick run (and GFM's one padding space) from inline code. */
export function stripBackticks(code: string): string {
  const m = code.match(/^(`+)([\s\S]*?)\1$/);
  if (!m) return code;
  let inner = m[2];
  if (inner.startsWith(" ") && inner.endsWith(" ") && inner.trim().length)
    inner = inner.slice(1, -1);
  return inner;
}

const COPY_SVG =
  '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>';

class CopyButton extends WidgetType {
  constructor(
    readonly view: EditorView,
    readonly from: number,
    readonly to: number,
    readonly inline: boolean,
  ) {
    super();
  }
  eq(other: CopyButton): boolean {
    return (
      other.from === this.from &&
      other.to === this.to &&
      other.inline === this.inline
    );
  }
  toDOM(): HTMLElement {
    const btn = document.createElement("button");
    btn.className = this.inline ? "cm-md-copy cm-md-copy-inline" : "cm-md-copy";
    btn.type = "button";
    btn.title = "Copy";
    btn.innerHTML = COPY_SVG;
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const raw = this.view.state.doc.sliceString(this.from, this.to);
      const text = this.inline ? stripBackticks(raw) : fenceInner(raw);
      void navigator.clipboard.writeText(text);
      btn.classList.add("copied");
      btn.title = "Copied";
      setTimeout(() => {
        btn.classList.remove("copied");
        btn.title = "Copy";
      }, 900);
    });
    return btn;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

const fenceLine = Decoration.line({ class: "cm-md-fence-top" });

function buildDecorations(view: EditorView): DecorationSet {
  const ranges: Range<Decoration>[] = [];

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(view.state).iterate({
      from,
      to,
      enter: (node) => {
        if (node.name === "FencedCode") {
          const line = view.state.doc.lineAt(node.from);
          ranges.push(fenceLine.range(line.from));
          ranges.push(
            Decoration.widget({
              widget: new CopyButton(view, node.from, node.to, false),
              side: 1,
            }).range(line.from),
          );
        } else if (node.name === "InlineCode") {
          ranges.push(
            Decoration.widget({
              widget: new CopyButton(view, node.from, node.to, true),
              side: 1,
            }).range(node.to),
          );
        }
      },
    });
  }
  return Decoration.set(ranges, true);
}

export function codeCopy(): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view);
      }
      update(u: ViewUpdate) {
        if (u.docChanged || u.viewportChanged) {
          this.decorations = buildDecorations(u.view);
        }
      }
    },
    { decorations: (v) => v.decorations },
  );
}
