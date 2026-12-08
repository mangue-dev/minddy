#!/usr/bin/env node
// Times every spoken word of a locale's voice, to set its "cues" (when each visual appears).
//
//   node video/tools/words.mjs landing --locale fr               words of every line, in film time
//   node video/tools/words.mjs landing --locale fr --line 01     one line
//   node video/tools/words.mjs landing --locale fr --energy 1.4 3.4
//
// Words come from whisper.cpp (whisper-cli, Homebrew's whisper-cpp) run on the chosen take of each line, so a
// time is the line's start plus the word's offset in the take. Whisper is often 0.15 to 0.25 s late on words
// spoken together ("you work on"): when a word must land exactly, read --energy, a table of loudness (dB) and
// zero crossings per 20 ms of the mixed voice between two times. A word starts where the loudness rises after
// a dip; consonants such as s, f, th and k show as a burst of zero crossings, so they mark an exact edge.
//
// The model: WHISPER_MODEL, or the first ggml model found in the usual places (a multilingual one, not ".en").
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { filmPaths, parseArgs, readLocale, rel, takesOf } from "./lib.mjs";

const { film, lang, flags } = parseArgs("node video/tools/words.mjs <film> [--locale <lang>] [--line <id>…] [--energy <from> <to>]");
const paths = filmPaths(film, lang);

if (flags.energy) {
  const from = Number(flags.energy);
  const to = Number(process.argv[process.argv.indexOf("--energy") + 2]);
  const wav = path.join(paths.work, "vo-16k.wav");
  if (!fs.existsSync(wav)) throw new Error(`${rel(wav)} is missing: run mix.mjs`);
  energy(wav, from, Number.isFinite(to) ? to : from + 2);
  process.exit(0);
}

const model = findModel();
const { voice } = readLocale(paths.locale);
const wanted = flags.line ? [].concat(flags.line).map(String) : null;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "film-words-"));
for (const line of voice.lines.filter((l) => !wanted || wanted.includes(l.id))) {
  const take = takesOf(paths.takes, line.id).find((t) => t.n === (line.take ?? 1));
  if (!take) throw new Error(`Line ${line.id} has no take ${line.take ?? 1}: run voice.mjs`);
  const wav = path.join(tmp, `${line.id}.wav`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", take.file, "-ac", "1", "-ar", "16000", wav]);
  const base = path.join(tmp, line.id);
  // One segment per word (-ml 1, split on words), with full JSON (-ojf) for millisecond offsets.
  execFileSync("whisper-cli", ["-m", model, "-f", wav, "-l", lang.split("-")[0], "-ml", "1", "-sow", "-ojf", "-of", base, "-np"], { stdio: "ignore" });
  const { transcription } = JSON.parse(fs.readFileSync(`${base}.json`, "utf8"));
  const words = transcription
    .map((s) => ({ text: s.text.trim(), at: line.start + s.offsets.from / 1000 }))
    .filter((w) => w.text);
  console.log(`\n${line.id}  ${line.text}`);
  console.log(words.map((w) => `  ${w.at.toFixed(2)}  ${w.text}`).join("\n"));
}
fs.rmSync(tmp, { recursive: true, force: true });

function findModel() {
  const candidates = [
    process.env.WHISPER_MODEL,
    path.join(os.homedir(), "Library/Application Support/superwhisper/ggml-small.bin"),
    "/opt/homebrew/share/whisper-cpp/ggml-small.bin",
    path.join(os.homedir(), ".cache/whisper/ggml-small.bin"),
  ].filter(Boolean);
  const found = candidates.find((file) => fs.existsSync(file));
  if (!found) throw new Error("No whisper model: set WHISPER_MODEL to a ggml model file (ggml-small.bin works for every language)");
  return found;
}

/** Loudness and zero crossings per 20 ms of a 16 kHz mono wav between two times, with a bar for the loudness. */
function energy(wav, from, to) {
  const pcm = execFileSync("ffmpeg", ["-loglevel", "error", "-ss", String(from), "-to", String(to), "-i", wav, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], { maxBuffer: 1 << 28 });
  const window = 320;
  console.log("  time    dB  zc");
  for (let i = 0; i + window <= pcm.length / 2; i += window) {
    let sum = 0;
    let crossings = 0;
    let previous = 0;
    for (let k = 0; k < window; k++) {
      const v = pcm.readInt16LE((i + k) * 2) / 32768;
      sum += v * v;
      if (k && v >= 0 !== previous >= 0) crossings++;
      previous = v;
    }
    const db = 10 * Math.log10(sum / window + 1e-12);
    const bar = "#".repeat(Math.max(0, Math.round((db + 60) / 3)));
    console.log(`${(from + i / 16000).toFixed(2).padStart(6)} ${db.toFixed(0).padStart(5)} ${String(crossings).padStart(3)}  ${bar}`);
  }
}
