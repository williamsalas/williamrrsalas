import { afterEach, describe, expect, it } from "vitest";
import { loadAnalytics } from "../analytics.ts";

function tags() {
  return document.head.querySelectorAll('script[src*="googletagmanager"]');
}

describe("loadAnalytics", () => {
  afterEach(() => {
    tags().forEach((tag) => tag.remove());
    delete window.dataLayer;
  });

  it("counts visits on the real site", () => {
    loadAnalytics("williamrrsalas.com");
    expect(tags()).toHaveLength(1);
    const commands = window.dataLayer!;
    expect(commands.map((command) => (command as IArguments)[0])).toEqual([
      "js",
      "config",
    ]);
    // Google ignores plain arrays
    expect(String(commands[0])).toBe("[object Arguments]");
  });

  it("does nothing anywhere else", () => {
    loadAnalytics();
    expect(tags()).toHaveLength(0);
    expect(window.dataLayer).toBeUndefined();
  });
});
