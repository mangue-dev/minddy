import { describe, expect, it } from "vitest";
import {
  summarizeGithubChecks,
  summarizeGitlabPipelines,
  type RawCheckRun,
  type RawCommitStatus,
} from "./checks-core";

// The PURE part of CI checks (MIN-138) — network calls live in pr.ts /
// mr.ts and are not testable in node (server-only).

const run = (over: Partial<RawCheckRun> & { name: string }): RawCheckRun => ({
  status: "completed",
  conclusion: "success",
  ...over,
});

describe("summarizeGithubChecks", () => {
  it("aggregates to success when every check passes", () => {
    const s = summarizeGithubChecks([run({ name: "build" }), run({ name: "test" })], []);
    expect(s.state).toBe("success");
    expect(s.passing).toBe(2);
    expect(s.total).toBe(2);
  });

  it("aggregates to failure when no work is pending and one check failed", () => {
    const s = summarizeGithubChecks(
      [run({ name: "build" }), run({ name: "lint", conclusion: "failure" })],
      [],
    );
    expect(s.state).toBe("failure");
    expect(s.passing).toBe(1);
    // What requires action goes to the top of the list.
    expect(s.checks[0].name).toBe("lint");
  });

  it("keeps the aggregate pending while any check is still running", () => {
    expect(
      summarizeGithubChecks([run({ name: "a" }), run({ name: "b", status: "in_progress" })], [])
        .state,
    ).toBe("pending");
    expect(
      summarizeGithubChecks(
        [run({ name: "a", conclusion: "failure" }), run({ name: "b", status: "queued" })],
        [],
      ).state,
    ).toBe("pending");
  });

  it("treats an incomplete run as pending regardless of its conclusion", () => {
    const s = summarizeGithubChecks([run({ name: "a", status: "queued", conclusion: null })], []);
    expect(s.checks[0].state).toBe("pending");
  });

  it("counts neutral and skipped checks as non-blocking", () => {
    const s = summarizeGithubChecks(
      [
        run({ name: "a" }),
        run({ name: "b" }),
        run({ name: "c" }),
        run({ name: "d", conclusion: "neutral" }),
        run({ name: "e", conclusion: "skipped" }),
      ],
      [],
    );
    expect(s.state).toBe("success");
    expect(s.passing).toBe(5);
    expect(s.total).toBe(5);
  });

  it("tells a red check that found a problem from one that did not finish", () => {
    const { checks } = summarizeGithubChecks([
      run({ name: "cancelled", conclusion: "cancelled" }), run({ name: "failed", conclusion: "failure" }),
      run({ name: "timeout", conclusion: "timed_out" }),
    ], []);
    expect(checks.filter((check) => check.inconclusive).map((check) => check.name)).toEqual(["cancelled"]);
    expect(summarizeGitlabPipelines([{ id: 1, status: "canceled" }]).checks[0].inconclusive).toBe(true);
    expect(summarizeGitlabPipelines([{ id: 1, status: "failed" }]).checks[0].inconclusive).toBeUndefined();
  });

  it("treats cancelled and unknown conclusions as failures", () => {
    expect(summarizeGithubChecks([run({ name: "a", conclusion: "cancelled" })], []).state).toBe(
      "failure",
    );
    expect(
      summarizeGithubChecks([run({ name: "a", conclusion: "something_new" })], []).state,
    ).toBe("failure");
  });

  it("combines check runs and commit statuses with check runs winning by name", () => {
    const statuses: RawCommitStatus[] = [
      { context: "ci/vercel", state: "failure", target_url: "https://vercel" },
      { context: "build", state: "pending" },
    ];
    const s = summarizeGithubChecks([run({ name: "build" })], statuses);
    expect(s.total).toBe(2);
    expect(s.checks.find((c) => c.name === "build")?.state).toBe("success");
    expect(s.checks.find((c) => c.name === "ci/vercel")?.state).toBe("failure");
  });

  it("keeps the app logo, name, result, and duration", () => {
    const s = summarizeGithubChecks(
      [
        run({
          name: "build",
          app: { id: 15368, slug: "github-actions", name: "GitHub Actions" },
          output: { title: "  3 warnings  " },
          started_at: "2026-08-01T15:25:57Z",
          completed_at: "2026-08-01T15:27:09Z",
        }),
      ],
      [],
    );
    const c = s.checks[0];
    expect(c.appName).toBe("GitHub Actions");
    expect(c.appAvatarUrl).toBe("https://avatars.githubusercontent.com/in/15368?s=48");
    expect(c.description).toBe("3 warnings");
    expect(c.durationMs).toBe(72_000);
  });

  it("uses the app logo instead of its owner's avatar", () => {
    const owned = { owner: { avatar_url: "https://avatars/u/9919" } };
    // With an id, it’s the App logo that wins…
    expect(
      summarizeGithubChecks([run({ name: "a", app: { id: 15368, ...owned } })], [])
        .checks[0].appAvatarUrl,
    ).toBe("https://avatars.githubusercontent.com/in/15368?s=48");
    // …and without an id, the owner's avatar is better than nothing.
    expect(
      summarizeGithubChecks([run({ name: "a", app: owned })], [])
        .checks[0].appAvatarUrl,
    ).toBe("https://avatars/u/9919");
  });

  it("omits missing, zero, and negative durations", () => {
    const noEnd = run({ name: "a", started_at: "2026-08-01T15:25:57Z" });
    expect(summarizeGithubChecks([noEnd], []).checks[0].durationMs).toBeNull();
    // GitHub dates a skipped job with an end BEFORE its (measured) start.
    const skipped = run({
      name: "b",
      started_at: "2026-08-01T12:19:20Z",
      completed_at: "2026-08-01T12:19:19Z",
    });
    expect(summarizeGithubChecks([skipped], []).checks[0].durationMs).toBeNull();
  });

  it("keeps a commit status logo and description without an app name", () => {
    const s = summarizeGithubChecks(
      [],
      [
        {
          context: "Vercel – ui",
          state: "success",
          description: "Deployment has completed",
          avatar_url: "https://avatars.githubusercontent.com/in/8329?v=4",
        },
      ],
    );
    const c = s.checks[0];
    expect(c.appAvatarUrl).toBe("https://avatars.githubusercontent.com/in/8329?v=4");
    expect(c.description).toBe("Deployment has completed");
    // The context already names the integration: no more “vercel[bot]”.
    expect(c.appName).toBeNull();
    expect(c.durationMs).toBeNull();
  });

  it("prefers html_url over details_url for the check link", () => {
    const s = summarizeGithubChecks(
      [run({ name: "a", html_url: "https://gh", details_url: "https://ext" })],
      [],
    );
    expect(s.checks[0].url).toBe("https://gh");
  });

  it("keeps no checks distinct from a successful suite", () => {
    const s = summarizeGithubChecks([], []);
    expect(s.state).toBeNull();
    expect(s.total).toBe(0);
  });

  it("prefers Cloudflare's stable branch preview over its immutable deployment", () => {
    const s = summarizeGithubChecks(
      [
        run({
          name: "Cloudflare Pages",
          app: { slug: "cloudflare-workers-and-pages", name: "Cloudflare Workers and Pages" },
          output: {
            title: "Deployed successfully",
            summary: `<table>
              <tr><td><strong>Preview URL:</strong></td><td>
                <a href='https://f83b7653.example.pages.dev'>immutable</a>
              </td></tr>
              <tr><td><strong>Branch Preview URL:</strong></td><td>
                <a href='https://feature-example.pages.dev'>branch</a>
              </td></tr>
            </table>`,
          },
        }),
      ],
      [],
    );

    expect(s.deploymentUrl).toBe("https://feature-example.pages.dev/");
  });

  it("uses Netlify's successful deploy-preview commit status", () => {
    const s = summarizeGithubChecks([], [
      {
        context: "netlify/example/deploy-preview",
        state: "success",
        description: "Deploy Preview ready!",
        target_url: "https://deploy-preview-42--example.netlify.app",
      },
    ]);

    expect(s.deploymentUrl).toBe("https://deploy-preview-42--example.netlify.app/");
  });

  it("uses the successful Firebase Deploy Preview check destination", () => {
    const s = summarizeGithubChecks(
      [
        run({
          name: "Deploy Preview",
          details_url: "https://example--pr42-random.web.app",
          output: {
            title: "Deploy preview succeeded",
            summary: "[example--pr42-random.web.app](https://example--pr42-random.web.app)",
          },
        }),
      ],
      [],
    );

    expect(s.deploymentUrl).toBe("https://example--pr42-random.web.app/");
  });

  it("ignores failed previews and Vercel's deployment inspector status", () => {
    const s = summarizeGithubChecks(
      [
        run({
          name: "Deploy Preview",
          conclusion: "failure",
          details_url: "https://failed.example.com",
          output: { title: "Deploy preview failed" },
        }),
      ],
      [
        {
          context: "Vercel",
          state: "success",
          description: "Deployment has completed",
          target_url: "https://vercel.com/acme/example/inspect",
        },
      ],
    );

    expect(s.deploymentUrl).toBeNull();
  });

  it("tells a queued run from a running one, and gives a queued run no start", () => {
    const s = summarizeGithubChecks(
      [
        run({ name: "build", status: "in_progress", conclusion: null, started_at: "2026-10-27T10:00:00Z" }),
        run({ name: "deploy", status: "queued", conclusion: null, started_at: "2026-10-27T10:00:05Z" }),
        run({ name: "approval", status: "waiting", conclusion: null }),
        run({ name: "lint" }),
      ],
      [{ context: "Vercel", state: "pending" }],
    );
    const byName = Object.fromEntries(s.checks.map((check) => [check.name, check]));
    expect(s.state).toBe("pending");
    expect(byName.build).toMatchObject({ state: "pending", queued: false, startedAt: "2026-10-27T10:00:00Z" });
    expect(byName.deploy).toMatchObject({ state: "pending", queued: true, startedAt: null });
    expect(byName.approval).toMatchObject({ state: "pending", queued: true });
    expect(byName.lint).toMatchObject({ state: "success", queued: false });
    // The commit status API cannot tell waiting from running.
    expect(byName.Vercel).toMatchObject({ state: "pending", queued: false });
    // The suite's clock starts with its first RUNNING check.
    expect(s.startedAt).toBe("2026-10-27T10:00:00Z");
  });

  it("ignores entries without a usable name", () => {
    const s = summarizeGithubChecks([run({ name: "  " })], [{ context: "", state: "success" }]);
    expect(s.total).toBe(0);
  });
});

