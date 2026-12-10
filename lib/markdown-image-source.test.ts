import { describe, expect, it } from "vitest";
import { isAutoloadImageSrc } from "./markdown-image-source";

// Text from Numo or anonymous visitors must not make the reader's browser
// call a server its author chose (MIN-1106).
describe("isAutoloadImageSrc", () => {
  it.each([
    "/api/attachments/file?path=projects%2Fp%2Fa.png",
    "/api/projects/p1/pages/files/f1",
    "/documentation/en/figures/board.png",
    "data:image/png;base64,iVBORw0KGgo=",
    "blob:https://www.minddy.app/123",
  ])("loads minddy's own image %s", (src) => {
    expect(isAutoloadImageSrc(src)).toBe(true);
  });

  it.each([
    "https://attacker.example/pixel.png?q=secret",
    "//attacker.example/pixel.png",
    "/api/markdown-link-icon?url=https://data.attacker.example",
    "/documentation/../api/markdown-link-icon?url=x",
    "http://localhost/a.png",
    undefined,
  ])("shows %s as a link instead", (src) => {
    expect(isAutoloadImageSrc(src)).toBe(false);
  });
});
