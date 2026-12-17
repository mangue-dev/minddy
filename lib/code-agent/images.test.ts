import { describe, expect, it } from "vitest";
import {
  base64Of, codeFilesText, fileUrlOf, imageMimeOfPath, imageReferences, isInlineImage, localImagePath,
  namedImagePaths,
} from "./images";

describe("code agent images", () => {
  it("finds the images a text cites, in any of the forms an agent writes", () => {
    expect(imageReferences([
      "![a](docs/a.png)", "![b](<docs/my b.png> \"B\")", "<img src='c.jpg' alt='c'>",
      "[d](out/d.webp)", "[spec](docs/spec.md)", "[site](https://example.com/e.png)", "![a again](docs/a.png)",
    ].join("\n"))).toEqual(["docs/a.png", "docs/my b.png", "c.jpg", "out/d.webp"]);
  });

  it("reads a path or a file URL from disk, never a web address", () => {
    expect(localImagePath("file:///Users/someone/my%20shot.png")).toBe("/Users/someone/my shot.png");
    expect(localImagePath("docs/a%20b.png")).toBe("docs/a b.png");
    expect(localImagePath("C:\\shots\\a.png")).toBe("C:\\shots\\a.png");
    expect(localImagePath("https://example.com/a.png")).toBeNull();
    expect(localImagePath("data:image/png;base64,AAAA")).toBeNull();
  });

  it("knows the image types a preview can be made of", () => {
    expect(imageMimeOfPath("a/B.JPG")).toBe("image/jpeg");
    expect(imageMimeOfPath("a.png?raw=1")).toBe("image/png");
    expect(imageMimeOfPath("a.svg")).toBeNull();
  });

  it("sends a small image inline, and lists every file by its path", () => {
    expect(isInlineImage({ mime: "image/png", data: new Uint8Array(10) })).toBe(true);
    expect(isInlineImage({ mime: "image/bmp", data: new Uint8Array(10) })).toBe(false);
    expect(isInlineImage({ mime: "image/png", data: new Uint8Array(4_000_000) })).toBe(false);
    expect(base64Of(new Uint8Array([104, 105]))).toBe("aGk=");
    expect(fileUrlOf("C:\\files\\a b#1.png")).toBe("file:///C:/files/a%20b%231.png");
    expect(codeFilesText([])).toBe("");
    expect(codeFilesText([{ path: "/data/s1/a.png", mime: "image/png" }, { path: "/data/s1/notes.txt", mime: "text/plain" }]))
      .toBe("\n\nAttached files:\n- /data/s1/a.png (image/png)\n- /data/s1/notes.txt (text/plain)");
  });

  it("finds the image paths a message names, bare or linked, and only absolute ones", () => {
    expect(namedImagePaths(
      "Attach /Users/me/out/inbox.png. Also `docs/rel.png`, file:///tmp/a%20b.webp, ![c](/c/c.jpg) and /notes/readme.md",
    )).toEqual(["/c/c.jpg", "/Users/me/out/inbox.png", "/tmp/a b.webp"]);
  });
});

