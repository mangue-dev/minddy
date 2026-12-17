import { readFileSync } from "node:fs";
import path from "node:path";

import ts from "typescript-api";
import { describe, expect, it } from "vitest";

/**
 * Electron derives the data folder from the app's name the first time
 * `app.getPath` is read. A read while `main.ts` loads, before
 * `app.setName`, fixes it under the package name (`minddy-desktop`): another
 * profile, so the person finds themself signed out, with no linked folder
 * and no preferences. The MIN-1203 attachments store did exactly that.
 */
const MAIN = path.resolve(__dirname, "../../desktop/src/main.ts");

/** `app.getPath(…)` calls that run as the module loads, before `node` ends. */
function eagerGetPathCalls(source: ts.SourceFile, before: number): number[] {
  const found: number[] = [];
  const visit = (node: ts.Node) => {
    if (node.pos >= before) return;
    // A function body runs later, when called.
    if (ts.isFunctionLike(node)) return;
    if (ts.isCallExpression(node) && node.expression.getText(source) === "app.getPath") {
      found.push(source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
    }
    ts.forEachChild(node, visit);
  };
  for (const statement of source.statements) visit(statement);
  return found;
}

describe("desktop shell startup", () => {
  it("reads no app path before naming the app", () => {
    const text = readFileSync(MAIN, "utf8");
    const source = ts.createSourceFile(MAIN, text, ts.ScriptTarget.Latest, true);
    const setName = source.statements.find((statement) => statement.getText(source).startsWith("app.setName("));
    expect(setName).toBeDefined();
    expect(eagerGetPathCalls(source, setName!.pos)).toEqual([]);
  });
});
