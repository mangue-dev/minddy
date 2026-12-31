import { build } from "esbuild";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { latestCompatibilityEntry } from "../lib/self-hosting-release-core.mjs";
import { assembleKit, desktopServerImages } from "./desktop-self-host-kit.mjs";

/**
 * THE ELECTRON SHELL BUNDLE (MIN-291).
 *
 * Two files, and two only: the main process and the preload. They
 * import from `lib/desktop/` (the navigation guard, the deep link parsing,
 * the bridge contract), which is the TypeScript of the repository with its aliases `@/…` — a
 * bundle is therefore the shortest way to get JS that Electron loads tel
 * which, without `node_modules` to install in the app.
 *
 * The preload is bundled **in CJS and without `sandbox: false`**: in a renderer
 * in `sandbox: true`, Electron loads the preload in a restricted context which
 * only knows `require('electron')` and a few modules — no ESM, no
 * `node_modules`. Everything it touches must therefore be IN the file.
 *
 * Nothing bundled here must draw from React, Next or code
 * server: hence the cap below, which makes the crash visible at build
 * rather than in a signed app. This is the same safeguard as the
 * microVM bundle, for the same reason — what goes out to people doesn't get read again.
 */

const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(dir, "..");
const OUT_DIR = path.join(repo, "desktop", "dist");

/**
 * A THIN shell (§1 of docs/desktop-electron.md): main + preload, in bytes.
 * Raised from 200 000 for MIN-1142: the shell must give the instances it
 * installed their own Supabase keys even when their clone predates them, so
 * it carries that logic itself (about 7.5 KB unminified). Raised again for
 * MIN-1147: the shell installs, updates, backs up, restores and watches the
 * local instance itself (its Docker backend, runtime and menu, about 55 KB
 * unminified), where it used to start a clone's launcher. Raised again for
 * MIN-1161: the shell tells a slow Docker from a missing one, starts Docker
 * Desktop without its window and logs why (about 8 KB unminified). Raised
 * again for MIN-1164: the shell turns off a second factor its local instance
 * no longer offers before signing its account in (about 3 KB unminified).
 * Raised again for MIN-1179: the recovery dialogs speak the window's language,
 * so the shell carries their six translations (about 5 KB unminified).
 * Raised again for MIN-1132: the shell finds the code agent CLIs, links a
 * repository folder per project and runs their sessions (about 20 KB
 * unminified), and drives Claude Code, Codex and OpenCode through their own
 * protocols, one adapter each (about 96 KB unminified for the three), then
 * makes and removes each session's git worktree (about 14 KB unminified),
 * stops the CLIs cleanly when the app quits or changes server and gives each
 * session minddy's MCP server (about 13 KB unminified for the two). OpenCode 2
 * replaced its server API, so OpenCode has a second client and translator for
 * the v2 API next to the first (about 30 KB unminified). A message's
 * mentions reach the CLI named, through the mention link parser (about 8 KB
 * unminified). Switching a session's permission mode adds each CLI's modes
 * and the calls that apply them (about 6 KB unminified). Raised again for
 * MIN-1203: the shell saves the files sent to a CLI, hands them over in each
 * CLI's own form and makes the previews of the images the agent reads (about
 * 19 KB unminified). Raised again for MIN-1205: each adapter recognizes its
 * CLI's context compaction (about 5 KB unminified for the four), tells each
 * CLI where it runs, and records each turn's changes as git trees to save
 * every changed file's diff with the conversation (about 8 KB unminified),
 * then reads each CLI's task list (about 4 KB unminified for the four), and
 * lists and runs each CLI's "/" commands (about 9 KB unminified for the four),
 * turns on the fast mode of the models that offer it, and reads how much of
 * the person's plan Claude Code and Codex have used (about 5 KB unminified).
 * Raised again for MIN-1212: the shell lists a folder's subfolders for
 * minddy's folder browser and links the repository chosen there, with the
 * validators of both channels (about 5 KB unminified). Raised again for
 * MIN-1233: a session works in the repository folder unless it asks for a
 * worktree, so the shell tells its CLI whose folder it is and reads whether a
 * turn committed or pushed there (about 3 KB unminified). Raised again for
 * MIN-1275: the shell keeps a repository's own CLI settings out until the
 * person trusts them and compares them again before each turn (about 13 KB
 * unminified), and the checks of the security audit of Code mode cover the
 * adapters, worktrees, approvals and folders (about 15 KB unminified). Raised
 * again for MIN-1297: the shell installs Docker step by step, waits for the
 * person's permission, reports each download, deletes the local instance and
 * confirms it in the six languages (about 15 KB unminified). Raised again for
 * MIN-1302: the shell asks each CLI for replies to offer and takes them out of
 * its messages, live text included (about 4 KB unminified). Raised again for
 * MIN-1308: a session can run in a folder the shell keeps for it, without the
 * project's, and its CLI is told so (about 4 KB unminified). Raised again for
 * MIN-1307: the shell reads in git which branches each turn committed to, in
 * the worktrees its agent made too (about 9 KB unminified). Raised again for
 * MIN-1283: the shell has OpenCode's server password removed before the agent's
 * commands run, with a plugin for OpenCode 1 (about 2 KB unminified). Raised
 * again for MIN-1324: each adapter reports the prompt, model and reasoning of
 * the sub-agents its CLI starts (about 3 KB unminified for the four). Raised
 * again for MIN-1279: a side chat starts from a copy of its main conversation's
 * session, and the shell carries the notes between the two (about 10 KB
 * unminified). Raised again for MIN-1327: the adapters report how full the
 * context is while a turn runs (about 3 KB unminified). Raised again for
 * MIN-1334: each adapter tells which commands its CLI left in the background
 * and stops one on request (about 9 KB unminified for the four). Raised again
 * for MIN-1375: the shell recognizes the local servers among them, finds their
 * address and draws their page (about 19 KB unminified). Raised again for
 * MIN-1284: the OpenCode 2 adapter tells a result card published from a script
 * as a call of its own (about 1 KB unminified). Raised again for MIN-1380: the
 * adapters read how tests went before they cut a long output, whose end holds
 * the totals (about 12 KB unminified for the runners they know). Raised again for MIN-1368:
 * the app asks before it updates itself or the local instance, and remembers
 * the answer (about 6 KB unminified). Raised again for MIN-1280: the shell keeps
 * several accounts of Claude Code and Codex, each in a folder it links to the
 * person's own settings, signs them in and out, and starts each conversation
 * with its own (about 17 KB unminified). Raised again for MIN-1406: each
 * adapter tells when its CLI read a message or did not take it, and moves the
 * command that keeps it from being read to the background; Codex, which has no
 * request for it, has its turn taken over by another one (about 15 KB
 * unminified for the four). Raised again for MIN-1281: the shell drives any
 * agent that speaks the Agent Client Protocol, Antigravity, GitHub Copilot and
 * Kimi Code among them, relays minddy's MCP server to it, and takes the agents
 * a person adds after a dialog in the six languages, tells their approvals,
 * background commands and own turns apart, and starts them without their owner's
 * MCP servers for a teammate, in the engine it shares with the runner (about
 * 92 KB unminified). Raised again for MIN-1278: the shell finds a conversation's
 * folder and opens the system's terminal in it (about 4 KB unminified).
 */
