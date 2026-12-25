import { describe, expect, it } from "vitest";
import { commandIntent } from "./command-intent";

describe("commandIntent", () => {
  it.each([
    ["rg -n 'useThing' lib | head -20", { kind: "search", query: "useThing" }],
    ["grep -rn --include='*.ts' \"a b\" . 2>/dev/null", { kind: "search", query: "a b" }],
    ["cd app && grep -A 3 foo x.ts", { kind: "search", query: "foo" }],
    ["find . -name '*.tsx' | sort", { kind: "search", query: "*.tsx" }],
    ["sed -n '1,40p' lib/a.ts", { kind: "read", path: "lib/a.ts" }],
    ["cat a.ts; echo ---; cat b.ts", { kind: "read", path: "a.ts, b.ts" }],
    ["head -n 20 a.ts 2>&1", { kind: "read", path: "a.ts" }],
    ["sed -i '' 's/a/b/' lib/a.ts", { kind: "edit", path: "lib/a.ts" }],
    ["sed -i -e 's/a/b/' lib/a.ts && cat lib/a.ts", { kind: "edit", path: "lib/a.ts" }],
    ["ls -la", { kind: "list", path: null }],
    ["ls components/ui", { kind: "list", path: "components/ui" }],
    ["cd app", { kind: "folder", path: "app" }],
    ["sleep 2m", { kind: "wait", seconds: 120 }],
    ["sleep 5 && git status --short", { kind: "git", subject: "status" }],
    ["git --no-pager diff --stat", { kind: "git", subject: "changes" }],
  ])("recognizes %s", (command, intent) => {
    expect(commandIntent(command)).toEqual(intent);
  });

  it.each([
    "npm test",
    "cat a.ts && rm -rf build",
    "cat a.ts | sh",
    "cat a.ts > b.ts",
    "cat <<EOF",
    "grep foo $(rm x)",
    "cat \"`rm x`\"",
    "find . -name '*.o' -delete",
    "find . -exec rm {} +",
    "rg --pre ./run foo",
    "sed 's/a/b/w out' a.ts",
    "git diff --output=x",
    "git commit -m x",
    "FOO=1 cat a",
    "ls & rm x",
    "ls && cat a.ts",
    "grep 'open",
    "",
  ])("leaves %s to be quoted", (command) => {
    expect(commandIntent(command)).toBeNull();
  });
});
