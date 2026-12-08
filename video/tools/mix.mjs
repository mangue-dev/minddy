#!/usr/bin/env node
// Places the chosen take of each line at its "start" and mixes the voice track: assets/audio/<lang>/vo.mp3.
// It also writes output/video/<film>/<lang>/vo-16k.wav, the mono 16 kHz copy words.mjs reads.
//
//   node video/tools/mix.mjs landing --locale fr
//
// A line keeps take 1 unless it sets "take". Lines must not overlap: the script stops if one would start before
// the previous one ends, and prints each gap so the pacing can be checked. Put the printed duration in the
// locale's "voiceDuration" (the music runs to "duration", a few seconds longer).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { duration, filmPaths, parseArgs, readLocale, rel, takesOf } from "./lib.mjs";

const { film, lang } = parseArgs("node video/tools/mix.mjs <film> [--locale <lang>]");
const paths = filmPaths(film, lang);
const { voice } = readLocale(paths.locale);

let previousEnd = 0;
let previousId = "";
const parts = voice.lines.map((line) => {
  const takes = takesOf(paths.takes, line.id);
  const take = takes.find((t) => t.n === (line.take ?? 1));
  if (!take) throw new Error(`Line ${line.id} has no take ${line.take ?? 1}: run voice.mjs`);
  const length = duration(take.file);
  const gap = line.start - previousEnd;
  if (gap < 0) throw new Error(`Line ${line.id} starts ${(-gap).toFixed(2)} s before line ${previousId} ends: move its start`);
  console.log(`${line.id.padEnd(4)} ${line.start.toFixed(2).padStart(6)} → ${(line.start + length).toFixed(2).padStart(6)}  gap ${gap.toFixed(2)} s  take ${take.n}`);
  previousEnd = line.start + length;
  previousId = line.id;
  return { file: take.file, delay: Math.round(line.start * 1000) };
});

fs.mkdirSync(path.dirname(paths.voice), { recursive: true });
const inputs = parts.flatMap((p) => ["-i", p.file]);
const delays = parts.map((p, i) => `[${i}]adelay=${p.delay}|${p.delay}[a${i}]`).join(";");
const mix = `${delays};${parts.map((_, i) => `[a${i}]`).join("")}amix=inputs=${parts.length}:normalize=0:duration=longest`;
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", mix, "-ar", "44100", "-b:a", "192k", paths.voice]);
fs.mkdirSync(paths.work, { recursive: true });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", paths.voice, "-ac", "1", "-ar", "16000", path.join(paths.work, "vo-16k.wav")]);
console.log(`${rel(paths.voice)}  ${duration(paths.voice).toFixed(2)} s: set "voiceDuration" to it`);
