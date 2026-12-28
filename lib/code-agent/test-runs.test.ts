import { describe, expect, it } from "vitest";
import { codeBackgroundCommands } from "./background-commands";
import { codeEventSchema, type CodeEvent } from "./events";
import { codeTestRuns, cutTestReport, isTestCommand, readTestReport, TEST_FAILURES_MAX, testRunState } from "./test-runs";

describe("isTestCommand", () => {
  it.each([
    "npm test",
    "npm t",
    "npm run -s test:tooling 2>&1 | tail -8",
    "pnpm --filter web test:unit",
    "bun test",
    "npx vitest run lib/plan.test.ts 2>&1 | tail -20",
    "cd web && NODE_ENV=test ./node_modules/.bin/jest --ci",
    "npm run lint && npx vitest run",
    "for i in 1 2 3; do npx vitest run a.test.ts; done",
    "timeout 120 npx playwright test",
    "node --test scripts/*.test.mjs",
    "uv run pytest -q",
    "python3 -m pytest tests",
    "python manage.py test",
    "cargo +nightly test",
    "go test ./...",
    "./gradlew :app:testDebugUnitTest",
    "bundle exec rspec",
    "bash -lc 'npm test'",
    "cat > a.test.ts <<'E'\nE\nnpx vitest run a.test.ts",
    "echo \"lint -> $?\"; npx vitest run",
  ])("recognizes %s", (command) => expect(isTestCommand(command)).toBe(true));

  it.each([
    "npm run dev",
    "npm run build",
    "cat lib/plan.test.ts",
    "rg vitest package.json",
    "git commit -m 'npm test'",
    "npx vitest --version",
    "npx jest --listTests",
    "cat > run.sh <<'E'\nnpm test\nE",
    "go build ./...",
    "node scripts/test-data.mjs",
  ])("leaves out %s", (command) => expect(isTestCommand(command)).toBe(false));
});

describe("readTestReport", () => {
  it("reads Vitest, colors included, and names what failed", () => {
    const output = [
      "\u001b[41m\u001b[1m FAIL \u001b[22m\u001b[49m lib/a.test.ts\u001b[2m > \u001b[22mlogin\u001b[2m > \u001b[22mexpires",
      "AssertionError: expected 5 passed to be 6",
      "\u001b[2m Test Files \u001b[22m \u001b[31m1 failed\u001b[39m | \u001b[32m3 passed\u001b[39m (4)",
      "\u001b[2m      Tests \u001b[22m \u001b[31m1 failed\u001b[39m | \u001b[32m40 passed\u001b[39m | 2 skipped | 1 todo (44)",
      "\u001b[2m   Duration \u001b[22m 2.13s\u001b[2m (tests 61%)\u001b[22m",
    ].join("\n");
    expect(readTestReport(output)).toEqual({
      passed: 40, failed: 1, skipped: 3, durationMs: 2_130, failures: ["lib/a.test.ts > login > expires"],
    });
  });

  it("says that a file did not load when no test failed", () => {
    expect(readTestReport(" FAIL  lib/a.test.ts [ lib/a.test.ts ]\n Test Files  1 failed (1)\n      Tests  no tests\n")).toEqual({
      passed: 0, failed: 0, skipped: 0, failedFiles: 1, failures: ["lib/a.test.ts [ lib/a.test.ts ]"],
    });
  });

  it.each([
    ["Jest", "  ● cart › adds\n\n  ● cart › adds\nTest Suites: 1 failed, 2 passed, 3 total\nTests:       1 failed, 2 skipped, 40 passed, 43 total\nTime:        3.2 s, estimated 4 s",
      { passed: 40, failed: 1, skipped: 2, durationMs: 3_200, failures: ["cart › adds"] }],
    ["Node.js", "✖ suite\nℹ tests 5\nℹ suites 1\nℹ pass 4\nℹ fail 1\nℹ cancelled 0\nℹ skipped 0\nℹ todo 0\nℹ duration_ms 57.2\n✖ failing tests:\n✖ adds (1.2ms)",
      { passed: 4, failed: 1, skipped: 0, durationMs: 57, failures: ["adds"] }],
    ["TAP", "not ok 3 - adds\n# tests 5\n# pass 4\n# fail 1\n# duration_ms 57",
      { passed: 4, failed: 1, skipped: 0, durationMs: 57, failures: ["adds"] }],
    ["pytest", "FAILED tests/test_a.py::test_x - AssertionError: no\n=== 1 failed, 40 passed, 2 skipped, 1 warning in 3.21s ===",
      { passed: 40, failed: 1, skipped: 2, durationMs: 3_210, failures: ["tests/test_a.py::test_x"] }],
    ["unittest", "FAIL: test_x (a.T)\nRan 5 tests in 0.003s\n\nFAILED (failures=1, skipped=1)",
      { passed: 3, failed: 1, skipped: 1, durationMs: 3, failures: ["test_x (a.T)"] }],
    ["Cargo", "test a::b ... FAILED\ntest result: FAILED. 4 passed; 1 failed; 1 ignored; 0 measured; 0 filtered out; finished in 0.05s",
      { passed: 4, failed: 1, skipped: 1, durationMs: 50, failures: ["a::b"] }],
    ["Go", "--- PASS: TestA (0.00s)\n--- FAIL: TestB (0.00s)\nFAIL", { passed: 1, failed: 1, skipped: 0, failures: ["TestB"] }],
    ["Playwright", "  1) [chromium] › a.spec.ts:3:1 › logs in ─────\n  1 failed\n  2 skipped\n  5 passed (3.2s)",
      { passed: 5, failed: 1, skipped: 2, durationMs: 3_200, failures: ["[chromium] › a.spec.ts:3:1 › logs in"] }],
    ["Bun", "(fail) cart > adds [1.00ms]\n\n 5 pass\n 1 fail\nRan 6 tests across 1 files. [12.00ms]",
      { passed: 5, failed: 1, skipped: 0, durationMs: 12, failures: ["cart > adds"] }],
    ["RSpec", "Finished in 0.5 seconds (files took 1 second to load)\n5 examples, 1 failure, 1 pending\nrspec ./a_spec.rb:3 # Cart adds",
      { passed: 3, failed: 1, skipped: 1, durationMs: 500, failures: ["./a_spec.rb:3 # Cart adds"] }],
    ["PHPUnit", "1) CartTest::testAdds\nTests: 5, Assertions: 10, Failures: 1.", { passed: 4, failed: 1, skipped: 0, failures: ["CartTest::testAdds"] }],
    [".NET", "  Failed Adds [1 ms]\nFailed!  - Failed:     1, Passed:     5, Skipped:     0, Total:     6, Duration: 12 ms - a.dll (net9.0)",
      { passed: 5, failed: 1, skipped: 0, durationMs: 12, failures: ["Adds"] }],
    ["Maven", "[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.1 s\n[ERROR] Tests run: 5, Failures: 1, Errors: 0, Skipped: 1",
      { passed: 3, failed: 1, skipped: 1 }],
    ["Swift Testing", "✘  Test adds() failed after 0.1 seconds with 1 issue.\n✘  Test run with 3 tests in 1 suite failed after 0.2 seconds with 1 issue.",
      { passed: 2, failed: 1, skipped: 0, durationMs: 200, failures: ["adds()"] }],
  ])("reads %s", (_, output, report) => expect(readTestReport(output)).toEqual(report));

  it("adds up the suites one command ran", () => {
    expect(readTestReport("      Tests  3 passed (3)\n# tests 5\n# pass 4\n# fail 1")).toMatchObject({ passed: 7, failed: 1 });
  });

  it("says nothing when the output holds no total", () => {
    expect(readTestReport("")).toBeNull();
    expect(readTestReport("npm error Missing script: \"test\"")).toBeNull();
    expect(readTestReport("ok  \texample.com/cart\t0.2s")).toBeNull();
  });

  it("bounds the names it keeps to what an event may store", () => {
    const output = `${Array.from({ length: 30 }, (_, index) => ` FAIL  a.test.ts > ${index} ${"x".repeat(500)}`).join("\n")}\n      Tests  30 failed (30)`;
    const tests = readTestReport(output)!;
    expect(tests.failures).toHaveLength(TEST_FAILURES_MAX);
    expect(codeEventSchema.safeParse({ seq: 1, at: "2026-12-28T10:00:00Z", type: "tool_finished", toolId: "t", ok: false, tests }).success).toBe(true);
  });
});