const MAX_BUNDLE_BYTES = 835_000;

await mkdir(OUT_DIR, { recursive: true });

/**
 * THE VERSION OF THE APP IS THAT OF THE DEPOSIT (MIN-292).
 *
 * A single number for the web app and the shell, and this is not a vanity
 * of storage: the shell is a window on `www.minddy.app`, therefore " what
 * version of minddy is this? » has only one honest answer. Two distinct
 * numbers would require translating from one to the other to read a bug report — the user agent window (`minddy-desktop/<version>`) and the
 * "About" window both carry this number.
 *
 * **It is copied rather than derived at runtime** because it is
 * electron-builder which reads it, in `desktop/package.json`, and it only knows
 * this file. Seeing it move in a diff is therefore normal, and that's even the point: a publication accompanies it, not the other way around.
 *
 * **What it doesn't trigger**: an update among people. The feed
 * only announces what has been published (`latest-mac.yml`); mount this number without
 * publishing binary doesn't tell anyone anything.
 */
const repoPkgPath = path.join(repo, "package.json");
const desktopPkgPath = path.join(repo, "desktop", "package.json");
const { version } = JSON.parse(await readFile(repoPkgPath, "utf8"));
const desktopPkgRaw = await readFile(desktopPkgPath, "utf8");
const desktopPkg = JSON.parse(desktopPkgRaw);

if (desktopPkg.version !== version) {
  const previous = desktopPkg.version;
  desktopPkg.version = version;
  // Targeted rewriting of the file as it is written, including indentation:
  // `JSON.stringify` would reformat the entire file for a single field.
  await writeFile(
    desktopPkgPath,
    desktopPkgRaw.replace(
      /"version":\s*"[^"]*"/,
      `"version": ${JSON.stringify(version)}`
    )
  );
  console.log(`[build:desktop] version ${previous} → ${version} (repository version)`);
}

/**
 * The local instance the app runs (MIN-1147): the release's server and
 * operations images, pinned by digest in a release build, and the kit of
 * bootstrap scripts and Supabase files it runs against the instance folder.
 * Injected as constants so the shell does not bundle the compatibility table.
 */
