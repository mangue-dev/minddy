import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import ts from "typescript-api";
import { expect, it } from "vitest";

/**
 * A `loading.tsx` renders on the server, with every module it reaches before a
 * "use client" boundary. A hook exported by a client module is only a reference
 * there: calling it throws while the page loads, in a compiled build, and no
 * type check or component test sees it (MIN-1378).
 */
const ROOT = resolve(import.meta.dirname, "..");
const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function resolveLocal(from: string, specifier: string): string | null {
  const base = specifier.startsWith("@/") ? resolve(ROOT, specifier.slice(2))
    : specifier.startsWith(".") ? resolve(dirname(from), specifier) : null;
  if (!base) return null;
  return EXTENSIONS.map((extension) => base + extension)
    .find((file) => /\.tsx?$/.test(file) && existsSync(file)) ?? null;
}

function parse(file: string) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const [first] = source.statements;
  const isClient = !!first && ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) && first.expression.text === "use client";
  const imports: { target: string; names: string[] }[] = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    if (!statement.moduleSpecifier) continue;
    const clause = ts.isImportDeclaration(statement) ? statement.importClause : undefined;
    if (clause?.isTypeOnly || (ts.isExportDeclaration(statement) && statement.isTypeOnly)) continue;
    const target = resolveLocal(file, (statement.moduleSpecifier as ts.StringLiteral).text);
    if (!target) continue;
    const bindings = clause?.namedBindings;
    const names = bindings && ts.isNamedImports(bindings)
      ? bindings.elements.filter((element) => !element.isTypeOnly).map((element) => element.name.text) : [];
    imports.push({ target, names });
  }
  const calls = new Set<string>();
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) calls.add(node.expression.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { isClient, imports, calls };
}

/** Client hooks called by the modules `entry` renders on the server. */
function clientHooksCalledOnServer(entry: string): string[] {
  const found: string[] = [];
  const seen = new Set([entry]);
  const queue = [entry];
  while (queue.length) {
    const file = queue.shift()!;
    const { isClient, imports, calls } = parse(file);
    if (isClient) continue;
    for (const { target, names } of imports) {
      const hooks = names.filter((name) => /^use[A-Z]/.test(name) && calls.has(name));
      if (hooks.length && parse(target).isClient) {
        found.push(...hooks.map((hook) => `${relative(ROOT, file)} calls ${hook}()`));
      }
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
  return found;
}

const LOADING_FILES = globSync("app/**/loading.tsx", { cwd: ROOT });

it("finds the route loading files", () => {
  expect(LOADING_FILES.length).toBeGreaterThan(0);
});

it.each(LOADING_FILES)("%s calls no client hook on the server", (file) => {
  expect(clientHooksCalledOnServer(resolve(ROOT, file))).toEqual([]);
});
