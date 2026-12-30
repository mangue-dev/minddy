// @vitest-environment jsdom
import DOMPurify from "dompurify";
import { describe, expect, it } from "vitest";
import { renderMermaid, sanitizeDiagram } from "@/lib/mermaid-render";

async function draw(code: string, theme: "light" | "dark" = "light"): Promise<SVGSVGElement> {
  const result = await renderMermaid(code, theme);
  if (result.status !== "ready") throw new Error(`Not drawn: ${JSON.stringify(result)}`);
  return result.svg;
}

/** Everything a reader's browser could run, follow or fetch. */
function reaches(svg: SVGSVGElement): string[] {
  const found = [...svg.querySelectorAll("a, script, image, foreignObject, style, iframe, use")].map((node) => node.tagName);
  for (const node of [svg, ...svg.querySelectorAll("*")]) {
    for (const { name, value } of node.attributes) {
      if (name === "xmlns" || name.startsWith("xmlns:")) continue;
      if (/^on/i.test(name) || /javascript:|https?:|url\(\s*["']?[^#"']/i.test(value)) found.push(`${name}=${value}`);
    }
  }
  return found;
}

describe("renderMermaid", () => {
  it("draws a diagram at its natural size", async () => {
    const svg = await draw("graph TD\n  A[Ticket] --> B[Agent]\n  B --> C[Pull request]");
    expect(svg.textContent).toContain("Pull request");
    expect(Number(svg.getAttribute("width"))).toBeGreaterThan(0);
    expect(svg.style.maxWidth).toBe("");
  });

  it("names the line of a mistake", async () => {
    expect(await renderMermaid("graph TD\n  A --> B\n  B --", "light")).toEqual({ status: "invalid", line: 3 });
    expect((await renderMermaid("not a diagram", "light")).status).toBe("invalid");
  });

  it("shows HTML as text, and keeps no script, link or outside address", async () => {
    const svg = await draw([
      "graph TD",
      '  A["<img src=x onerror=alert(1)><script>alert(1)</script>"] --> B[Docs]',
      '  B --> C[Inside]',
      '  click A "javascript:alert(1)"',
      '  click B "https://evil.example/leak"',
      '  click C "/api/account/delete"',
      '  D@{img: "https://evil.example/pixel.png"}',
    ].join("\n"));
    expect(svg.textContent).toContain("onerror");
    expect(reaches(svg)).toEqual([]);
    expect(svg.querySelector("[cursor]")).toBeNull();
  });

  it("does not let a diagram loosen its own configuration", async () => {
    const svg = await draw([
      "---",
      "config:",
      "  securityLevel: loose",
      "  theme: forest",
      "---",
      "graph TD",
      '  A --> B',
      '  click A "https://evil.example"',
    ].join("\n"));
    expect(reaches(svg)).toEqual([]);
    const plain = await draw("graph TD\n  A --> B");
    expect(svg.getAttribute("style")).toBe(plain.getAttribute("style"));
  });

  it("gives two copies of a diagram ids of their own", async () => {
    const code = "sankey-beta\n A,B,10\n B,C,5";
    const [first, second] = [await draw(code), await draw(code)];
    const ids = [first, second].flatMap((svg) => [svg, ...svg.querySelectorAll("[id]")].map((node) => node.id));
    expect(ids.length).toBeGreaterThan(2);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("writes on a box the author colored in ink that reads on it in the dark theme", async () => {
    const code = "graph TD\n  A[Label]\n  style A fill:#f9f";
    const ink = (svg: SVGSVGElement) => svg.querySelector("text")?.closest("[fill]")?.getAttribute("fill");
    expect(ink(await draw(code, "dark"))).toBe("#000000");
  });
});

describe("sanitizeDiagram", () => {
  it("cleans markup that Mermaid would have let through", () => {
    const svg = sanitizeDiagram(DOMPurify, [
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script>',
      '<style>@import "https://evil.example";</style>',
      '<a href="https://evil.example"><text>Kept</text></a>',
      '<image href="https://evil.example/a.png"/>',
      '<rect fill="url(https://evil.example/a.svg#x)" stroke="url(#grad)"/>',
      '<rect style="filter: url( \'//evil.example/f.svg#x\' )"/></svg>',
    ].join(""));
    expect(svg).not.toBeNull();
    expect(reaches(svg!)).toEqual([]);
    expect(svg!.textContent).toBe("Kept");
    expect(svg!.querySelector("rect")?.getAttribute("stroke")).toBe("url(#grad)");
  });

  it("drops the other ways CSS can name an address", () => {
    const svg = sanitizeDiagram(DOMPurify, [
      '<svg xmlns="http://www.w3.org/2000/svg">',
      '<rect style="mask-image: image-set(\'//evil.example/a\' 1x)"/>',
      String.raw`<rect fill="u\72l(//evil.example/b)"/>`,
      '<rect style="fill: #f9f"/></svg>',
    ].join(""));
    expect(svg!.outerHTML).not.toContain("evil");
    expect(svg!.querySelector("rect:last-child")?.getAttribute("style")).toContain("#f9f");
  });

  it("refuses markup that is not a drawing", () => {
    expect(sanitizeDiagram(DOMPurify, "<p>Hello</p>")).toBeNull();
  });
});
