import { describe, expect, it } from "vitest";
import { maintenanceDiagnostics } from "./maintenance-diagnostics";

describe("maintenanceDiagnostics", () => {
  const signal = new AbortController().signal;

  it("adds the fixed failure reasons of each failed domain", () => {
    expect(maintenanceDiagnostics({
      github_comment_urls: { failed: 1, failure_reasons: { record_attempt: 1, decode: 0 } },
      comments: { failed: 0, failure_reasons: { decode: 3 } },
      pages: { failed: true },
    }, signal)).toEqual({
      aborted: false,
      failed_domains: ["github_comment_urls", "pages"],
      interrupted_domains: [],
      failure_reasons: { github_comment_urls: { record_attempt: 1 } },
    });
  });

  it("drops reason keys that are not fixed codes", () => {
    const diagnostics = maintenanceDiagnostics({
      github_comment_urls: { failed: 2, failure_reasons: { "https://github.com/x": 1, "Error: boom": 1 } },
    }, signal);
    expect(diagnostics).toEqual({ aborted: false, failed_domains: ["github_comment_urls"], interrupted_domains: [] });
  });

  it("names the domains deferred to a later run apart from failures", () => {
    expect(maintenanceDiagnostics({
      issues: null,
      pages: { failed: true },
    }, signal)).toEqual({
      aborted: false, failed_domains: ["pages"], interrupted_domains: [], deferred_domains: ["issues"],
    });
  });
});