const compatibility = JSON.parse(
  await readFile(path.join(repo, "deploy", "self-hosted", "compatibility.json"), "utf8")
);
const serverImages = desktopServerImages({ version, compatibilityEntry: latestCompatibilityEntry(compatibility.entries) });
if (!serverImages.server) {
  console.log(
    "[build:desktop] no server image: this build cannot install a local instance. Build one from this tree with `node scripts/desktop-dev-images.mjs` (see desktop/README.md)."
  );
} else if (!serverImages.pinned) {
  console.log(`[build:desktop] development build: the local instance runs ${serverImages.server}, built from this tree.`);
}
const kit = assembleKit(repo, path.join(OUT_DIR, "self-host"));
console.log(`[build:desktop] self-hosting kit: ${Object.keys(kit.manifest.files).length} files`);

/**
 * The shell only asks whether a path is a public page (`window-routes.ts`):
 * it gets the paths of `lib/public-routes.ts`, worked out here from that
 * table, without the metadata of each page. Another import from that module
 * fails the build.
 */
const publicRoutePaths = {
  name: "public-route-paths",
  setup({ onLoad }) {
    onLoad({ filter: /[\\/]lib[\\/]public-routes\.ts$/ }, async ({ path: file }) => {
      const table = await build({
        entryPoints: [file], bundle: true, write: false, format: "esm", platform: "node",
        tsconfig: path.join(repo, "tsconfig.json"), logLevel: "silent",
      });
      const source = Buffer.from(table.outputFiles[0].contents).toString("base64");
      const { PUBLIC_ROUTE_PATHS } = await import(`data:text/javascript;base64,${source}`);
      return { contents: `export const PUBLIC_ROUTE_PATHS = new Set(${JSON.stringify([...PUBLIC_ROUTE_PATHS])});` };
    });
  },
};

const result = await build({
  entryPoints: [
    path.join(repo, "desktop", "src", "main.ts"),
    path.join(repo, "desktop", "src", "preload.ts"),
  ],
  outdir: OUT_DIR,
  bundle: true,
  platform: "node",
  format: "cjs",
  // Electron 43 ships Node 24 — measured in MIN-290, which is also the target of the
  // bundle du harness de l'agent (§7.3).
  target: "node24",
  // `electron` is provided by the runtime, never by us. `electron-updater`,
  // however, is a real npm dependency: electron-builder packages it in the app
  // (from its production `node_modules`) and loads it through `require` at runtime.
  // Bundling it here would include it twice — and, most importantly, it reads
  // `app-update.yml` through its own package path.
  external: ["electron", "electron-updater"],
  define: {
    __MINDDY_SELF_HOSTING_RELEASE__: JSON.stringify(serverImages.release),
    __MINDDY_SERVER_IMAGE__: JSON.stringify(serverImages.server),
    __MINDDY_OPS_IMAGE__: JSON.stringify(serverImages.ops),
    __MINDDY_SCHEDULER_IMAGE__: JSON.stringify(serverImages.scheduler),
    __MINDDY_SELF_HOST_KIT_SHA256__: JSON.stringify(kit.sha256),
  },
  // No minification: when the shell breaks for someone, the call stack is all we have.
  minify: false,
  sourcemap: false,
  tsconfig: path.join(repo, "desktop", "tsconfig.json"),
  logLevel: "info",
  metafile: true,
  plugins: [publicRoutePaths],
});

// Metafile paths are relative to the CURRENT DIRECTORY, not the repository:
// this script runs from either the root or `desktop/`.
for (const [file, output] of Object.entries(result.metafile.outputs)) {
  const { size } = await stat(path.resolve(process.cwd(), file));
  if (size > MAX_BUNDLE_BYTES) {
    const inputs = Object.entries(output.inputs)
      .sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput)
      .slice(0, 5)
      .map(([f, i]) => `  ${(i.bytesInOutput / 1024).toFixed(0)} KB  ${f}`)
      .join("\n");
    console.error(
      `[build:desktop] ${file} is ${(size / 1024).toFixed(0)} KB, above the ${(MAX_BUNDLE_BYTES / 1024).toFixed(0)} KB ceiling.\nLargest contributors:\n${inputs}`
    );
    process.exit(1);
  }
  console.log(`[build:desktop] ${file} — ${(size / 1024).toFixed(1)} KB`);
}