it("keeps a report beside a cut output alone, and only for tests", () => {
  const output = "      Tests  3 passed (3)";
  expect(cutTestReport("npx vitest run", output, true)).toEqual({ tests: { passed: 3, failed: 0, skipped: 0 } });
  expect(cutTestReport("npx vitest run", output, false)).toEqual({});
  expect(cutTestReport("cat out.log", output, true)).toEqual({});
});

it("believes the runner before the end of the command", () => {
  const report = { passed: 3, failed: 0, skipped: 0 };
  // `vitest | tail` succeeds whatever happens.
  expect(testRunState("done", { ...report, failed: 1 })).toBe("failed");
  expect(testRunState("done", { ...report, passed: 0, failedFiles: 1 })).toBe("failed");
  expect(testRunState("done", report)).toBe("passed");
  // The tests passed, and something after them failed.
  expect(testRunState("error", report)).toBe("error");
  expect(testRunState("done", null)).toBe("done");
  expect(testRunState("running", null)).toBe("running");
});

type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;
const events = (...bodies: Body[]) => bodies.map((body, seq) => ({ ...body, seq, at: "2026-12-28T10:00:00Z" }) as CodeEvent);
const command = (toolId: string, text: string): Body => ({ type: "tool_started", toolId, name: "Bash", tool: { kind: "command", command: text } });

describe("the runs of a conversation", () => {
  it("prefers the report a cut result carries", () => {
    const runs = codeTestRuns(events(command("a", "npm test"), command("b", "ls"),
      { type: "tool_finished", toolId: "a", ok: false, output: "      Tests  1 passed (1)", truncated: true, tests: { passed: 900, failed: 2, skipped: 0 } },
      { type: "tool_finished", toolId: "b", ok: true, output: "      Tests  1 passed (1)" }));
    expect([...runs]).toEqual([["a", { command: "npm test", report: { passed: 900, failed: 2, skipped: 0 } }]]);
  });

  it("reads tests left in the background from their end, or from the file the agent reads", () => {
    const launch = [command("a", "npm test"), { type: "background_command", toolId: "a", state: "running" } as Body];
    const tests = (...more: Body[]) => codeBackgroundCommands(events(...launch, ...more), true).get("a")?.tests;
    expect(tests()).toEqual({ report: null });
    expect(tests({ type: "background_command", toolId: "a", state: "done", output: "      Tests  3 passed (3)" }))
      .toEqual({ report: { passed: 3, failed: 0, skipped: 0 } });
    expect(tests({ type: "background_command", toolId: "a", state: "done" }, command("b", "tail -5 /tmp/a.output"),
      { type: "tool_finished", toolId: "b", ok: true, output: "      Tests  3 passed (3)" }))
      .toEqual({ report: { passed: 3, failed: 0, skipped: 0 } });
    // Another run the agent waited for has its own report.
    expect(tests(command("b", "npx vitest run b.test.ts"), { type: "tool_finished", toolId: "b", ok: true, output: "      Tests  3 passed (3)" }))
      .toEqual({ report: null });
  });
});
