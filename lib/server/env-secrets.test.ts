import { describe, expect, it } from "vitest";

import {
  type SecretEnv,
  SECRET_SPECS,
  assertSecretsAreStrong,
  findSecretProblems,
  hasStrongSecret,
  requireSecret,
} from "@/lib/server/env-secrets";

/**
 * MIN-347: strength checks on environment keys.
 *
 * The only check used to be "is the variable there?". A three-character
 * encryption key therefore passed silently, and everything it then sealed in
 * the database was worth those three characters.
 *
 * These cases work on an `env` PASSED AS AN ARGUMENT, never on the process's:
 * a test that writes to `process.env` leaks into its neighbors.
 */

const strong = "0".repeat(64);

/** A minimal deployed environment — only the Supabase core is required. */
function healthyEnv(): SecretEnv {
  const env: SecretEnv = { VERCEL: "1", VERCEL_ENV: "production" };
  for (const spec of SECRET_SPECS) {
    if (spec.requiredWhenDeployed) env[spec.name] = strong;
  }
  return env;
}

describe("findSecretProblems", () => {
  it("reports nothing for a correct environment", () => {
    expect(findSecretProblems(healthyEnv())).toEqual([]);
  });

  it("refuses a short secret EVERYWHERE, outside deployment too", () => {
    for (const env of [healthyEnv(), {} as SecretEnv]) {
      env.GIT_STATE_SECRET = "too-short!";
      const problems = findSecretProblems(env);
      expect(problems.some((p) => p.includes("GIT_STATE_SECRET"))).toBe(true);
      expect(problems.some((p) => p.includes("10 characters"))).toBe(true);
    }
  });

  it("treats an empty optional secret as missing, but refuses an empty required one", () => {
    const env = healthyEnv();
    env.AI_KEY_ENCRYPTION_SECRET = "";
    expect(findSecretProblems(env)).toEqual([]);

    env.AI_KEY_ENCRYPTION_SECRET = "        ";
    expect(findSecretProblems(env)).toEqual([]);

    env.SUPABASE_SERVICE_ROLE_KEY = "";
    expect(findSecretProblems(env).some((p) => p.includes("is empty"))).toBe(true);
  });

  it("allows optional capability secrets to be missing, even deployed", () => {
    const deployed = healthyEnv();
    delete deployed.CRON_SECRET;
    delete deployed.GIT_STATE_SECRET;
    delete deployed.AI_KEY_ENCRYPTION_SECRET;
    expect(findSecretProblems(deployed)).toEqual([]);

    // A development machine: nothing is set, and that is fine.
    expect(findSecretProblems({})).toEqual([]);
  });

  it("requires the Supabase core on a Node production outside Vercel", () => {
    const problems = findSecretProblems({ NODE_ENV: "production" });
    expect(problems.some((p) => p.includes("SUPABASE_SERVICE_ROLE_KEY"))).toBe(true);
  });

  it("accepts the empty optional lines of a copied .env.example", () => {
    const env = healthyEnv();
    for (const spec of SECRET_SPECS) {
      if (!spec.requiredWhenDeployed) env[spec.name] = "";
    }
    expect(findSecretProblems(env)).toEqual([]);
  });

  it("accepts the former name of the forge token encryption secret", () => {
    const env = healthyEnv();
    delete env.GIT_TOKEN_ENCRYPTION_SECRET;
    // The envelopes already stored were sealed with this one: refusing it
    // would make every existing GitLab connection unreadable.
    env.GITLAB_TOKEN_ENCRYPTION_SECRET = strong;
    expect(findSecretProblems(env)).toEqual([]);
  });

  it("reports every present but invalid optional secret at once", () => {
    const env = healthyEnv();
    env.GIT_STATE_SECRET = "x";
    env.AI_KEY_ENCRYPTION_SECRET = "y";
    env.CRON_SECRET = "z";
    expect(findSecretProblems(env)).toHaveLength(3);
  });
});

// The shipped placeholders are long enough to pass the length rule (MIN-1106).
describe("placeholders copied from .env.example", () => {
  it("refuses a secret that still holds its placeholder", () => {
    const env = healthyEnv();
    env.CRON_SECRET = "replace-with-a-long-random-secret";
    expect(findSecretProblems(env).some((p) => p.includes("placeholder"))).toBe(true);
    expect(() => requireSecret("AI_KEY_ENCRYPTION_SECRET", {
      AI_KEY_ENCRYPTION_SECRET: "replace-with-a-long-random-secret",
    })).toThrow(/placeholder/);
  });
});

describe("assertSecretsAreStrong", () => {
  it("throws: this refusal is what stops the server from starting", () => {
    const env = healthyEnv();
    env.GIT_STATE_SECRET = "short";
    expect(() => assertSecretsAreStrong(env)).toThrow(/GIT_STATE_SECRET/);
    expect(() => assertSecretsAreStrong(healthyEnv())).not.toThrow();
  });
});

describe("requireSecret", () => {
  it("returns the secret or throws, never a silent fallback", () => {
    expect(requireSecret("CRON_SECRET", { CRON_SECRET: strong })).toBe(strong);
    expect(() => requireSecret("CRON_SECRET", {})).toThrow(/Missing CRON_SECRET/);
    expect(() => requireSecret("CRON_SECRET", { CRON_SECRET: "short" })).toThrow(
      /too short/
    );
  });

  it("trims surrounding whitespace, as from a secret pasted with a line break", () => {
    expect(requireSecret("CRON_SECRET", { CRON_SECRET: `  ${strong}\n` })).toBe(strong);
  });

  it("refuses a name that is not in the catalog", () => {
    // Otherwise a secret added one day would escape the check unnoticed.
    expect(() => requireSecret("MDY_NOT_A_SPEC", {})).toThrow(/SECRET_SPECS/);
  });
});

describe("hasStrongSecret", () => {
  it("answers false for a missing secret as for a short one", () => {
    expect(hasStrongSecret("GIT_STATE_SECRET", { GIT_STATE_SECRET: strong })).toBe(true);
    expect(hasStrongSecret("GIT_STATE_SECRET", {})).toBe(false);
    expect(hasStrongSecret("GIT_STATE_SECRET", { GIT_STATE_SECRET: "short" })).toBe(
      false
    );
  });
});
