import { syntaxTree } from "@codemirror/language";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { type Extension, RangeSetBuilder } from "@codemirror/state";

// GFM task lists: `- [ ]` / `- [x]`. The lezer GFM parser emits a `TaskMarker`
// node covering the `[ ]`/`[x]` literal. We replace that marker with a real
// clickable checkbox on inactive lines (raw text stays on the line being
// edited, matching live-preview). Clicking toggles the marker byte.

class CheckboxWidget extends WidgetType {
  constructor(
    readonly view: EditorView,
    readonly pos: number, // start of the TaskMarker (the `[`)
    readonly checked: boolean,
  ) {
    super();
  }
  eq(other: CheckboxWidget): boolean {
    return other.checked === this.checked && other.pos === this.pos;
  }
  toDOM(): HTMLElement {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = this.checked;
    box.className = "cm-md-task";
    box.addEventListener("mousedown", (e) => {
      e.preventDefault();
      // Marker is `[ ]` or `[x]`; the state char sits at pos+1.
      const at = this.pos + 1;
      this.view.dispatch({
        changes: { from: at, to: at + 1, insert: this.checked ? " " : "x" },
      });
    });
    return box;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

function buildDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const cursor = view.state.selection.main.head;
  const activeLine = view.state.doc.lineAt(cursor).number;

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(view.state).iterate({
      from,
      to,
      enter: (node) => {
        if (node.name !== "TaskMarker") return;
        if (view.state.doc.lineAt(node.from).number === activeLine) return;
        const marker = view.state.doc.sliceString(node.from, node.to);
        const checked = /\[[xX]\]/.test(marker);
        builder.add(
          node.from,
          node.to,
          Decoration.replace({
            widget: new CheckboxWidget(view, node.from, checked),
          }),
        );
      },
    });
  }
  return builder.finish();
}

export function taskCheckboxes(): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view);
      }
      update(u: ViewUpdate) {
        if (u.docChanged || u.selectionSet || u.viewportChanged) {
          this.decorations = buildDecorations(u.view);
        }
      }
    },
    {
      decorations: (v) => v.decorations,
      provide: (plugin) =>
        EditorView.atomicRanges.of(
          (view) => view.plugin(plugin)?.decorations ?? Decoration.none,
        ),
    },
  );
}
