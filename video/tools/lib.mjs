// Shared helpers of the film tools: arguments, paths, locale files, audio probes and the OpenRouter key.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * Parses `<film> [--locale <lang>] [--flag value…]`. Values of a repeated flag are collected:
 * `--line 03 --line 05a` gives flags.line = ["03", "05a"].
 */
export function parseArgs(usage) {
  const argv = process.argv.slice(2);
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const name = arg.slice(2);
    const value = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    flags[name] = name in flags ? [].concat(flags[name], value) : value;
  }
  const [film, ...rest] = positional;
  if (!film || !fs.existsSync(path.join(REPO, "video", film, "composition.tpl"))) {
    console.error(`Usage: ${usage}`);
    process.exit(1);
  }
  const lang = typeof flags.locale === "string" ? flags.locale : "en";
  return { film, lang, flags, rest };
}

/** Folders of a film: its sources in video/<film>, its working files in the ignored output/video/<film>/<lang>. */
export function filmPaths(film, lang) {
  const root = path.join(REPO, "video", film);
  const work = path.join(REPO, "output/video", film, lang);
  return {
    root,
    locale: path.join(root, "locales", `${lang}.json`),
    voice: path.join(root, "assets/audio", lang, "vo.mp3"),
    work,
    takes: path.join(work, "takes"),
  };
}

export function readLocale(file) {
  if (!fs.existsSync(file)) throw new Error(`${path.relative(REPO, file)} does not exist`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Duration of an audio or video file in seconds. */
export function duration(file) {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Number(out.trim());
}

/** The take files of a line, oldest first: takes/<id>-1.mp3, takes/<id>-2.mp3… */
export function takesOf(dir, id) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((f) => f.match(new RegExp(`^${id}-(\\d+)\\.mp3$`)))
    .filter(Boolean)
    .map((m) => ({ n: Number(m[1]), file: path.join(dir, m[0]) }))
    .sort((a, b) => a.n - b.n);
}

/** OPENROUTER_API_KEY from the environment or the repository's .env. Never print it. */
export function openRouterKey() {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY;
  const env = path.join(REPO, ".env");
  const match = fs.existsSync(env) && fs.readFileSync(env, "utf8").match(/^OPENROUTER_API_KEY=(.*)$/m);
  if (!match) throw new Error("OPENROUTER_API_KEY is missing from the environment and from .env");
  return match[1].trim().replace(/^["']|["']$/g, "");
}

export const rel = (file) => path.relative(REPO, file);

/**
 * Appends one paid call to output/video/<film>/generations.jsonl, with OpenRouter's generation id, so
 * costs.mjs can look up what it cost. The file is working material and stays out of the repository.
 */
export function logGeneration(film, entry) {
  const file = path.join(REPO, "output/video", film, "generations.jsonl");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n");
}
