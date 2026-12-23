import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * The fonts of the sharing images (MIN-1256).
 *
 * Satori reads neither WOFF2 nor variable fonts, so the images have their own
 * static files in `app/fonts/share-image/`. They are read from disk, never
 * downloaded, so a self-hosted instance without internet access renders the
 * same cards. `next.config.mjs` traces them into the two image routes.
 *
 * The files are subsets of Latin text and punctuation. Satori asks Google Fonts
 * for a character they lack; `share-image.test.ts` checks that no title does.
 */

const DIRECTORY = path.join(process.cwd(), "app/fonts/share-image");

/** Inter at its display optical size for the headlines and labels. */
export const DISPLAY = "Inter Display";
/** Inter at its text optical size, for the small print of the issue card. */
export const TEXT = "Inter";
/** DejaVu Sans Mono: Menlo, the design's font, is Apple's version of it. */
export const MONO = "DejaVu Sans Mono";

const FILES = [
  { file: "InterDisplay-Medium.ttf", name: DISPLAY, weight: 500 },
  { file: "InterDisplay-SemiBold.ttf", name: DISPLAY, weight: 600 },
  { file: "Inter-Regular.ttf", name: TEXT, weight: 400 },
  { file: "DejaVuSansMono.ttf", name: MONO, weight: 400 },
] as const;

/** Width of a text at a font size of 1, without letter spacing. */
export type Measure = (text: string) => number;

export interface FontMetrics {
  measure: Measure;
  has: (character: string) => boolean;
}

/**
 * Advance widths of a TrueType file, from its `cmap`, `hmtx` and `kern` tables.
 * The layout needs them to choose line breaks and font sizes before satori draws.
 *
 * Only the headline font has kerning pairs that count at its size. Its file
 * carries them in the legacy `kern` table instead of `GPOS`: satori reads both,
 * and one format-0 list of pairs is all there is to parse here.
 */
export function readFontMetrics(data: Buffer): FontMetrics {
  const tables = new Map<string, number>();
  for (let index = 0; index < data.readUInt16BE(4); index++) {
    const record = 12 + index * 16;
    tables.set(data.toString("latin1", record, record + 4), data.readUInt32BE(record + 8));
  }
  const table = (tag: string) => {
    const offset = tables.get(tag);
    if (offset === undefined) throw new Error(`Sharing image font without a ${tag} table`);
    return offset;
  };

  const unitsPerEm = data.readUInt16BE(table("head") + 18);
  const metricCount = data.readUInt16BE(table("hhea") + 34);
  const hmtx = table("hmtx");
  const advance = (glyph: number) => data.readUInt16BE(hmtx + Math.min(glyph, metricCount - 1) * 4);

  const cmap = table("cmap");
  const glyphs = new Map<number, number>();
  for (let index = 0; index < data.readUInt16BE(cmap + 2); index++) {
    const start = cmap + data.readUInt32BE(cmap + 4 + index * 8 + 4);
    // Format 4 covers the Basic Multilingual Plane, all these subsets hold.
    if (data.readUInt16BE(start) !== 4) continue;
    const segments = data.readUInt16BE(start + 6) / 2;
    const ends = start + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const offsets = deltas + segments * 2;
    for (let segment = 0; segment < segments; segment++) {
      const last = data.readUInt16BE(ends + segment * 2);
      const delta = data.readUInt16BE(deltas + segment * 2);
      const offsetAt = offsets + segment * 2;
      const offset = data.readUInt16BE(offsetAt);
      for (let code = data.readUInt16BE(starts + segment * 2); code <= last && code !== 0xffff; code++) {
        const first = data.readUInt16BE(starts + segment * 2);
        const raw = offset === 0 ? code : data.readUInt16BE(offsetAt + offset + (code - first) * 2);
        const glyph = offset !== 0 && raw === 0 ? 0 : (raw + delta) & 0xffff;
        if (glyph) glyphs.set(code, glyph);
      }
    }
  }

  const kerning = new Map<number, number>();
  const kern = tables.get("kern");
  if (kern !== undefined) {
    // Header (4 bytes), then the first subtable: 6 bytes, the count, 6 of search hints.
    for (let index = 0; index < data.readUInt16BE(kern + 10); index++) {
      const pair = kern + 18 + index * 6;
      kerning.set(data.readUInt32BE(pair), data.readInt16BE(pair + 4));
    }
  }

  return {
    has: (character) => glyphs.has(character.codePointAt(0) ?? 0),
    measure: (text) => {
      let width = 0;
      let previous = 0;
      for (const character of text) {
        const glyph = glyphs.get(character.codePointAt(0) ?? 0) ?? 0;
        width += advance(glyph) + (kerning.get(previous * 0x10000 + glyph) ?? 0);
        previous = glyph;
      }
      return width / unitsPerEm;
    },
  };
}

export interface ShareFonts {
  /** What `ImageResponse` takes. */
  fonts: { name: string; data: Buffer; weight: 400 | 500 | 600; style: "normal" }[];
  display: FontMetrics;
  mono: FontMetrics;
}

async function readShareFonts(): Promise<ShareFonts> {
  const fonts = await Promise.all(
    FILES.map(async ({ file, name, weight }) => ({
      name, weight, style: "normal" as const, data: await readFile(path.join(DIRECTORY, file)),
    })),
  );
  return { fonts, display: readFontMetrics(fonts[0].data), mono: readFontMetrics(fonts[3].data) };
}

let loaded: Promise<ShareFonts> | undefined;

/** Read once per process: the files never change while the server runs. */
export function loadShareFonts(): Promise<ShareFonts> {
  loaded ??= readShareFonts().catch((error: unknown) => {
    loaded = undefined;
    throw error;
  });
  return loaded;
}
