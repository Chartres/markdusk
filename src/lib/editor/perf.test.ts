import { describe, it, expect, beforeEach } from "vitest";
import { createEditor } from "./editor";

describe("editor perf", () => {
  let parent: HTMLDivElement;
  beforeEach(() => {
    parent = document.createElement("div");
    document.body.appendChild(parent);
  });

  it("handles 200 keystrokes on a 100KB doc within budget", () => {
    const seed = "para\n\n".repeat(20_000); // ~120KB
    const view = createEditor(parent, seed);
    const samples: number[] = [];
    let pos = 0;
    for (let i = 0; i < 200; i++) {
      const t0 = performance.now();
      view.dispatch({ changes: { from: pos, insert: "x" } });
      samples.push(performance.now() - t0);
      pos += 1;
    }
    samples.sort((a, b) => a - b);
    const p95 = samples[Math.floor(samples.length * 0.95)];
    // jsdom is slower than real WebKit; budget is generous.
    expect(p95).toBeLessThan(40);
  });

  it("opens a >1MB markdown doc and stays responsive (large-file mode, M3.5)", () => {
    // ~1.4MB of realistic structure: headings, prose, lists, code fences.
    const section =
      "## Section\n\nSome prose with **bold** and a [[link]].\n\n- item one\n- item two\n\n```js\nconst x = 1;\n```\n\n";
    const seed = section.repeat(14_000);
    expect(seed.length).toBeGreaterThan(1_000_000);

    const t0 = performance.now();
    const view = createEditor(parent, seed);
    const mountMs = performance.now() - t0;
    // CM6 parses lazily; mount must not scale with doc size. jsdom-generous.
    expect(mountMs).toBeLessThan(1500);

    const samples: number[] = [];
    for (let i = 0; i < 50; i++) {
      const t = performance.now();
      view.dispatch({ changes: { from: i, insert: "x" } });
      samples.push(performance.now() - t);
    }
    samples.sort((a, b) => a - b);
    const p95 = samples[Math.floor(samples.length * 0.95)];
    expect(p95).toBeLessThan(60);
  });
});
