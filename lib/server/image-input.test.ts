import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { IMAGE_INPUT_LIMITS, isRasterImage } = await import("./image-input");

// MIN-1106: an SVG declared as PNG reached sharp with no pixel ceiling.
describe("image input", () => {
  it("recognizes raster images by their bytes", async () => {
    const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#fff" } }).png().toBuffer();
    const webp = await sharp(png).webp().toBuffer();
    expect(isRasterImage(png)).toBe(true);
    expect(isRasterImage(webp)).toBe(true);
    expect(isRasterImage(Buffer.from('<svg width="16000" height="16000"/>'))).toBe(false);
  });

  it("refuses an image larger than the pixel ceiling", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8000" height="8000"/>');
    await expect(sharp(svg, IMAGE_INPUT_LIMITS).png().toBuffer()).rejects.toThrow(/pixel limit/i);
  });
});
