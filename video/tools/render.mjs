#!/usr/bin/env node
// Builds and renders a film for one language: output/video/<film>/<film>-<lang>.mp4, 1920×1080, 30 fps,
// loudness normalised to -14 LUFS (the level of web video players), fast start for streaming.
//
//   node video/tools/render.mjs landing --locale fr
//
// The renderer is HyperFrames, pinned below: it seeks the page's GSAP timeline frame by frame in Chromium and
// muxes the <audio> clips. Its telemetry is turned off.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { REPO, duration, filmPaths, parseArgs, rel } from "./lib.mjs";

const HYPERFRAMES = "hyperframes@0.10.24";

const { film, lang } = parseArgs("node video/tools/render.mjs <film> [--locale <lang>]");
const paths = filmPaths(film, lang);
const out = path.join(REPO, "output/video", film);
fs.mkdirSync(out, { recursive: true });
const raw = path.join(out, `${film}-${lang}-raw.mp4`);
const final = path.join(out, `${film}-${lang}.mp4`);

execFileSync(process.execPath, [path.join(REPO, "video/tools/build.mjs"), film, "--locale", lang], { stdio: "inherit" });
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" };
// The check is a report, not a gate: it exits with an error on warnings that every render of the landing film
// has (fallback fonts named by the app's CSS, Tailwind transition classes the timeline never triggers). Read it
// for anything new.
try {
  execFileSync("npx", ["-y", HYPERFRAMES, "check"], { cwd: paths.root, env, stdio: "inherit" });
} catch {
  console.warn("hyperframes check reported problems (above); rendering anyway.");
}
execFileSync("npx", ["-y", HYPERFRAMES, "render", "-o", raw, "-w", "4", "--quiet"], { cwd: paths.root, env, stdio: "inherit" });
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error", "-i", raw,
  "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
  "-movflags", "+faststart", final,
]);
fs.rmSync(raw);
console.log(`${rel(final)}  ${duration(final).toFixed(2)} s`);
