#!/usr/bin/env node
// Generates voice takes from a locale's script (locales/<lang>.json "voice"), one file per line and per try:
// output/video/<film>/<lang>/takes/<id>-<n>.mp3. A new run never overwrites a take; listen, then set the
// line's "take" to the one to keep (default 1) and run mix.mjs.
//
//   node video/tools/voice.mjs landing --locale fr              every line that has no take yet
//   node video/tools/voice.mjs landing --locale fr --line 04    one more take of line 04 (repeat --line)
//
// Any speech model of OpenRouter works: "voice" sets model, voice and, for models that only return WAV,
// "format": "wav". English uses ElevenLabs' Brian; French needs a native French voice (an English voice speaking
// French sounds Canadian). Every call is logged for costs.mjs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { duration, filmPaths, logGeneration, openRouterKey, parseArgs, readLocale, rel, takesOf } from "./lib.mjs";

const { film, lang, flags } = parseArgs("node video/tools/voice.mjs <film> [--locale <lang>] [--line <id>…]");
const paths = filmPaths(film, lang);
const { voice } = readLocale(paths.locale);
const wanted = flags.line ? [].concat(flags.line).map(String) : null;
const lines = voice.lines.filter((line) => (wanted ? wanted.includes(line.id) : !takesOf(paths.takes, line.id).length));
if (wanted) {
  const unknown = wanted.filter((id) => !voice.lines.some((line) => line.id === id));
  if (unknown.length) throw new Error(`No line ${unknown.join(", ")} in ${rel(paths.locale)}`);
}
if (!lines.length) {
  console.log("Every line has a take. Pass --line <id> for another one.");
  process.exit(0);
}

fs.mkdirSync(paths.takes, { recursive: true });
const key = openRouterKey();
// Some models (Google's) only answer in WAV: take that and encode the take to MP3 like the others.
const format = voice.format ?? "mp3";
for (const line of lines) {
  const res = await fetch("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: voice.model, voice: voice.voice, input: line.text, response_format: format }),
  });
  if (!res.ok) throw new Error(`Line ${line.id}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const n = (takesOf(paths.takes, line.id).at(-1)?.n ?? 0) + 1;
  const file = path.join(paths.takes, `${line.id}-${n}.mp3`);
  const audio = Buffer.from(await res.arrayBuffer());
  if (format === "mp3") fs.writeFileSync(file, audio);
  else execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "pipe:0", "-b:a", "192k", file], { input: audio });
  logGeneration(film, { lang, line: line.id, take: n, model: voice.model, voice: voice.voice, chars: line.text.length, id: res.headers.get("x-generation-id") });
  console.log(`${rel(file)}  ${duration(file).toFixed(2)} s  ${line.text}`);
}
