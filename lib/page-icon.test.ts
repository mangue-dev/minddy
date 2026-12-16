import { describe, expect, it } from "vitest";
import {
  MAX_PAGE_EMOJI_LENGTH,
  hugeiconPageIcon,
  normalizePageIcon,
  pageIconText,
  pageIconValue,
} from "@/lib/page-icon";

const PROJECT = "3f2a9c81-0000-4000-8000-000000000001";
const OTHER = "3f2a9c81-0000-4000-8000-000000000002";
const FILE = "0b7e5d10-0000-4000-8000-0000000000aa";
const image = (project: string) => `/api/projects/${project}/pages/files/${FILE}`;

describe("pageIconValue", () => {
  it("reads each of the three kinds", () => {
    expect(pageIconValue("📘")).toEqual({ kind: "emoji", emoji: "📘" });
    expect(pageIconValue("hugeicons:Rocket01")).toEqual({ kind: "icon", name: "Rocket01" });
    expect(pageIconValue(image(PROJECT))).toEqual({ kind: "image", src: image(PROJECT) });
  });

  it("shows nothing for an empty, unknown or malformed value", () => {
    expect(pageIconValue(null)).toBeNull();
    expect(pageIconValue("   ")).toBeNull();
    expect(pageIconValue("hugeicons:NotAnIcon")).toBeNull();
    expect(pageIconValue("hugeicons:Rocket01Icon")).toBeNull();
    expect(pageIconValue("/api/projects/x/pages/files/y")).toBeNull();
    expect(pageIconValue("https://example.com/icon.png")).toBeNull();
  });

  it("keeps a multi-code-point emoji", () => {
    for (const emoji of ["👩‍💻", "🇫🇷", "⚙️"]) expect(pageIconValue(emoji)).toEqual({ kind: "emoji", emoji });
  });
});

describe("pageIconText", () => {
  it("returns the emoji and nothing for a drawing or an image", () => {
    expect(pageIconText("📘")).toBe("📘");
    expect(pageIconText(hugeiconPageIcon("Rocket01"))).toBe("");
    expect(pageIconText(image(PROJECT))).toBe("");
    expect(pageIconText(null)).toBe("");
  });
});

describe("normalizePageIcon", () => {
  it("stores a valid icon of the page's project", () => {
    expect(normalizePageIcon(" 📘 ", PROJECT)).toBe("📘");
    expect(normalizePageIcon("hugeicons:Rocket01", PROJECT)).toBe("hugeicons:Rocket01");
    expect(normalizePageIcon(image(PROJECT), PROJECT)).toBe(image(PROJECT));
    expect(normalizePageIcon(image(PROJECT.toUpperCase()), PROJECT)).not.toBeNull();
  });

  it("refuses an image of another project", () => {
    expect(normalizePageIcon(image(OTHER), PROJECT)).toBeNull();
  });

  it("clears an unknown drawing or a path that is not a page file", () => {
    expect(normalizePageIcon("hugeicons:NotAnIcon", PROJECT)).toBeNull();
    expect(normalizePageIcon("/etc/passwd", PROJECT)).toBeNull();
    expect(normalizePageIcon(42, PROJECT)).toBeNull();
    expect(normalizePageIcon("", PROJECT)).toBeNull();
  });

  it("cuts other text to an emoji's length, as before", () => {
    const stored = normalizePageIcon("x".repeat(40), PROJECT);
    expect(stored).toHaveLength(MAX_PAGE_EMOJI_LENGTH);
  });
});
