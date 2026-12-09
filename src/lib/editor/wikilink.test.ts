import { describe, it, expect, beforeEach } from "vitest";
import { createEditor } from "./editor";
import { resolveWikilink, stemOf, type WikiFile } from "./wikilink";

const FILES: WikiFile[] = [
  { path: "/ws/Garden Notes.md", name: "Garden Notes.md" },
  { path: "/ws/herbs/Yarrow.md", name: "Yarrow.md" },
  { path: "/ws/teas/Yarrow.md", name: "Yarrow.md" },
  { path: "/ws/README.markdown", name: "README.markdown" },
];

describe("stemOf", () => {
  it("strips markdown extensions", () => {
    expect(stemOf("Notes.md")).toBe("Notes");
    expect(stemOf("README.markdown")).toBe("README");
    expect(stemOf("no-ext")).toBe("no-ext");
  });
});

describe("resolveWikilink", () => {
  it("matches a file stem exactly", () => {
    expect(resolveWikilink("Garden Notes", FILES)).toBe("/ws/Garden Notes.md");
  });

  it("matches case-insensitively", () => {
    expect(resolveWikilink("garden notes", FILES)).toBe("/ws/Garden Notes.md");
  });

  it("uses only the part before a | alias", () => {
    expect(resolveWikilink("Garden Notes|the garden", FILES)).toBe("/ws/Garden Notes.md");
  });

  it("disambiguates same-named files via path segments", () => {
    expect(resolveWikilink("teas/Yarrow", FILES)).toBe("/ws/teas/Yarrow.md");
    expect(resolveWikilink("herbs/Yarrow", FILES)).toBe("/ws/herbs/Yarrow.md");
  });

  it("returns null for unknown targets", () => {
    expect(resolveWikilink("Comfrey", FILES)).toBeNull();
    expect(resolveWikilink("", FILES)).toBeNull();
  });
});

describe("wikilink decorations", () => {
  let parent: HTMLDivElement;

  beforeEach(() => {
    parent = document.createElement("div");
    document.body.appendChild(parent);
  });

  function editorWith(doc: string) {
    return createEditor(parent, doc, undefined, undefined, {
      getFiles: () => FILES,
      onOpen: () => {},
    });
  }

  it("hides [[ ]] brackets on inactive lines", () => {
    const view = editorWith("[[Garden Notes]]\nbody");
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    const firstLine = view.dom.querySelectorAll(".cm-line")[0];
    expect(firstLine?.textContent ?? "").not.toContain("[[");
    expect(firstLine?.textContent ?? "").toContain("Garden Notes");
  });

  it("shows the alias label, not the target, on inactive lines", () => {
    const view = editorWith("[[Garden Notes|the garden]]\nbody");
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    const firstLine = view.dom.querySelectorAll(".cm-line")[0];
    expect(firstLine?.textContent ?? "").toContain("the garden");
    expect(firstLine?.textContent ?? "").not.toContain("Garden Notes");
  });

  it("keeps raw markers visible on the active line", () => {
    const view = editorWith("[[Garden Notes]]\nbody");
    view.dispatch({ selection: { anchor: 0 } });
    const firstLine = view.dom.querySelectorAll(".cm-line")[0];
    expect(firstLine?.textContent ?? "").toContain("[[Garden Notes]]");
  });

  it("marks resolved links and unresolved links differently", () => {
    const view = editorWith("[[Garden Notes]] and [[Comfrey]]\nbody");
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    expect(view.dom.querySelectorAll(".cm-md-wikilink").length).toBe(2);
    expect(view.dom.querySelectorAll(".cm-md-wikilink-unresolved").length).toBe(1);
  });

  it("does not link [[text]] inside inline code", () => {
    const view = editorWith("`[[Garden Notes]]`\nbody");
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    expect(view.dom.querySelectorAll(".cm-md-wikilink").length).toBe(0);
  });
});
