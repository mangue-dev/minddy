import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

const downloadProjectIcon = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/project-icon", () => ({
  downloadProjectIcon: (...args: unknown[]) => downloadProjectIcon(...args),
}));

const { loadInvitationProjectIcon } = await import("./invitation-email-icon");
const { ORB_IMAGE_PX } = await import("./project-orb-image");

const PROJECT = "11111111-1111-4111-8111-111111111111";
const PROTECTED = `/api/projects/${PROJECT}/icon/content?v=1`;

async function webp(): Promise<Buffer> {
  return sharp({ create: { width: 256, height: 256, channels: 4,
    background: { r: 200, g: 40, b: 40, alpha: 1 } } }).webp().toBuffer();
}

beforeEach(() => {
  downloadProjectIcon.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("loadInvitationProjectIcon", () => {
  it("turns a protected icon into a rounded PNG at the orb's size", async () => {
    downloadProjectIcon.mockResolvedValue({ bytes: await webp(), mimeType: "image/webp" });
    const image = await loadInvitationProjectIcon(PROJECT, PROTECTED);
    expect(image).toMatchObject({ contentId: "project-icon", contentType: "image/png" });
    const { data, info } = await sharp(image!.content).raw()
      .toBuffer({ resolveWithObject: true });
    expect(info).toMatchObject({ width: ORB_IMAGE_PX, height: ORB_IMAGE_PX, channels: 4 });
    // The corner is transparent, the middle opaque.
    expect(data[3]).toBe(0);
    const middle = ((ORB_IMAGE_PX / 2) * ORB_IMAGE_PX + ORB_IMAGE_PX / 2) * 4;
    expect(data[middle + 3]).toBe(255);
  });

  it("leaves a public https icon and a project without icon to their URL or orb", async () => {
    expect(await loadInvitationProjectIcon(PROJECT, "https://cdn.example.test/i.png")).toBeNull();
    expect(await loadInvitationProjectIcon(PROJECT, null)).toBeNull();
    expect(downloadProjectIcon).not.toHaveBeenCalled();
  });

  it("falls back to the orb when the bytes are missing or unreadable", async () => {
    downloadProjectIcon.mockResolvedValue(null);
    expect(await loadInvitationProjectIcon(PROJECT, PROTECTED)).toBeNull();
    downloadProjectIcon.mockResolvedValue({ bytes: Buffer.from("not an image"), mimeType: "image/x-icon" });
    expect(await loadInvitationProjectIcon(PROJECT, PROTECTED)).toBeNull();
    downloadProjectIcon.mockRejectedValue(new Error("storage down"));
    expect(await loadInvitationProjectIcon(PROJECT, PROTECTED)).toBeNull();
  });
});
