import { readFileSync } from "node:fs";
import path from "node:path";

import ts from "typescript-api";
import { describe, expect, it } from "vitest";

/**
 * An update closes the main window before the app quits. While `main.ts` kept
 * the closed window, every `if (!mainWindow)` guard let calls through to it.
 * They throw "Object has been destroyed", and the one in `before-quit` left the
 * app running without a window while the update waited for it to exit.
 */
const MAIN = path.resolve(__dirname, "../../desktop/src/main.ts");

/** The bodies of the `window.on("closed", …)` listeners. */
function closedListeners(source: ts.SourceFile): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) && node.expression.getText(source) === "window.on" &&
      ts.isStringLiteral(node.arguments[0]) && node.arguments[0].text === "closed"
    ) found.push(node.arguments[1].getText(source));
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("desktop main window", () => {
  it("is forgotten once closed, unless another window replaced it", () => {
    const source = ts.createSourceFile(MAIN, readFileSync(MAIN, "utf8"), ts.ScriptTarget.Latest, true);
    expect(closedListeners(source).filter((body) => body.includes("if (mainWindow === window) mainWindow = null;"))).toHaveLength(1);
  });
});
