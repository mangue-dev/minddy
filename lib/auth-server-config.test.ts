import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";

const config = readFileSync(resolve(process.cwd(), "supabase/config.toml"), "utf8");

describe("Auth server configuration", () => {
  it("keeps the local Auth server aligned with the browser password policy", () => {
    expect(config).toContain(`minimum_password_length = ${MIN_PASSWORD_LENGTH}`);
    expect(config).toContain(
      'password_requirements = "lower_upper_letters_digits"',
    );
  });

  it("bounds refresh-backed session lifetime", () => {
    expect(config).toContain('[auth.sessions]\ntimebox = "8760h"');
    expect(config).toContain('inactivity_timeout = "720h"');
  });

  it("keeps Auth's own OAuth server off (GHSA-3vm6-7667-4q5h)", () => {
    expect(config).toContain("[auth.oauth_server]\nenabled = false");
  });

  it("keeps manual account linking off (GHSA-r7g6-jjgr-mh3q)", () => {
    const auth = /^\[auth\]\n([\s\S]*?)(?=^\[)/m.exec(config)?.[1];
    expect(auth).toMatch(/^enable_manual_linking = false$/m);
  });
});
