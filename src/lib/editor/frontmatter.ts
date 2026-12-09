import {
  Decoration,
  EditorView,
  WidgetType,
  type DecorationSet,
} from "@codemirror/view";
import {
  type EditorState,
  type Extension,
  RangeSetBuilder,
  StateField,
} from "@codemirror/state";
import type { Text } from "@codemirror/state";

interface FrontmatterBlock {
  from: number;
  to: number;
  keys: string[];
  title: string | null;
}

// YAML front matter must open on line 1 with exactly `---` and close with
// `---` or `...`. We only scan the first 100 lines — front matter beyond
// that is not front matter, it's a markdown file about YAML.
export function findFrontmatter(doc: Text): FrontmatterBlock | null {
  if (doc.lines < 2) return null;
  if (doc.line(1).text !== "---") return null;
  const limit = Math.min(doc.lines, 100);
  for (let n = 2; n <= limit; n++) {
    const line = doc.line(n);
    if (line.text === "---" || line.text === "...") {
      const keys: string[] = [];
      let title: string | null = null;
      for (let k = 2; k < n; k++) {
        const m = doc.line(k).text.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
        if (!m) continue;
        keys.push(m[1]);
        if (m[1] === "title" && m[2]) {
          title = m[2].replace(/^["']|["']$/g, "");
        }
      }
      return { from: 0, to: line.to, keys, title };
    }
  }
  return null;
}

class FrontmatterPillWidget extends WidgetType {
  constructor(
    private title: string | null,
    private keyCount: number,
  ) {
    super();
  }

  eq(other: FrontmatterPillWidget): boolean {
    return other.title === this.title && other.keyCount === this.keyCount;
  }

  toDOM(view: EditorView): HTMLElement {
    const pill = document.createElement("div");
    pill.className = "cm-md-frontmatter-pill";
    pill.title = "Click to edit front matter";

    const fleuron = document.createElement("span");
    fleuron.className = "cm-md-frontmatter-fleuron";
    fleuron.textContent = "❧"; // ❧ rotated floral heart — the herbal touch
    pill.appendChild(fleuron);

    const label = document.createElement("span");
    const fields = `${this.keyCount} ${this.keyCount === 1 ? "field" : "fields"}`;
    label.textContent = this.title ? `${this.title} · ${fields}` : `front matter · ${fields}`;
    pill.appendChild(label);

    pill.addEventListener("mousedown", (e) => {
      e.preventDefault();
      // Placing the cursor inside the block flips the field to expanded mode.
      view.dispatch({ selection: { anchor: 0 } });
      view.focus();
    });
    return pill;
  }
}

const FRONTMATTER_LINE = Decoration.line({ class: "cm-md-frontmatter-line" });

function computeDecorations(state: EditorState): DecorationSet {
  const block = findFrontmatter(state.doc);
  if (!block) return Decoration.none;

  const sel = state.selection.main.head;
  if (sel <= block.to) {
    // Cursor inside (or at the boundary of) the block: show the raw YAML,
    // quietly styled. The text itself is never transformed — only decorated —
    // so a zero-edit save round-trips byte-for-byte.
    const builder = new RangeSetBuilder<Decoration>();
    for (let pos = block.from; pos <= block.to; ) {
      const line = state.doc.lineAt(pos);
      builder.add(line.from, line.from, FRONTMATTER_LINE);
      if (line.to >= block.to) break;
      pos = line.to + 1;
    }
    return builder.finish();
  }

  return Decoration.set([
    Decoration.replace({
      widget: new FrontmatterPillWidget(block.title, block.keys.length),
      block: true,
    }).range(block.from, block.to),
  ]);
}

const frontmatterField = StateField.define<DecorationSet>({
  create: computeDecorations,
  update(value, tr) {
    if (tr.docChanged || tr.selection) return computeDecorations(tr.state);
    return value;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/**
 * Render leading YAML front matter as a collapsed pill when the cursor is
 * elsewhere; expand to quietly-styled raw YAML when the cursor enters it.
 * Decoration-only: the underlying text is never rewritten.
 */
export function frontmatterPill(): Extension {
  return frontmatterField;
}
