import { describe, it, expect, beforeEach } from "vitest";
import { createEditor } from "./editor";
import {
  findTable,
  formatTable,
  splitRow,
  tableNextCell,
  tablePrevCell,
  tableInsertRowBelow,
  tableInsertColumnAfter,
  tableCycleAlignment,
  tableInsertSkeleton,
} from "./table-tools";

const TABLE = `before

| Herb | Use |
|---|:---:|
| Yarrow | wounds |
| Nettle | tea |

after`;

describe("splitRow", () => {
  it("splits cells and trims", () => {
    expect(splitRow("| a | b |")).toEqual(["a", "b"]);
    expect(splitRow("|a|b|")).toEqual(["a", "b"]);
  });

  it("honors escaped pipes", () => {
    expect(splitRow("| a \\| x | b |")).toEqual(["a \\| x", "b"]);
  });
});

describe("findTable / formatTable", () => {
  let parent: HTMLDivElement;
  beforeEach(() => {
    parent = document.createElement("div");
    document.body.appendChild(parent);
  });

  it("locates the table and its alignment", () => {
    const view = createEditor(parent, TABLE);
    const pos = TABLE.indexOf("Yarrow");
    const model = findTable(view.state, pos)!;
    expect(model.startLine).toBe(3);
    expect(model.endLine).toBe(6);
    expect(model.rows).toEqual([
      ["Herb", "Use"],
      ["Yarrow", "wounds"],
      ["Nettle", "tea"],
    ]);
    expect(model.aligns).toEqual(["default", "center"]);
  });

  it("returns null outside a table", () => {
    const view = createEditor(parent, TABLE);
    expect(findTable(view.state, 0)).toBeNull();
  });

  it("formats with aligned pipes", () => {
    const view = createEditor(parent, TABLE);
    const model = findTable(view.state, TABLE.indexOf("Yarrow"))!;
    expect(formatTable(model)).toEqual([
      "| Herb   |  Use   |",
      "| ------ | :----: |",
      "| Yarrow | wounds |",
      "| Nettle |  tea   |",
    ]);
  });
});

describe("table commands", () => {
  let parent: HTMLDivElement;
  beforeEach(() => {
    parent = document.createElement("div");
    document.body.appendChild(parent);
  });

  function editorAt(needle: string) {
    const view = createEditor(parent, TABLE);
    const pos = TABLE.indexOf(needle) + needle.length;
    view.dispatch({ selection: { anchor: pos } });
    return view;
  }

  it("Tab moves to the next cell and reflows pipes", () => {
    const view = editorAt("Yarrow");
    expect(tableNextCell(view)).toBe(true);
    const head = view.state.selection.main.head;
    const line = view.state.doc.lineAt(head);
    expect(line.text).toBe("| Yarrow | wounds |");
    // Cursor sits at the end of "wounds".
    expect(line.text.slice(0, head - line.from)).toBe("| Yarrow | wounds");
  });

  it("Tab at the last cell appends a new empty row", () => {
    const view = editorAt("tea");
    const linesBefore = view.state.doc.lines;
    expect(tableNextCell(view)).toBe(true);
    expect(view.state.doc.lines).toBe(linesBefore + 1);
    const head = view.state.selection.main.head;
    expect(view.state.doc.lineAt(head).number).toBe(7);
  });

  it("Shift-Tab moves to the previous cell", () => {
    const view = editorAt("wounds");
    expect(tablePrevCell(view)).toBe(true);
    const head = view.state.selection.main.head;
    const line = view.state.doc.lineAt(head);
    expect(line.text.slice(0, head - line.from)).toBe("| Yarrow");
  });

  it("inserts a row below the cursor's row", () => {
    const view = editorAt("Yarrow");
    expect(tableInsertRowBelow(view)).toBe(true);
    const lines = view.state.doc.toString().split("\n");
    expect(lines[5].replace(/\s+/g, " ")).toBe("| | |");
    expect(lines[6]).toContain("Nettle");
  });

  it("inserts a column after the cursor's column", () => {
    const view = editorAt("Herb");
    expect(tableInsertColumnAfter(view)).toBe(true);
    const model = findTable(view.state, view.state.selection.main.head)!;
    expect(model.aligns.length).toBe(3);
    expect(model.rows[0]).toEqual(["Herb", "", "Use"]);
  });

  it("cycles column alignment default → left → center → right", () => {
    const view = editorAt("Herb");
    tableCycleAlignment(view);
    let model = findTable(view.state, view.state.selection.main.head)!;
    expect(model.aligns[0]).toBe("left");
    tableCycleAlignment(view);
    model = findTable(view.state, view.state.selection.main.head)!;
    expect(model.aligns[0]).toBe("center");
    tableCycleAlignment(view);
    model = findTable(view.state, view.state.selection.main.head)!;
    expect(model.aligns[0]).toBe("right");
  });

  it("does nothing outside a table", () => {
    const view = createEditor(parent, "plain text");
    view.dispatch({ selection: { anchor: 3 } });
    expect(tableNextCell(view)).toBe(false);
    expect(tableInsertRowBelow(view)).toBe(false);
  });

  it("inserts a 2x2 skeleton on an empty line", () => {
    const view = createEditor(parent, "");
    expect(tableInsertSkeleton(view)).toBe(true);
    expect(view.state.doc.toString()).toContain("| Column | Column |");
    expect(findTable(view.state, view.state.selection.main.head)).not.toBeNull();
  });
});
