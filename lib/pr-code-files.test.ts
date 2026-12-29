import { describe, expect, it } from "vitest";
import type { PullRequestFile } from "./pull-request-contract";
import { isReviewableCodeFile, selectCodeFiles } from "./pr-code-files";

describe("isReviewableCodeFile", () => {
  it.each([
    "app/api/issues/route.ts", "src/main.rs", "cmd/server/main.go", "app/models/user.rb", "index.html",
    "supabase/migrations/1_init.sql", "Dockerfile", "scripts/install.sh", ".github/workflows/ci.yml",
    "package.json", "vercel.json", "firestore.rules", ".env.example", "Makefile", "src/latest.cs", "src/Contest.java",
    "lib/unknown.zig", "scripts/build-desktop.mjs", "i18n/config.ts", "infra/main.tf",
    // A word of the address, not a folder of tests or of build output.
    "app/api/connections/[id]/test/route.ts", "app/(app)/build/page.tsx", "src/routes/vendor/+page.server.ts",
    "pages/api/test/index.ts", "server/routes/coverage/list.js",
  ])("reads %s", (name) => expect(isReviewableCodeFile(name)).toBe(true));

  it.each([
    ["image", "public/logo.png"], ["vector image", "public/logo.svg"], ["video", "video/out/film.mp4"],
    ["video", "a/clip.m4v"], ["sound", "a/ring.opus"], ["font", "public/inter.woff2"], ["archive", "a/b.zip"],
    ["PDF", "docs/a.pdf"], ["Markdown", "README.md"], ["Markdown", "content/a.mdx"], ["text", "notes.txt"],
    ["text", "a.rst"], ["data", "seed.csv"], ["license", "LICENSE"],
    ["lockfile", "package-lock.json"], ["lockfile", "pnpm-lock.yaml"], ["lockfile", "web/yarn.lock"],
    ["lockfile", "Cargo.lock"], ["lockfile", "go.sum"],
    ["minified", "public/app.min.js"], ["source map", "public/app.js.map"], ["snapshot", "a/__snapshots__/x.snap"],
    ["generated", "api/user.pb.go"], ["generated", "types/db.generated.ts"],
    ["build output", "dist/index.js"], ["build output", "web/build/main.js"], ["dependency", "vendor/a/b.go"],
    ["dependency", "node_modules/a/index.js"],
    ["translation catalog", "messages/fr.json"], ["translation catalog", "config/locales/fr.yml"],
    ["data JSON", "lib/data/countries.json"],
    ["test", "lib/a.test.ts"], ["test", "pkg/a_test.go"], ["test", "tests/test_views.py"], ["test", "spec/user_spec.rb"],
    ["test", "src/UserServiceTest.java"], ["test", "e2e/login.ts"], ["test", "app/api/users/test/helpers.ts"],
    ["test", "app/api/users/test/route.test.ts"], ["test", "tests/routes/users.ts"], ["test", "pages/__tests__/index.tsx"],
    ["build output", ".next/server/app/page.js"], ["build output", "dist/error.js"], ["dependency", "node_modules/a/route.js"],
  ])("leaves out a %s: %s", (_, name) => expect(isReviewableCodeFile(name)).toBe(false));
});

describe("selectCodeFiles", () => {
  const entry = (filename: string, over: Partial<PullRequestFile> = {}) =>
    ({ filename, status: "modified", additions: 1, deletions: 0, patch: "@@ -1 +1 @@\n+a", ...over });

  it("reads changed code only", () => {
    const { readable, unreadable } = selectCodeFiles([
      entry("a.ts"), entry("gone.ts", { status: "removed" }), entry("README.md"),
      entry("moved.ts", { status: "renamed", additions: 0, patch: undefined }),
      entry("pkg/__init__.py", { status: "added", additions: 0, patch: undefined }),
      entry("moved-and-changed.ts", { status: "renamed" }),
    ]);
    expect(readable.map((file) => file.filename)).toEqual(["a.ts", "moved-and-changed.ts"]);
    expect(unreadable).toEqual([]);
  });

  it("counts a code file whose diff the forge withheld as not read", () => {
    const { unreadable } = selectCodeFiles([
      entry("huge.ts", { additions: 20_000, patch: undefined }),
      entry("gitlab.ts", { additions: 0, patch: undefined, patch_withheld: true }),
      entry("huge.png", { additions: 0, patch: undefined }),
    ]);
    expect(unreadable).toEqual(["huge.ts", "gitlab.ts"]);
  });
});
