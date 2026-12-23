// @vitest-environment jsdom
//
// The read-only renderer shows what the editor's tables write (MIN-1260): a
// line break in a cell is `<br>`, while any other raw HTML stays out.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Markdown } from "@/components/markdown";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const render = (markdown: string) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(createElement(Markdown, null, markdown));
  return host;
};

describe("a table in read-only Markdown", () => {
  it("breaks a cell's line on <br>, in any spelling", () => {
    const cell = render("| A |\n| --- |\n| one<br>two<br/>three<BR />four |").querySelector("td");
    expect(cell?.querySelectorAll("br")).toHaveLength(3);
    expect(cell?.textContent?.replace(/\s/g, "")).toBe("onetwothreefour");
  });

  it("keeps other tags out, and <br> in code as text", () => {
    const host = render("| A |\n| --- |\n| <img src=x onerror=alert(1)><br onclick=alert(1)>`<br>` |");
    expect(host.querySelector("td img, td br, [onclick], [onerror]")).toBeNull();
    expect(host.querySelector("td code")?.textContent).toBe("<br>");
  });
});
