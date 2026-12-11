// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MetaList } from "./meta-list";

/** The rendered text as a copy or a screen reader gets it, read by the DOM. */
function text(html: string) {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root.textContent;
}

describe("MetaList", () => {
  it("keeps a word boundary between facts without drawing a glyph", () => {
    const html = renderToStaticMarkup(<MetaList items={["GitHub", "mangue-dev", "3 projects"]} />);
    expect(text(html)).toBe("GitHub mangue-dev 3 projects");
    expect(html).not.toMatch(/[·•]/);
  });

  it("skips empty facts so no gap is left behind", () => {
    const html = renderToStaticMarkup(<MetaList items={["main", null, false, "", undefined, "demo"]} />);
    expect(text(html)).toBe("main demo");
  });

  it("renders nothing when every fact is empty", () => {
    expect(renderToStaticMarkup(<MetaList items={[null, ""]} />)).toBe("");
  });
});
