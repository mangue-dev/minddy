import "server-only";

/**
 * Limits for every image minddy decodes with sharp (MIN-1106). libvips picks
 * its loader from the bytes, not from the declared type, so a tiny SVG sent as
 * `image/png` could ask for a canvas of hundreds of megapixels. Sixteen
 * megapixels covers any photo or icon a person uploads.
 */
export const IMAGE_INPUT_LIMITS = { animated: false, limitInputPixels: 16_000_000 } as const;

/**
 * Whether bytes fetched from another site start like a raster image minddy
 * shows (PNG, JPEG, GIF, WebP, AVIF or ICO). Anything else, SVG first, never
 * reaches the decoder.
 */
export function isRasterImage(bytes: Uint8Array): boolean {
  const at = (offset: number, ...values: number[]) =>
    values.every((value, index) => bytes[offset + index] === value);
  const ascii = (offset: number, text: string) =>
    at(offset, ...[...text].map((char) => char.charCodeAt(0)));
  return at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
    || at(0, 0xff, 0xd8, 0xff)
    || ascii(0, "GIF87a") || ascii(0, "GIF89a")
    || (ascii(0, "RIFF") && ascii(8, "WEBP"))
    || (ascii(4, "ftyp") && (ascii(8, "avif") || ascii(8, "avis")))
    || at(0, 0x00, 0x00, 0x01, 0x00);
}
