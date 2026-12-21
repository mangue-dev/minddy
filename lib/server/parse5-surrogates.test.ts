import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * GHSA-wp8c-jm64-5g84: two low surrogates in a row made parse5 compute a code
 * point past the Unicode range and throw. Page and comment text can hold them.
 * jsdom stays on parse5 7 (see scripts/audit.mjs), whose fix is
 * backported by the parse5 patch in patches/: without it, these tests fail.
 */
const TEXT = "a\uDC00\uDC00b \u{1F600}";

const requireFromApp = createRequire(import.meta.url);
const requireFromJsdom = createRequire(requireFromApp.resolve("jsdom"));

type Parse5 = typeof import("parse5");

function parsedText(parse5: Parse5): string {
  const [node] = parse5.parseFragment(TEXT).childNodes;
  return node && "value" in node ? node.value : "";
}

describe("parse5 accepts consecutive low surrogates", () => {
  it("in the CommonJS build jsdom loads", () => {
    expect(parsedText(requireFromJsdom("parse5") as Parse5)).toBe(TEXT);
  });

  it("in the ES module build of the same version", async () => {
    const root = dirname(dirname(dirname(requireFromJsdom.resolve("parse5"))));
    const parse5 = (await import(pathToFileURL(join(root, "dist/index.js")).href)) as Parse5;
    expect(parsedText(parse5)).toBe(TEXT);
  });

  it("through jsdom", async () => {
    const { JSDOM } = await import("jsdom");
    expect(new JSDOM(`<p>${TEXT}</p>`).window.document.querySelector("p")?.textContent).toBe(TEXT);
  });

  it("through the raw HTML step of the Markdown renderer", async () => {
    const { default: rehypeRaw } = (await import(requireFromApp.resolve("rehype-raw"))) as typeof import("rehype-raw");
    const tree = rehypeRaw()({ type: "root", children: [{ type: "raw", value: `<b>${TEXT}</b>` }] } as never, {} as never);
    expect(JSON.stringify(tree)).toContain(JSON.stringify(TEXT).slice(1, -1));
  });
});
