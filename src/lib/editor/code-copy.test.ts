import { describe, it, expect } from "vitest";
import { fenceInner, stripBackticks } from "./code-copy";

describe("fenceInner", () => {
  it("strips opening and closing backtick fences", () => {
    expect(fenceInner("```js\nconst a = 1;\nconst b = 2;\n```")).toBe(
      "const a = 1;\nconst b = 2;",
    );
  });
  it("handles tilde fences and blank inner lines", () => {
    expect(fenceInner("~~~\nfoo\n\nbar\n~~~")).toBe("foo\n\nbar");
  });
  it("keeps a trailing line that is not a bare fence", () => {
    expect(fenceInner("```\nx\n```y")).toBe("x\n```y");
  });
});

describe("stripBackticks", () => {
  it("strips single backticks", () => {
    expect(stripBackticks("`code`")).toBe("code");
  });
  it("strips GFM padding space around backtick content", () => {
    expect(stripBackticks("`` `nested` ``")).toBe("`nested`");
  });
  it("returns input unchanged when unbalanced", () => {
    expect(stripBackticks("`oops")).toBe("`oops");
  });
});
