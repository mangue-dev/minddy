import { describe, expect, it } from "vitest";
import { parseInviteEmails } from "./invite-emails";

describe("parseInviteEmails", () => {
  it("keeps a single address as it was typed", () => {
    expect(parseInviteEmails("  ada@example.com ")).toEqual(["ada@example.com"]);
  });

  it("splits on commas, semicolons, spaces and line breaks", () => {
    expect(parseInviteEmails("ada@example.com, bob@example.com;cy@example.com\ndee@example.com eve@example.com"))
      .toEqual(["ada@example.com", "bob@example.com", "cy@example.com", "dee@example.com", "eve@example.com"]);
  });

  it("keeps an address once, whatever its case, and ignores empty parts", () => {
    expect(parseInviteEmails("ada@example.com,, Ada@Example.com , ")).toEqual(["ada@example.com"]);
    expect(parseInviteEmails(" , ")).toEqual([]);
  });
});
