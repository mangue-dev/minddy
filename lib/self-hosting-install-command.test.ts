import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COSIGN_IMAGE,
  INSTALL_SCRIPT_PATH,
  RELEASE_SIGNER,
  RELEASE_SIGNER_ISSUER,
  quickInstallCommand,
  verifiedInstallCommand,
} from "@/lib/self-hosting-install-command";

const installer = readFileSync("deploy/self-hosted/install.sh", "utf8");
const shellValue = (name: string) => new RegExp(`^${name}="?([^"\\n]+)"?$`, "m").exec(installer)?.[1];

describe("one-command server installation", () => {
  it("verifies the installer with the identity install.sh checks the bundle against", () => {
    expect(shellValue("SIGNER")).toBe(RELEASE_SIGNER);
    expect(shellValue("ISSUER")).toBe(RELEASE_SIGNER_ISSUER);
    expect(shellValue("COSIGN_IMAGE")).toBe(COSIGN_IMAGE);
    expect(COSIGN_IMAGE).toMatch(/@sha256:[a-f0-9]{64}$/);
  });

  it("passes the wizard's answers to the installer, with the Supabase host only for the complete profile", () => {
    const managed = quickInstallCommand("https://www.minddy.app", {
      mode: "managed", appOrigin: "https://tickets.example.com", adminEmail: "ops@example.com",
      supabaseHost: "supabase.tickets.example.com", features: ["web-push"],
    });
    expect(managed).toBe([
      "curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \\",
      "  --mode managed \\",
      "  --app-url https://tickets.example.com \\",
      "  --admin-email ops@example.com \\",
      "  --enable web-push",
    ].join("\n"));
    const full = quickInstallCommand("https://www.minddy.app", {
      mode: "full", appOrigin: "https://tickets.example.com", adminEmail: "ops@example.com",
      supabaseHost: "supabase.tickets.example.com",
    });
    expect(full).toContain("--supabase-host supabase.tickets.example.com");
  });

  it("pins the verified variant to one release before running anything", () => {
    const command = verifiedInstallCommand("https://github.com/mangue-dev/minddy", "v1.2.3", {
      mode: "full", appOrigin: "http://192.168.1.50", adminEmail: "ops@example.com",
    });
    const lines = command.split("\n");
    expect(lines[0]).toBe("curl -fsSLO https://github.com/mangue-dev/minddy/releases/download/v1.2.3/install.sh");
    expect(command.indexOf("verify-blob")).toBeLessThan(command.indexOf("sh install.sh"));
    expect(command).toContain("sudo MINDDY_VERSION=v1.2.3 sh install.sh");
    expect(command).not.toContain("--supabase-host");
  });

  it("serves the short address as a redirect to the signed release asset", async () => {
    const config = (await import("../next.config.mjs")).default;
    const redirects = await config.redirects!();
    expect(redirects).toContainEqual(expect.objectContaining({
      source: INSTALL_SCRIPT_PATH,
      destination: "https://github.com/mangue-dev/minddy/releases/latest/download/install.sh",
      permanent: false,
    }));
  });
});
