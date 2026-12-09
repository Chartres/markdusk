import { describe, it, expect, beforeEach } from "vitest";
import { Text } from "@codemirror/state";
import { createEditor } from "./editor";
import { findFrontmatter } from "./frontmatter";

const DOC = `---
title: Tincture of Dusk
tags: [herbal, nocturne]
draft: true
---

# Body

prose`;

describe("findFrontmatter", () => {
  it("finds a leading YAML block and its keys", () => {
    const block = findFrontmatter(Text.of(DOC.split("\n")));
    expect(block).not.toBeNull();
    expect(block!.from).toBe(0);
    expect(block!.keys).toEqual(["title", "tags", "draft"]);
    expect(block!.title).toBe("Tincture of Dusk");
  });

  it("returns null when the doc does not start with ---", () => {
    expect(findFrontmatter(Text.of(["# Heading", "---", "body"]))).toBeNull();
  });

  it("returns null for an unterminated block", () => {
    expect(findFrontmatter(Text.of(["---", "title: x", "body"]))).toBeNull();
  });

  it("accepts ... as a closing fence", () => {
    const block = findFrontmatter(Text.of(["---", "title: x", "...", "body"]));
    expect(block).not.toBeNull();
  });
});

describe("frontmatter pill in the editor", () => {
  let parent: HTMLDivElement;

  beforeEach(() => {
    parent = document.createElement("div");
    document.body.appendChild(parent);
  });

  it("collapses front matter to a pill when the cursor is in the body", () => {
    const view = createEditor(parent, DOC);
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    const pill = view.dom.querySelector(".cm-md-frontmatter-pill");
    expect(pill).not.toBeNull();
    expect(pill!.textContent).toContain("Tincture of Dusk");
    expect(pill!.textContent).toContain("3 fields");
  });

  it("expands to raw YAML when the cursor enters the block", () => {
    const view = createEditor(parent, DOC);
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".cm-md-frontmatter-pill")).toBeNull();
    expect(view.dom.querySelectorAll(".cm-md-frontmatter-line").length).toBe(5);
    expect(view.dom.textContent).toContain("title: Tincture of Dusk");
  });

  it("never rewrites the document — zero-edit round-trip is byte-identical", () => {
    const view = createEditor(parent, DOC);
    // Collapse, expand, collapse again — purely decoration churn.
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    view.dispatch({ selection: { anchor: 0 } });
    view.dispatch({ selection: { anchor: view.state.doc.length } });
    expect(view.state.doc.toString()).toBe(DOC);
  });
});
