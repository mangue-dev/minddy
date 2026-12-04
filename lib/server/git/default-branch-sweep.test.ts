import crypto from "node:crypto";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1067: commits pushed straight to the default branch reach their issues
 * on a schedule, not only when someone opens the pull request list, and the
 * settings say when the GitHub installation does not send `push`.
 */

const h = vi.hoisted(() => ({
  listLinkedRepositories: vi.fn(),
  syncDefaultBranchCommits: vi.fn(),
}));

vi.mock("@/lib/server/agent/repo-access", () => ({
  listLinkedRepositories: h.listLinkedRepositories,
}));
vi.mock("./commit-ingest", () => ({
  syncDefaultBranchCommits: h.syncDefaultBranchCommits,
}));

import { sweepDefaultBranches } from "./default-branch-sweep";
import { GET as cronGet } from "@/app/api/cron/default-branch-commits/route";
import { installationReceivesPush } from "./github-app";

function target(name: string) {
  return {
    provider: "github" as const,
    repoFullName: `mangue-dev/${name}`,
    defaultBranch: "main",
    token: "ghs_test",
    linkId: `link-${name}`,
    connectionId: "conn-1",
    externalRepoId: name,
  };
}

function entry(name: string, resolved: ReturnType<typeof target> | null = target(name)) {
  return { key: `github:${name}`, resolve: vi.fn(async () => resolved) };
}

beforeEach(() => {
  h.listLinkedRepositories.mockReset();
  h.syncDefaultBranchCommits.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sweepDefaultBranches", () => {
  it("reads every linked repository, skips unusable links and survives a failure", async () => {
    const usable = entry("portfolio");
    const broken = entry("broken");
    const disconnected = entry("gone", null);
    h.listLinkedRepositories.mockResolvedValue([usable, broken, disconnected]);
    h.syncDefaultBranchCommits.mockImplementation(async (repo: { repoFullName: string }) => {
      if (repo.repoFullName.endsWith("/broken")) throw new Error("forge down");
    });

    const result = await sweepDefaultBranches({ deadline: Date.now() + 60_000 });

    expect(result).toEqual({ swept: 1, skipped: 1, failed: 1, deferred: 0 });
    expect(h.syncDefaultBranchCommits).toHaveBeenCalledWith(target("portfolio"));
    expect(h.syncDefaultBranchCommits).toHaveBeenCalledTimes(2);
  });

  it("starts no repository past the deadline and mints no token for it", async () => {
    const late = entry("late");
    h.listLinkedRepositories.mockResolvedValue([late]);

    const result = await sweepDefaultBranches({ deadline: Date.now() - 1 });

    expect(result).toEqual({ swept: 0, skipped: 0, failed: 0, deferred: 1 });
    expect(late.resolve).not.toHaveBeenCalled();
    expect(h.syncDefaultBranchCommits).not.toHaveBeenCalled();
  });
});

describe("default branch cron route", () => {
  const secret = "s".repeat(32);
  const request = (authorization?: string) =>
    new NextRequest("http://localhost/api/cron/default-branch-commits", {
      headers: authorization ? { authorization } : {},
    });

  it("refuses a call without the cron secret", async () => {
    vi.stubEnv("CRON_SECRET", secret);
    const response = await cronGet(request());
    expect(response.status).toBe(401);
    expect(h.listLinkedRepositories).not.toHaveBeenCalled();
  });

  it("sweeps with the cron secret", async () => {
    vi.stubEnv("CRON_SECRET", secret);
    h.listLinkedRepositories.mockResolvedValue([entry("portfolio")]);
    const response = await cronGet(request(`Bearer ${secret}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, swept: 1, skipped: 0, failed: 0, deferred: 0 });
  });
});

describe("installationReceivesPush", () => {
  beforeEach(() => {
    const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    vi.stubEnv("GITHUB_APP_ID", "1");
    vi.stubEnv("GITHUB_APP_SLUG", "minddy-test");
    vi.stubEnv("GIT_STATE_SECRET", "x".repeat(32));
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", privateKey.export({ type: "pkcs8", format: "pem" }).toString());
  });

  const installation = (body: unknown, status = 200) =>
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

  it("is false for an installation that never accepted the push event", async () => {
    installation({ events: ["pull_request", "issues"], permissions: { pull_requests: "write" } });
    await expect(installationReceivesPush(4242)).resolves.toBe(false);
  });

  it("is true once the owner accepted Contents and push", async () => {
    installation({ events: ["pull_request", "push"], permissions: { contents: "read" } });
    await expect(installationReceivesPush(4242)).resolves.toBe(true);
  });

  it("is unknown, not missing, when the installation cannot be read", async () => {
    installation({ message: "Not Found" }, 404);
    await expect(installationReceivesPush(4242)).resolves.toBeNull();
  });
});
