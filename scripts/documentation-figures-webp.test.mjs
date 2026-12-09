import assert from "node:assert/strict";
import { test } from "node:test";
import { rewriteFigureReferences } from "./documentation-figures-webp.mjs";

test("points only converted manual figures at their WebP copy", () => {
  const converted = new Set(["en/issues-workflow", "pt-BR/issues-workflow"]);
  const text = [
    "src: /documentation/en/issues-workflow.png",
    "![Board](/documentation/pt-BR/issues-workflow.png)",
    "![Other](/documentation/en/not-converted.png)",
    "![Diagram](/documentation/en/issues-workflow.svg)",
    "/documentation/en/issues-workflow.pngx",
  ].join("\n");
  assert.equal(rewriteFigureReferences(text, converted), [
    "src: /documentation/en/issues-workflow.webp",
    "![Board](/documentation/pt-BR/issues-workflow.webp)",
    "![Other](/documentation/en/not-converted.png)",
    "![Diagram](/documentation/en/issues-workflow.svg)",
    "/documentation/en/issues-workflow.pngx",
  ].join("\n"));
});
