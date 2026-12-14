import { describe, expect, it, vi } from "vitest";

import { imageCompatibility, newestMigration, parseImageSchema } from "./local-image";

vi.mock("server-only", () => ({}));

const KIT = "20270109200235_instance_storage_policy";

describe("the server image against the kit (MIN-1160)", () => {
  it("reads the kit's newest migration from its file names", () => {
    expect(newestMigration(["20270109200234_instance_usage_plans.sql", `${KIT}.sql`, "README.md", ".keep"])).toBe(KIT);
    expect(newestMigration(["README.md"])).toBeNull();
  });

  it("reads the image's stamp, and nothing else", () => {
    expect(parseImageSchema(`${KIT}\n`)).toBe(KIT);
    // An image without the stamp: `cat` printed an error, or nothing.
    expect(parseImageSchema("cat: /app/.minddy-schema: No such file or directory")).toBeNull();
    expect(parseImageSchema("")).toBeNull();
    expect(parseImageSchema(null)).toBeNull();
  });

  it("refuses an image older than the kit, or one that predates the stamp", () => {
    expect(imageCompatibility("20261211100000_before_lot_1", KIT)).toBe("older");
    expect(imageCompatibility(null, KIT)).toBe("unknown");
    expect(imageCompatibility(KIT, KIT)).toBe("compatible");
    // Ahead of the kit: migrations add before they remove.
    expect(imageCompatibility("20270201000000_later", KIT)).toBe("compatible");
  });

  it("reports the image the desktop app started the server from", async () => {
    const { serverImageView } = await import("@/lib/server/instance-ops/view");
    const id = `sha256:${"c".repeat(64)}`;
    expect(serverImageView({})).toBeNull();
    expect(serverImageView({ MINDDY_SERVER_IMAGE: "minddy-dev/minddy:dev-0123456789ab", MINDDY_SERVER_IMAGE_ID: id })).toEqual({
      reference: "minddy-dev/minddy:dev-0123456789ab",
      id,
    });
    expect(serverImageView({ MINDDY_SERVER_IMAGE: "ghcr.io/mangue-dev/minddy@sha256:abc", MINDDY_SERVER_IMAGE_ID: "garbage" })).toEqual({
      reference: "ghcr.io/mangue-dev/minddy@sha256:abc",
      id: null,
    });
  });
});