/**
 * The server-choice page (MIN-781): a React page of the web app, shipped in
 * the desktop app so that choosing a server works before any server and
 * offline. Bundled without Next.js (`next-intl` resolves to its runtime,
 * `use-intl`), styled by the product's Tailwind tokens compiled for its own
 * files, and served by the shell from `minddy-app://welcome/`. Minified, unlike
 * the main process: this is a page, and its stack traces stay in DevTools.
 * Ceiling raised from 450 000 for MIN-1297: the page follows an installation
 * step by step in the six languages it carries (about 24 KB), and carries the
 * `Common` texts of the primitives it uses (about 10 KB).
 */
const WELCOME_DIR = path.join(OUT_DIR, "welcome");
const MAX_WELCOME_BYTES = 490_000;
await mkdir(WELCOME_DIR, { recursive: true });
const requireRoot = createRequire(path.join(repo, "package.json"));
// `use-intl` as next-intl itself resolves it: it is next-intl's dependency, not
// the app's, so pnpm does not necessarily hoist it to the root.
const useIntlEntry = createRequire(requireRoot.resolve("next-intl")).resolve("use-intl");
let useIntlDirectory = path.dirname(useIntlEntry);
while (path.basename(useIntlDirectory) !== "use-intl") useIntlDirectory = path.dirname(useIntlDirectory);
const welcome = await build({
  entryPoints: [path.join(repo, "components", "desktop", "server-choice-entry.tsx")],
  outfile: path.join(WELCOME_DIR, "welcome.js"),
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "chrome140",
  jsx: "automatic",
  minify: true,
  sourcemap: false,
  alias: { "next-intl": useIntlDirectory },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  tsconfig: path.join(repo, "tsconfig.json"),
  logLevel: "warning",
  metafile: true,
});
const welcomeCssInput = path.join(repo, "components", "desktop", "server-choice.css");
// Tailwind reads the classes of the files the stylesheet lists, and nothing
// else: a component the page gains without its line there ships unstyled.
const welcomeSources = new Set(
  [...(await readFile(welcomeCssInput, "utf8")).matchAll(/@source "([^"]+)"/g)]
    .map(([, source]) => path.resolve(path.dirname(welcomeCssInput), source)),
);
const unstyled = Object.keys(welcome.metafile.inputs)
  .map((file) => path.resolve(process.cwd(), file))
  .filter((file) => file.startsWith(path.join(repo, "components") + path.sep) && file.endsWith(".tsx"))
  .filter((file) => !file.endsWith("-entry.tsx") && !welcomeSources.has(file));
if (unstyled.length > 0) {
  console.error(`[build:desktop] components/desktop/server-choice.css has no @source for:\n${unstyled.map((file) => `  ${path.relative(repo, file)}`).join("\n")}`);
  process.exit(1);
}
// PostCSS as the Tailwind plugin resolves it: it is that plugin's dependency
// (the root only pins its version in overrides), so pnpm may not hoist it.
const tailwindPluginEntry = requireRoot.resolve("@tailwindcss/postcss");
// import() takes a URL: a bare absolute path works on macOS and Linux but is
// read as a `d:` URL scheme on Windows (the Store build runs there).
const { default: postcss } = await import(pathToFileURL(createRequire(tailwindPluginEntry).resolve("postcss")).href);
const { default: tailwind } = await import(pathToFileURL(tailwindPluginEntry).href);
const welcomeCss = await postcss([tailwind({ base: repo, optimize: { minify: true } })]).process(
  await readFile(welcomeCssInput, "utf8"),
  { from: welcomeCssInput, to: path.join(WELCOME_DIR, "welcome.css") },
);
await writeFile(path.join(WELCOME_DIR, "welcome.css"), welcomeCss.css);
await copyFile(path.join(repo, "app", "fonts", "inter-latin.woff2"), path.join(WELCOME_DIR, "inter-latin.woff2"));
// A document that loads nothing but its own files: no network, no inline script.
await writeFile(
  path.join(WELCOME_DIR, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:">
    <meta name="color-scheme" content="light dark">
    <title>minddy</title>
    <link rel="stylesheet" href="/welcome.css">
    <script type="module" src="/welcome.js"></script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`,
);
for (const file of Object.keys(welcome.metafile.outputs)) {
  const { size } = await stat(path.resolve(process.cwd(), file));
  if (size > MAX_WELCOME_BYTES) {
    console.error(`[build:desktop] ${file} is ${(size / 1024).toFixed(0)} KB, above the ${(MAX_WELCOME_BYTES / 1024).toFixed(0)} KB ceiling.`);
    process.exit(1);
  }
  console.log(`[build:desktop] ${file} — ${(size / 1024).toFixed(1)} KB`);
}
console.log(`[build:desktop] ${path.relative(process.cwd(), path.join(WELCOME_DIR, "welcome.css"))} — ${(welcomeCss.css.length / 1024).toFixed(1)} KB`);