describe("summarizeGitlabPipelines", () => {
  it("keeps only the latest pipeline", () => {
    const s = summarizeGitlabPipelines([
      { id: 20, status: "success", web_url: "https://gl/20" },
      { id: 19, status: "failed", web_url: "https://gl/19" },
    ]);
    expect(s.total).toBe(1);
    expect(s.state).toBe("success");
    expect(s.checks[0].name).toBe("#20");
    expect(s.checks[0].url).toBe("https://gl/20");
  });

  it("describes the pipeline with its name or branch", () => {
    const named = summarizeGitlabPipelines([
      { id: 20, status: "success", name: "Ruby 3.3", ref: "main" },
    ]).checks[0];
    expect(named.appName).toBe("GitLab CI/CD");
    expect(named.description).toBe("Ruby 3.3");
    // No logo by integration at GitLab: the UI falls back on the forge icon.
    expect(named.appAvatarUrl).toBeNull();
    expect(
      summarizeGitlabPipelines([{ id: 20, status: "success", ref: "main" }]).checks[0]
        .description,
    ).toBe("main");
  });

  it("maps GitLab states to the common vocabulary", () => {
    expect(summarizeGitlabPipelines([{ id: 1, status: "running" }]).state).toBe("pending");
    expect(summarizeGitlabPipelines([{ id: 1, status: "failed" }]).state).toBe("failure");
    expect(summarizeGitlabPipelines([{ id: 1, status: "canceled" }]).state).toBe("failure");
    // An untriggered manual job awaits a human decision: not a failure.
    expect(summarizeGitlabPipelines([{ id: 1, status: "manual" }]).state).toBe("success");
    expect(summarizeGitlabPipelines([{ id: 1, status: "skipped" }]).checks[0].state).toBe(
      "neutral",
    );
  });

  it("marks a pipeline waiting for its first job as queued", () => {
    for (const status of ["created", "waiting_for_resource", "preparing", "pending", "scheduled"]) {
      const check = summarizeGitlabPipelines([{ id: 1, status, created_at: "2026-10-27T10:00:00Z" }]).checks[0];
      expect(check).toMatchObject({ state: "pending", queued: true, startedAt: null });
    }
    const running = summarizeGitlabPipelines([{ id: 1, status: "running", started_at: "2026-10-27T10:01:00Z" }]).checks[0];
    expect(running).toMatchObject({ state: "pending", queued: false, startedAt: "2026-10-27T10:01:00Z" });
  });

  it("keeps no pipeline distinct from success", () => {
    expect(summarizeGitlabPipelines([]).state).toBeNull();
  });
});
