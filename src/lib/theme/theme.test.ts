import { describe, it, expect, beforeEach, vi } from "vitest";
import { applyAppearance, applyTheme, savedTheme, saveTheme } from "./theme";

describe("applyAppearance", () => {
  it("sets data-appearance to 'light' when explicitly light", () => {
    document.documentElement.removeAttribute("data-appearance");
    applyAppearance("light");
    expect(document.documentElement.getAttribute("data-appearance")).toBe("light");
  });

  it("sets data-appearance to 'dark' when explicitly dark", () => {
    applyAppearance("dark");
    expect(document.documentElement.getAttribute("data-appearance")).toBe("dark");
  });

  it("removes data-appearance when system", () => {
    document.documentElement.setAttribute("data-appearance", "dark");
    applyAppearance("system");
    expect(document.documentElement.hasAttribute("data-appearance")).toBe(false);
  });
});

describe("applyTheme", () => {
  it("sets data-theme when applyTheme is called", () => {
    applyTheme("amber");
    expect(document.documentElement.getAttribute("data-theme")).toBe("amber");
    applyTheme("verdure");
    expect(document.documentElement.getAttribute("data-theme")).toBe("verdure");
    applyTheme("smoke");
    expect(document.documentElement.getAttribute("data-theme")).toBe("smoke");
  });
});

describe("theme choice (asked once on first launch)", () => {
  // Node 25+ shadows jsdom's localStorage with its own, which is undefined without a file.
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
  });

  it("has no saved theme on first launch, so the picker shows", () => {
    expect(savedTheme()).toBeNull();
  });

  it("remembers the picked theme", () => {
    saveTheme("verdure");
    expect(savedTheme()).toBe("verdure");
  });

  it("treats an unknown stored value as not chosen", () => {
    localStorage.setItem("markdusk.theme.v1", "neon");
    expect(savedTheme()).toBeNull();
  });
});
