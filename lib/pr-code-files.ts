import { BINARY_EXTENSIONS, IMAGE_TYPES, extensionOf } from "@/lib/diff-binary";

/**
 * Which files of a pull request the security scan reads (MIN-1329): the ones
 * whose change can carry a flaw. Text for people, media, lockfiles, generated
 * output, data and tests are left out; what looks like configuration but runs
 * something (SQL, Dockerfile, shell, workflows, `package.json`) stays in.
 *
 * The rule is an exclusion list on purpose: an extension nobody listed is
 * read, so a language missing from this file is never skipped in silence.
 */

/** Text a person reads, or data a program loads: neither runs. */
const TEXT_EXTENSIONS = new Set([
  "md", "mdx", "markdown", "txt", "rst", "adoc", "asciidoc", "org", "rtf", "tex", "log",
  "csv", "tsv", "ndjson", "jsonl", "geojson", "parquet",
  "po", "pot", "mo", "xliff", "xlf", "strings", "arb", "resx",
  "snap", "map", "patch", "diff", "lock",
  "doc", "docx", "odt", "xls", "xlsx", "ods", "ppt", "pptx", "odp",
]);

const LOCKFILES = new Set([
  "package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb",
  "deno.lock", "cargo.lock", "gemfile.lock", "composer.lock", "poetry.lock", "pdm.lock", "uv.lock",
  "pipfile.lock", "go.sum", "go.work.sum", "podfile.lock", "package.resolved", "pubspec.lock",
  "mix.lock", "flake.lock", "gradle.lockfile", "packages.lock.json", "conan.lock",
]);

/** Prose files that usually have no extension. */
const PROSE_NAMES = new Set([
  "license", "licence", "copying", "notice", "authors", "contributors", "changelog", "readme", "codeowners",
]);

/** Directories that are installed, generated or hold tests, whatever is around them. */
const LEFT_OUT_DIRECTORIES = new Set([
  "node_modules", "third_party", "bower_components", "pods", "site-packages",
  ".next", ".nuxt", ".output", ".svelte-kit", "__pycache__", "__generated__",
  "__tests__", "__mocks__", "__snapshots__", "__fixtures__", "testdata",
]);

/** The same, named with a word an address may hold too: `/api/connections/test`, `/build`. */
const LEFT_OUT_WORDS = new Set([
  "vendor", "dist", "build", "coverage", "generated",
  "test", "tests", "spec", "specs", "fixtures", "e2e", "cypress",
]);

/** Directories whose subdirectories are the segments of an address. */
const ROUTER_DIRECTORIES = new Set(["routes", "pages"]);
/** The files a router gives an address to, by their name: Next.js and SvelteKit. */
const ROUTE_FILE = /^(?:(?:route|page|layout)|\+(?:server|page|layout)(?:\.server)?)\.(?:[jt]sx?|svelte)$/u;

/** Whether one of these directories holds installed, generated or test files. */
function isLeftOutDirectory(directories: readonly string[], base: string): boolean {
  if (directories.some((segment) => LEFT_OUT_DIRECTORIES.has(segment))) return true;
  if (ROUTE_FILE.test(base)) return false;
  const router = directories.findIndex((segment) => ROUTER_DIRECTORIES.has(segment));
  return directories.slice(0, router === -1 ? undefined : router).some((segment) => LEFT_OUT_WORDS.has(segment));
}

/** Directories of translation catalogs: their JSON and YAML hold text. */
const CATALOG_DIRECTORIES = new Set([
  "messages", "locales", "locale", "i18n", "l10n", "translations", "lang", "langs",
]);

const TEST_NAME = /(?:[._-](?:test|tests|spec|specs|e2e|stories)\.[^.]+$)|(?:^test_[^/]*\.py$)|(?:^conftest\.py$)/u;
/** `UserServiceTest.java`: the capital tells it from `latest.cs`. */
const TEST_CLASS_NAME = /[a-z0-9]Tests?\.(?:java|kt|kts|cs|swift|scala|groovy|php)$/u;
const MINIFIED_NAME = /[.-](?:min|bundle|chunk)\.(?:js|mjs|cjs|css)$/u;
const GENERATED_NAME = /(?:\.(?:generated|gen|g|pb|designer)\.[^.]+$)|(?:_pb2(?:_grpc)?\.pyi?$)|(?:_generated\.[^.]+$)/u;

/**
 * JSON files that decide what runs or who may do what. Every other JSON file
 * is data: seeds, fixtures, schemas and catalogs would fill the batches with
 * text no question applies to.
 */
const EXECUTABLE_JSON = /^(?:package|composer|deno|vercel|firebase|serverless|now|app|manifest|tsconfig[^/]*|project|angular|nx|turbo|renovate|appsettings[^/]*|.*policy|.*polic(?:y|ies)[^/]*|.*rules|.*config|.*settings|.*claims|.*cors|.*iam[^/]*)\.jsonc?$/u;

/** Whether a change to this file can carry a security flaw worth asking about. */
export function isReviewableCodeFile(filename: string): boolean {
  const segments = filename.toLowerCase().split("/").filter(Boolean);
  const base = segments.at(-1);
  if (!base) return false;
  const directories = segments.slice(0, -1);
  if (isLeftOutDirectory(directories, base)) return false;
  if (LOCKFILES.has(base) || PROSE_NAMES.has(base)) return false;
  const extension = extensionOf(base);
  if (extension in IMAGE_TYPES || BINARY_EXTENSIONS.has(extension) || TEXT_EXTENSIONS.has(extension)) return false;
  if (TEST_NAME.test(base) || TEST_CLASS_NAME.test(filename) || MINIFIED_NAME.test(base) || GENERATED_NAME.test(base)) return false;
  if (/^(?:json|jsonc|json5|ya?ml|properties|toml)$/u.test(extension)
    && directories.some((segment) => CATALOG_DIRECTORIES.has(segment))) return false;
  if (extension === "json" || extension === "jsonc" || extension === "json5") return EXECUTABLE_JSON.test(base);
  return true;
}

/** The fields of a forge file entry this module reads. */
export interface PullRequestCodeFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
  patch_withheld?: boolean;
}

/**
 * The code files a scan reads, and the names of those it cannot read because
 * the forge sent no diff (too large). A removed file, or one renamed or
 * switched to another mode without a change, has nothing to judge.
 */
export function selectCodeFiles<T extends PullRequestCodeFile>(files: readonly T[]): {
  readable: (T & { patch: string })[];
  unreadable: string[];
} {
  const readable: (T & { patch: string })[] = [];
  const unreadable: string[] = [];
  for (const file of files) {
    if (file.status === "removed" || !isReviewableCodeFile(file.filename)) continue;
    if (file.patch?.trim()) {
      readable.push({ ...file, patch: file.patch });
      continue;
    }
    // GitHub counts the lines of a diff it withholds, GitLab flags it. Without
    // either, nothing changed: an empty file, a pure rename, a new file mode.
    if (file.additions + file.deletions === 0 && !file.patch_withheld) continue;
    unreadable.push(file.filename);
  }
  return { readable, unreadable };
}
