import { describe, expect, it } from "vitest";
import page from "../../public/404.html?raw";

/** Runs the redirect in 404.html, as if this address had no file. */
function redirect(address: string): string {
  const { pathname, search, hash } = new URL(address, "https://example.com");
  const script = /<script>([\s\S]*)<\/script>/.exec(page)![1];
  let target = "";
  new Function("window", script)({
    location: {
      pathname,
      search,
      hash,
      replace: (to: string) => (target = to),
    },
  });
  return target;
}

describe("404.html", () => {
  it.each([
    ["/btc/", "/btc"],
    ["/BTC", "/btc"],
    ["/about/", "/about"],
    ["/atlas/", "/atlas"],
    ["/about/?a=1#b", "/about?a=1#b"],
    ["/nope", "/"],
    ["/fish/nope", "/"],
  ])("sends %s to %s", (from, to) => {
    expect(redirect(from)).toBe(to);
  });

  it("never sends an address to itself", () => {
    expect(redirect("/btc")).toBe("/");
  });
});
