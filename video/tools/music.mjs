#!/usr/bin/env node
// Generates a music track from the film's music.json (model, seed, prompt) with Lyria through OpenRouter:
// output/video/<film>/music/track-<seed>.mp3. Listen, then copy the one to keep to assets/audio/music.mp3.
// The music is shared by every language of a film.
//
//   node video/tools/music.mjs landing              the seed of music.json
//   node video/tools/music.mjs landing --seed 12    another seed, same prompt
//
// Lyria answers as a stream of chat chunks whose deltas carry base64 audio.
import fs from "node:fs";
import path from "node:path";
import { REPO, duration, logGeneration, openRouterKey, parseArgs, rel } from "./lib.mjs";

const { film, flags } = parseArgs("node video/tools/music.mjs <film> [--seed <n>]");
const spec = JSON.parse(fs.readFileSync(path.join(REPO, "video", film, "music.json"), "utf8"));
const seed = flags.seed ? Number(flags.seed) : spec.seed;

const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  method: "POST",
  headers: { Authorization: `Bearer ${openRouterKey()}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model: spec.model,
    stream: true,
    modalities: ["text", "audio"],
    audio: { format: "mp3" },
    seed,
    messages: [{ role: "user", content: spec.prompt }],
  }),
});
if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);

let pending = "";
let audio = "";
let generation = null;
const decoder = new TextDecoder();
for await (const chunk of res.body) {
  pending += decoder.decode(chunk, { stream: true });
  let end;
  while ((end = pending.indexOf("\n")) >= 0) {
    const line = pending.slice(0, end).trim();
    pending = pending.slice(end + 1);
    if (!line.startsWith("data:") || line === "data: [DONE]") continue;
    let event;
    try {
      event = JSON.parse(line.slice(5));
    } catch {
      continue;
    }
    if (event.error) throw new Error(JSON.stringify(event.error));
    generation ??= event.id ?? null;
    audio += event.choices?.[0]?.delta?.audio?.data ?? "";
  }
}
if (!audio) throw new Error("The answer held no audio");
const file = path.join(REPO, "output/video", film, "music", `track-${seed}.mp3`);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, Buffer.from(audio, "base64"));
logGeneration(film, { music: path.basename(file), model: spec.model, seed, id: generation });
console.log(`${rel(file)}  ${duration(file).toFixed(2)} s`);
