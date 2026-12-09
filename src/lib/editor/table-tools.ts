import { type EditorState, type Extension, Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";

// Keyboard-first table editing (roadmap M3.6): Tab/Shift-Tab walk cells and
// keep the pipes aligned; Tab at the last cell grows a new row. Insert-row,
// insert-column, and alignment cycling are exposed as commands for the
// palette. Everything works on the markdown text itself — what you see in
// the buffer is exactly what's in the file.

export type ColumnAlign = "default" | "left" | "center" | "right";

export interface TableModel {
  /** 1-based first and last line numbers of the table block. */
  startLine: number;
  endLine: number;
  /** Cell text (trimmed), per row — the delimiter row is NOT included. */
  rows: string[][];
  aligns: ColumnAlign[];
}

const DELIM_CELL_RE = /^\s*:?-{1,}:?\s*$/;

function isTableLine(text: string): boolean {
  return text.trimStart().startsWith("|");
}

// Split a `| a | b |` line into trimmed cells, honoring escaped \| pipes.
export function splitRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "\\" && trimmed[i + 1] === "|") {
      current += "\\|";
      i++;
    } else if (ch === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isDelimRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => DELIM_CELL_RE.test(c));
}

function alignOf(delimCell: string): ColumnAlign {
  const c = delimCell.trim();
  const left = c.startsWith(":");
  const right = c.endsWith(":");
  if (left && right) return "center";
  if (right) return "right";
  if (left) return "left";
  return "default";
}

function delimCellFor(align: ColumnAlign, width: number): string {
  switch (align) {
    case "center":
      return `:${"-".repeat(Math.max(1, width - 2))}:`;
    case "right":
      return `${"-".repeat(Math.max(1, width - 1))}:`;
    case "left":
      return `:${"-".repeat(Math.max(1, width - 1))}`;
    default:
      return "-".repeat(Math.max(3, width));
  }
}

/** Locate the pipe table containing `pos`, or null if not in one. */
export function findTable(state: EditorState, pos: number): TableModel | null {
  const doc = state.doc;
  const line = doc.lineAt(pos);
  if (!isTableLine(line.text)) return null;

  let start = line.number;
  while (start > 1 && isTableLine(doc.line(start - 1).text)) start--;
  let end = line.number;
  while (end < doc.lines && isTableLine(doc.line(end + 1).text)) end++;

  if (end - start < 1) return null; // a lone | line is not a table

  const delimCells = splitRow(doc.line(start + 1).text);
  if (!isDelimRow(delimCells)) return null;

  const rows: string[][] = [];
  for (let n = start; n <= end; n++) {
    if (n === start + 1) continue;
    rows.push(splitRow(doc.line(n).text));
  }
  const cols = Math.max(delimCells.length, ...rows.map((r) => r.length));
  for (const r of rows) while (r.length < cols) r.push("");
  const aligns = Array.from({ length: cols }, (_, i) =>
    i < delimCells.length ? alignOf(delimCells[i]) : ("default" as ColumnAlign),
  );
  return { startLine: start, endLine: end, rows, aligns };
}

function padCell(text: string, width: number, align: ColumnAlign): string {
  const gap = width - text.length;
  if (gap <= 0) return text;
  if (align === "right") return " ".repeat(gap) + text;
  if (align === "center") {
    const l = Math.floor(gap / 2);
    return " ".repeat(l) + text + " ".repeat(gap - l);
  }
  return text + " ".repeat(gap);
}

/** Render the model back to aligned markdown lines. */
export function formatTable(model: TableModel): string[] {
  const widths = model.aligns.map((_, c) =>
    Math.max(3, ...model.rows.map((r) => (r[c] ?? "").length)),
  );
  const lines: string[] = [];
  model.rows.forEach((row, idx) => {
    const cells = row.map((cell, c) => padCell(cell, widths[c], model.aligns[c]));
    lines.push(`| ${cells.join(" | ")} |`);
    if (idx === 0) {
      const delim = model.aligns.map((a, c) => delimCellFor(a, widths[c]));
      lines.push(`| ${delim.join(" | ")} |`);
    }
  });
  return lines;
}

