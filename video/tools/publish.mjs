#!/usr/bin/env node
// Turns a rendered film into the files a web page serves, in public/videos/<film>/:
//   <lang>.mp4         H.264 for streaming (CRF 26, AAC 128k, moov atom first so playback starts at once)
//   <lang>.vtt         captions written from the voice lines and the length of each chosen take
//   <lang>-poster.webp the frame at the locale's "poster" time, shown before playback
//
//   node video/tools/render.mjs landing --locale fr     first, for output/video/landing/landing-fr.mp4
//   node video/tools/publish.mjs landing --locale fr
//
// A caption cue is a sentence of a line (a long one is cut again at its middle comma); its time is shared out
// within the take by length of text, which keeps a cue within a few tenths of the voice.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { REPO, duration, filmPaths, parseArgs, readLocale, rel, takesOf } from "./lib.mjs";

const { film, lang } = parseArgs("node video/tools/publish.mjs <film> [--locale <lang>]");
const paths = filmPaths(film, lang);
const locale = readLocale(paths.locale);
const source = path.join(REPO, "output/video", film, `${film}-${lang}.mp4`);
if (!fs.existsSync(source)) throw new Error(`${rel(source)} is missing: run render.mjs first`);
if (typeof locale.poster !== "number") throw new Error(`${rel(paths.locale)} needs "poster": the time of the poster frame, in seconds`);

const out = path.join(REPO, "public/videos", film);
fs.mkdirSync(out, { recursive: true });

const video = path.join(out, `${lang}.mp4`);
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error", "-i", source,
  "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-profile:v", "high", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", video,
]);

const poster = path.join(out, `${lang}-poster.webp`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(locale.poster), "-i", source, "-frames:v", 1, "-c:v", "libwebp", "-quality", "82", poster].map(String));

const captions = path.join(out, `${lang}.vtt`);
fs.writeFileSync(captions, vtt(cues()));

for (const file of [video, poster, captions]) console.log(`${rel(file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);

/** One cue per sentence of each voice line, timed within the line's chosen take. */
function cues() {
  const lines = locale.voice.lines;
  return lines.flatMap((line, index) => {
    const take = takesOf(paths.takes, line.id).find((t) => t.n === (line.take ?? 1));
    if (!take) throw new Error(`Line ${line.id} has no take ${line.take ?? 1}: run voice.mjs`);
    const next = lines[index + 1]?.start ?? locale.duration;
    const end = Math.min(line.start + duration(take.file), next - 0.05);
    const parts = sentences(line.text);
    const total = parts.reduce((sum, part) => sum + part.length, 0);
    let at = line.start;
    return parts.map((text) => {
      const cue = { from: at, to: at + ((end - line.start) * text.length) / total, text };
      at = cue.to;
      return cue;
    });
  });
}

/** Sentences of a line, cut after . ? ! or :, and a part longer than two caption rows cut at its middle comma. */
function sentences(text) {
  const parts = text.split(/(?<=[.?!:])\s+(?=\S)/u);
  return parts.flatMap(function cut(part) {
    if (part.length <= 84) return [part];
    const commas = [...part.matchAll(/,\s/g)].map((m) => m.index);
    if (!commas.length) return [part];
    const middle = commas.reduce((best, i) => (Math.abs(i - part.length / 2) < Math.abs(best - part.length / 2) ? i : best));
    return [part.slice(0, middle + 1), part.slice(middle + 2)].flatMap(cut);
  });
}

function vtt(list) {
  const stamp = (s) => {
    const ms = Math.round(s * 1000);
    const pad = (n, w = 2) => String(n).padStart(w, "0");
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
  };
  return `WEBVTT\n\n${list.map((c) => `${stamp(c.from)} --> ${stamp(c.to)}\n${c.text}`).join("\n\n")}\n`;
}
