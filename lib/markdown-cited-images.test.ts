import { describe, expect, it } from "vitest";
import { CITED_IMAGE_MARKER, citedImageIndex, withCitedImages } from "./markdown-cited-images";

const shot = { name: "docs/shot.png", src: "docs/shot.png", preview: "data:image/png;base64,AAAA" };

describe("withCitedImages", () => {
  it("points each local image reference to a marker, with its preview or its file name", () => {
    const { text, refs } = withCitedImages(
      "![Login](docs/shot.png) and ![](/Users/someone/repo/out/b.png) and <img src=\"file:///tmp/c.png\" alt=\"C\">",
      [shot],
    );
    expect(text).toBe(
      `![Login](${CITED_IMAGE_MARKER}0) and ![](${CITED_IMAGE_MARKER}1) and <img src="${CITED_IMAGE_MARKER}2" alt="C">`,
    );
    expect(refs).toEqual([
      { image: shot, name: "docs/shot.png", alt: "Login" },
      // No preview: the file name alone, never the path.
      { image: null, name: "b.png", alt: "" },
      { image: null, name: "c.png", alt: "C" },
    ]);
  });

  it("shows a link to an image file as the image, and leaves other links and web images alone", () => {
    const { text, refs } = withCitedImages(
      "[the shot](docs/shot.png), [the spec](docs/spec.md), ![web](https://example.com/a.png)",
      [shot],
    );
    expect(text).toBe(
      `![the shot](${CITED_IMAGE_MARKER}0), [the spec](docs/spec.md), ![web](https://example.com/a.png)`,
    );
    expect(refs).toHaveLength(1);
  });

  it("leaves the files minddy serves alone, next to a path on disk (MIN-1353)", () => {
    const stored = [
      "![Upload](/api/attachments/file?path=projects%2Fp1%2Fshot.png)",
      "![Page](/api/projects/p1/pages/files/f1)",
      "<img src=\"/api/attachments/file?path=projects%2Fp1%2Fshot.png\" alt=\"Tag\">",
    ].join("\n");
    expect(withCitedImages(stored, [shot])).toEqual({ text: stored, refs: [] });
    const { text, refs } = withCitedImages(`${stored}\n![Disk](/Users/someone/repo/api/b.png)`, [shot]);
    expect(text).toBe(`${stored}\n![Disk](${CITED_IMAGE_MARKER}0)`);
    expect(refs).toEqual([{ image: null, name: "b.png", alt: "Disk" }]);
  });

  it("leaves code as written", () => {
    const source = "```md\n![a](docs/shot.png)\n```\nand `![b](b.png)`";
    expect(withCitedImages(source, [shot])).toEqual({ text: source, refs: [] });
  });

  it("reads a marker back, and nothing else", () => {
    expect(citedImageIndex(`${CITED_IMAGE_MARKER}3`)).toBe(3);
    expect(citedImageIndex(`${CITED_IMAGE_MARKER}x`)).toBeUndefined();
    expect(citedImageIndex("docs/shot.png")).toBeUndefined();
  });
});