// Which (row, col) of the model is the cursor in? Row indexes skip the
// delimiter line, mirroring TableModel.rows.
function cellAt(state: EditorState, model: TableModel, pos: number): { row: number; col: number } {
  const line = state.doc.lineAt(pos);
  let row = line.number - model.startLine;
  if (line.number === model.startLine + 1) row = 0; // delimiter line → header
  else if (line.number > model.startLine + 1) row -= 1;

  const before = line.text.slice(0, pos - line.from);
  let col = 0;
  for (let i = 0; i < before.length; i++) {
    if (before[i] === "\\" && before[i + 1] === "|") i++;
    else if (before[i] === "|") col++;
  }
  col = Math.max(0, Math.min(col - 1, model.aligns.length - 1));
  return { row, col };
}

// Replace the table block with freshly formatted lines, cursor at the end of
// cell (row, col)'s content.
function writeTable(view: EditorView, model: TableModel, row: number, col: number): void {
  const lines = formatTable(model);
  const from = view.state.doc.line(model.startLine).from;
  const to = view.state.doc.line(model.endLine).to;

  const widths = model.aligns.map((_, c) =>
    Math.max(3, ...model.rows.map((r) => (r[c] ?? "").length)),
  );
  const lineIdx = row === 0 ? 0 : row + 1; // skip delimiter line
  let offset = 2; // "| "
  for (let c = 0; c < col; c++) offset += widths[c] + 3; // "cell | "
  offset += (model.rows[row]?.[col] ?? "").length;

  const insert = lines.join("\n");
  const lineStarts: number[] = [];
  let acc = from;
  for (const l of lines) {
    lineStarts.push(acc);
    acc += l.length + 1;
  }
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: lineStarts[lineIdx] + offset },
    scrollIntoView: true,
  });
}

export function tableNextCell(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  const model = findTable(view.state, pos);
  if (!model) return false;
  let { row, col } = cellAt(view.state, model, pos);
  if (col < model.aligns.length - 1) col++;
  else if (row < model.rows.length - 1) {
    row++;
    col = 0;
  } else {
    // endLine stays put: it addresses the existing doc lines being replaced;
    // the appended row only exists in the formatted output.
    model.rows.push(model.aligns.map(() => ""));
    row++;
    col = 0;
  }
  writeTable(view, model, row, col);
  return true;
}

export function tablePrevCell(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  const model = findTable(view.state, pos);
  if (!model) return false;
  let { row, col } = cellAt(view.state, model, pos);
  if (col > 0) col--;
  else if (row > 0) {
    row--;
    col = model.aligns.length - 1;
  }
  writeTable(view, model, row, col);
  return true;
}

export function tableInsertRowBelow(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  const model = findTable(view.state, pos);
  if (!model) return false;
  const { row } = cellAt(view.state, model, pos);
  model.rows.splice(row + 1, 0, model.aligns.map(() => ""));
  writeTable(view, model, row + 1, 0);
  return true;
}

export function tableInsertColumnAfter(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  const model = findTable(view.state, pos);
  if (!model) return false;
  const { row, col } = cellAt(view.state, model, pos);
  for (const r of model.rows) r.splice(col + 1, 0, "");
  model.aligns.splice(col + 1, 0, "default");
  writeTable(view, model, row, col + 1);
  return true;
}

const ALIGN_CYCLE: ColumnAlign[] = ["default", "left", "center", "right"];

export function tableCycleAlignment(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  const model = findTable(view.state, pos);
  if (!model) return false;
  const { row, col } = cellAt(view.state, model, pos);
  const next = ALIGN_CYCLE[(ALIGN_CYCLE.indexOf(model.aligns[col]) + 1) % ALIGN_CYCLE.length];
  model.aligns[col] = next;
  writeTable(view, model, row, col);
  return true;
}

export function tableInsertSkeleton(view: EditorView): boolean {
  const pos = view.state.selection.main.head;
  if (findTable(view.state, pos)) return false;
  const line = view.state.doc.lineAt(pos);
  const skeleton = "| Column | Column |\n| ------ | ------ |\n|        |        |";
  const prefix = line.text.length > 0 ? "\n\n" : "";
  view.dispatch({
    changes: { from: line.to, insert: `${prefix}${skeleton}\n` },
    selection: { anchor: line.to + prefix.length + 2 },
    scrollIntoView: true,
  });
  return true;
}

/** Tab/Shift-Tab cell navigation, active only inside a pipe table. */
export function tableTools(): Extension {
  return Prec.high(
    keymap.of([
      { key: "Tab", run: tableNextCell },
      { key: "Shift-Tab", run: tablePrevCell },
    ]),
  );
}
