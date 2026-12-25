import { build } from "esbuild";
import { chmod, mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * THE RUNNER BUNDLE (MIN-1212).
 *
 * One ES module, `runner/dist/minddy-runner.mjs`, with no dependency to
 * install: the code agent engine the desktop app runs (`lib/code-agent/engine`),
 * the shared session code (`lib/code-agent`) and the runner's own loop. npm
 * publishes it as `minddy-runner`, with the version of the app: the instance
 * says "Update available" to a runner behind its own version.
 *
 * Nothing here may draw from React, Next or server code; the ceiling below
 * makes that fail at build rather than on someone's machine.
 */

const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(dir, "..");
const OUT = path.join(repo, "runner", "dist", "minddy-runner.mjs");
/** The engine, the shared session code and zod's schemas, with room to grow. */
const MAX_BUNDLE_BYTES = 1_200_000;

const { version } = JSON.parse(await readFile(path.join(repo, "package.json"), "utf8"));
const runnerPackage = JSON.parse(await readFile(path.join(repo, "runner", "package.json"), "utf8"));
if (runnerPackage.version !== version) {
  console.error(`[build:runner] runner/package.json is ${runnerPackage.version}, the app is ${version}: they release together.`);
  process.exit(1);
}

/**
 * zod re-exports its error messages in every language, about 360 KB that no
 * bundler can drop. The runner reads none of them: only English, zod's default,
 * is kept.
 */
const zodEnglishOnly = {
  name: "zod-english-only",
  setup({ onLoad }) {
    onLoad({ filter: /[\\/]zod[\\/]v4[\\/]locales[\\/]index\.js$/ }, () => ({
      contents: 'export { default as en } from "./en.js";',
    }));
  },
};

await mkdir(path.dirname(OUT), { recursive: true });
const result = await build({
  entryPoints: [path.join(repo, "runner", "src", "main.ts")],
  outfile: OUT,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  banner: {
    // A shebang for npm's bin, and `require` for the few CommonJS modules in the bundle.
    js: "#!/usr/bin/env node\nimport { createRequire as __minddyRequire } from \"node:module\";\nconst require = __minddyRequire(import.meta.url);",
  },
  define: { __RUNNER_VERSION__: JSON.stringify(version) },
  // No minification: when the runner breaks on someone's machine, the call stack is all we have.
  minify: false,
  sourcemap: false,
  tsconfig: path.join(repo, "runner", "tsconfig.json"),
  logLevel: "info",
  metafile: true,
  plugins: [zodEnglishOnly],
});
await chmod(OUT, 0o755);

const { size } = await stat(OUT);
if (size > MAX_BUNDLE_BYTES) {
  const inputs = Object.entries(Object.values(result.metafile.outputs)[0].inputs)
    .sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput)
    .slice(0, 8)
    .map(([file, input]) => `  ${(input.bytesInOutput / 1024).toFixed(0)} KB  ${file}`)
    .join("\n");
  console.error(`[build:runner] ${OUT} is ${size} bytes, over ${MAX_BUNDLE_BYTES}. Largest inputs:\n${inputs}`);
  process.exit(1);
}
console.log(`[build:runner] minddy-runner ${version}: ${(size / 1024).toFixed(0)} KB`);
