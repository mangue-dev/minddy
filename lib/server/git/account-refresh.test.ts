import { beforeEach, expect, it, vi } from "vitest";

/**
 * MIN-154, half 2: the burst guard from `refreshForgeAccountNames`.
 *
 * It holds two promises. **Only one forge round trip** per window: two screens
 * that list the accounts, or one reopened, do not replay three calls. And
 * **every caller learns the result of the pass**: the lists were read before
 * it wrote (MIN-1414), so a caller told "nothing changed" while the pass still
 * runs would keep the expired name.
 *
 * The forge is on a leash here (`forgeAnswer`): this is the only way to
 * place the second request DURING the first, where the bug lived.
 */

let stored: string;
let forgeCalls: number;
let forgeAnswer: Promise<void>;
let releaseForge: () => void;

function armForge() {
  forgeAnswer = new Promise<void>((resolve) => {
    releaseForge = resolve;
  });
}

vi.mock("./user-identities", () => ({
  getGithubUserToken: async () => ({ token: "user-token", login: stored, avatarUrl: null }),
  updateIdentityAccount: async (
    _userId: string,
    _provider: string,
    account: { accountLogin: string | null },
  ) => {
    const changed = stored !== account.accountLogin;
    stored = account.accountLogin ?? "";
    return changed;
  },
}));

vi.mock("./github-user-auth", () => ({
  getGithubUserAccount: async () => {
    forgeCalls += 1;
    await forgeAnswer;
    return { id: 1234, login: "nouveau-nom", avatarUrl: null };
  },
}));

// The other two branches are not the subject: silent, they neither mask nor
// ne retardent celle qu'on observe.
vi.mock("./connections", () => ({
  findReusableConnection: async () => null,
  listUserInstallations: async () => [],
  updateConnectionAccount: async () => false,
}));
vi.mock("./github-app", () => ({ getInstallationAccount: async () => null }));
vi.mock("./gitlab-app", () => ({
  getGitlabAccessToken: async () => "gitlab-token",
  getGitlabUser: async () => ({ id: 1, username: "x" }),
}));

beforeEach(() => {
  // The guard is a module `Map`: without it, the second test would inherit the
  // window opened by the first.
  vi.resetModules();
  stored = "ancien-nom";
  forgeCalls = 0;
  armForge();
});

it("makes the concurrent request wait and tells it about the new name", async () => {
  const { refreshForgeAccountNames } = await import("./account-refresh");

  const first = refreshForgeAccountNames("user-1");
  let seenBySecond: string | null = null;
  const second = refreshForgeAccountNames("user-1").then((changed) => {
    seenBySecond = stored;
    return changed;
  });

  releaseForge();
  await expect(Promise.all([first, second])).resolves.toEqual([true, true]);

  expect(forgeCalls).toBe(1);
  expect(seenBySecond).toBe("nouveau-nom");
});

it("reports no change when every name is current", async () => {
  const { refreshForgeAccountNames } = await import("./account-refresh");
  stored = "nouveau-nom";

  releaseForge();
  await expect(refreshForgeAccountNames("user-1")).resolves.toBe(false);
});

it("does not ask the forge again during the guard window", async () => {
  const { refreshForgeAccountNames } = await import("./account-refresh");

  releaseForge();
  await refreshForgeAccountNames("user-1");
  await refreshForgeAccountNames("user-1");

  expect(forgeCalls).toBe(1);
});

it("keeps a window per user", async () => {
  const { refreshForgeAccountNames } = await import("./account-refresh");

  releaseForge();
  await refreshForgeAccountNames("user-1");
  await refreshForgeAccountNames("user-2");

  expect(forgeCalls).toBe(2);
});
