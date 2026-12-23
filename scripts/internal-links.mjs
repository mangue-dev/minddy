#!/usr/bin/env node
/**
 * Propose internal links from Search Console data, and apply the approved ones.
 *
 * `propose` reads saved answers of the `query` tool of Google's Search Console
 * MCP server and looks for passages of the blog and the English manual that
 * already contain a query another page ranks for. `check` validates a proposal
 * after its review. `apply` edits only the rows a person approved. The procedure
 * around these commands is `.claude/skills/internal-links/SKILL.md`.
 *
 * Only Markdown pages can receive a link: the other public pages render plain
 * catalog strings. They are still valid targets. English is the only source
 * language, because the blog has no other and the manual's translations follow
 * its English text.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { documentationPath, manualLinkPaths, resolveDocumentationPath } from "../lib/documentation-core.mjs";
import { DEFAULT_SITE } from "./submit-indexnow.mjs";

/** An anchor is a query the target already ranks for on the first page. */
export const ANCHOR_POSITIONS = [1, 10];
/** Pages at these average positions gain the most from a link, so they come first. */
export const PRIORITY_POSITIONS = [4, 15];
export const DEFAULT_LIMITS = { maxPerPage: 5, minImpressions: 10 };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const markdown = new MarkdownIt({ html: false });
const STOPWORDS = new Set(("a an and are as at be by can do does for from how i in is it my of on or that the "
  + "this to we what when where which who why with you your").split(" "));
/** Joining words list two things: "projects and pages" does not state "project pages". */
const JOINING = new Set(["and", "or"]);
const BRAND = /^min+d+y$/;

const within = (value, [low, high]) => value >= low && value <= high;

/** Compare words without case, accents, possessives or a plural ending. */
function stem(word) {
  const plain = word.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’]s$/, "");
  if (plain.length > 4 && plain.endsWith("ies")) return `${plain.slice(0, -3)}y`;
  return plain.length > 3 && plain.endsWith("s") && !plain.endsWith("ss") ? plain.slice(0, -1) : plain;
}

function words(text) {
  return [...text.matchAll(/[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu)]
    .map(match => ({ stem: stem(match[0]), start: match.index, end: match.index + match[0].length }));
}

/** The words that carry a query's meaning, or null when it cannot make a precise anchor. */
export function queryTerms(query) {
  const terms = words(query).map(word => word.stem).filter(word => !STOPWORDS.has(word));
  return terms.length < 2 || terms.some(term => BRAND.test(term)) ? null : terms;
}

/** Path of a URL or link on the site, without query, fragment or trailing slash; null elsewhere. */
export function sitePath(href, site = DEFAULT_SITE) {
  let url;
  try { url = new URL(href, site); } catch { return null; }
  if (url.host.replace(/^www\./, "") !== new URL(site).host.replace(/^www\./, "")) return null;
  return url.pathname.replace(/\/+$/, "") || "/";
}

/** English pages of the sitemap: the only URLs a link may point to. */
export function sitemapTargets(xml, site = DEFAULT_SITE) {
  const targets = new Set();
  for (const [, body] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(body)?.[1].trim();
    const pathname = loc && sitePath(loc, site);
    if (!pathname) continue;
    const languages = [...body.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)]
      .filter(([, language, href]) => language !== "x-default" && href === loc).map(([, language]) => language);
    if (languages.length === 0 || languages.includes("en")) targets.add(pathname);
  }
  return targets;
}

/** Rows of a `query` answer, whether it was saved as the tool's JSON or inside its MCP envelope. */
export function searchRows(answer) {
  if (typeof answer === "string") return searchRows(JSON.parse(answer));
  if (Array.isArray(answer)) {
    if (answer.every(row => Array.isArray(row?.keys))) return answer;
    return answer.flatMap(item => searchRows(item?.type === "text" ? item.text : item));
  }
  if (answer?.isError) throw new Error("The saved Search Console answer is an error");
  if (Array.isArray(answer?.rows)) return answer.rows;
  if (answer?.structuredContent) return searchRows(answer.structuredContent);
  if (answer?.content) return searchRows(answer.content);
  if (answer?.result) return searchRows(answer.result);
  // Google omits `rows` when nothing matches the request.
  if (answer && typeof answer === "object" && !("error" in answer)) return [];
  throw new Error("Unrecognized Search Console answer");
}

/**
 * Pages and the queries they rank for. Rows keyed by page and query give the
 * queries; rows keyed by page alone give the page's average position, which
 * also counts the queries Google withholds.
 */
export function rankedPages(rows, targets, site = DEFAULT_SITE) {
  const pages = new Map();
  const add = (total, row) => {
    total.impressions += row.impressions;
    total.weighted += row.position * row.impressions;
  };
  const empty = () => ({ impressions: 0, weighted: 0 });
  for (const row of rows) {
    const [url, query] = row.keys;
    if (!/^https?:\/\//.test(url ?? "")) throw new Error("Expected rows grouped by PAGE, or by PAGE then QUERY");
    const pathname = sitePath(url, site);
    if (!targets.has(pathname) || !(row.impressions > 0)) continue;
    const page = pages.get(pathname) ?? { own: empty(), fromQueries: empty(), queries: new Map() };
    pages.set(pathname, page);
    if (query === undefined) { add(page.own, row); continue; }
    add(page.fromQueries, row);
    if (!page.queries.has(query)) page.queries.set(query, empty());
    add(page.queries.get(query), row);
  }
  const summary = ({ impressions, weighted }) => ({ impressions, position: weighted / impressions });
  return [...pages].map(([target, { own, fromQueries, queries }]) => ({
    target,
    ...summary(own.impressions ? own : fromQueries),
    queries: [...queries].map(([query, total]) => ({ query, ...summary(total) }))
      .sort((a, b) => b.impressions - a.impressions),
  }));
}

/** One target per query, so that two pages never compete for the same anchor. */
export function anchorQueries(pages, { minImpressions } = DEFAULT_LIMITS) {
  const best = new Map();
  for (const page of pages) {
    for (const { query, position, impressions } of page.queries) {
      const terms = queryTerms(query);
      if (!terms || impressions < minImpressions || !within(position, ANCHOR_POSITIONS)) continue;
      const entry = { target: page.target, pagePosition: page.position, query, position, impressions, terms };
      const key = terms.join(" ");
      const current = best.get(key);
      if (!current || position < current.position
        || (position === current.position && impressions > current.impressions)) best.set(key, entry);
    }
  }
  const priority = entry => (within(entry.pagePosition, PRIORITY_POSITIONS) ? 0 : 1);
  return [...best.values()].sort((a, b) => priority(a) - priority(b) || b.impressions - a.impressions
    || a.query.localeCompare(b.query));
}

const mask = (text, pattern) => text.replace(pattern, match => "\0".repeat(match.length));

/** Blank out what an anchor must not touch: code, images, links, URLs, and bold labels or lead-ins. */
function maskInline(text) {
  return [/(`+)[^`]+?\1/g, /!?\[(?:[^[\]]|\[[^[\]]*\])*\]\([^)]*\)/g, /<[^>\s]+>/g, /https?:\/\/\S+/g, /\*\*[^*]+\*\*/g]
    .reduce(mask, text);
}

/**
 * A Markdown page as the paragraphs a link may go into. `lines` maps a 1-based
 * line number to its text with every excluded character blanked; headings,
 * tables, code blocks and the page's first sentence are absent or blanked.
 */
export function readSource({ file, url, raw }) {
  const lines = raw.split("\n");
  const bodyStart = lines[0] === "---" ? lines.indexOf("---", 1) + 1 : 0;
  const tokens = markdown.parse(lines.slice(bodyStart).join("\n"), {});
  const prose = new Map();
  const linked = new Set();
  let opening = true;
  tokens.forEach((token, index) => {
    if (token.type !== "inline") return;
    for (const child of token.children) {
      if (child.type === "link_open") linked.add(sitePath(child.attrGet("href")));
    }
    if (tokens[index - 1].type !== "paragraph_open") return;
    const first = bodyStart + token.map[0];
    let text = maskInline(lines.slice(first, bodyStart + token.map[1]).join("\n"));
    if (opening) {
      const end = /[.!?](?=\s|$)/.exec(text);
      const length = end ? end.index + 1 : text.length;
      text = text.slice(0, length).replace(/[^\n]/g, "\0") + text.slice(length);
      opening = false;
    }
    text.split("\n").forEach((line, at) => prose.set(first + at + 1, { block: first, text: line }));
  });
  return { file, url, lines, prose, linked };
}

/** Blog articles and English manual articles, with the URL each one is served at. */
export function loadSources(directory = root) {
  const read = (folder, url) => readdirSync(path.join(directory, folder)).filter(name => name.endsWith(".md")).sort()
    .map(name => {
      const file = `${folder}/${name}`;
      return readSource({ file, url: url(name.slice(0, -3)), raw: readFileSync(path.join(directory, file), "utf8") });
    });
  return [...read("content/blog", slug => `/blog/${slug}`),
    ...read("content/documentation/en", id => documentationPath(id, "en"))];
}

/** First passage of a line that states the terms in order, with only stopwords that do not join between them. */
function findTerms(text, terms) {
  const list = words(text);
  for (let start = 0; start < list.length; start += 1) {
    let next = 0;
    let at = start;
    for (; at < list.length && next < terms.length; at += 1) {
      if (at > start && !/^[ -]+$/.test(text.slice(list[at - 1].end, list[at].start))) break;
      if (list[at].stem === terms[next]) next += 1;
      else if (next === 0 || !STOPWORDS.has(list[at].stem) || JOINING.has(list[at].stem)) break;
    }
    if (next === terms.length) return { start: list[start].start, end: list[at - 1].end };
  }
  return null;
}

/** Where an anchor stands as whole words in linkable text, or -1. */
function findAnchor(text, anchor) {
  const edge = character => character === undefined || !/[\p{L}\p{N}]/u.test(character);
  for (let at = text.indexOf(anchor); at >= 0; at = text.indexOf(anchor, at + 1)) {
    if (edge(text[at - 1]) && edge(text[at + anchor.length])) return at;
  }
  return -1;
}

function sentenceAround(line, start, end) {
  const before = Math.max(...[". ", "? ", "! "].map(mark => line.lastIndexOf(mark, start - 1)));
  const after = /[.!?](?=\s|$)/.exec(line.slice(end));
  return line.slice(before < 0 ? 0 : before + 2, after ? end + after.index + 1 : line.length).trim();
}

/** Why a link cannot go from this page to this target, or null. */
function targetProblem(source, target, targets) {
  if (!targets.has(target)) return "the target is not an English page of the sitemap";
  if (target === source.url) return "the page would link to itself";
  if (source.linked.has(target)) return "the page already links to this target";
  if (resolveDocumentationPath(source.url) && !resolveDocumentationPath(target) && !manualLinkPaths.has(target)) {
    return "the manual may not link to this page (manualLinkPaths in lib/documentation-core.mjs)";
  }
  return null;
}

/** Every rule a set of rows must meet, as one message per broken rule. */
export function checkRows(rows, sources, targets, { maxPerPage } = DEFAULT_LIMITS) {
  const byFile = new Map(sources.map(source => [source.file, source]));
  const problems = [];
  const seen = new Map();
  for (const row of rows) {
    const fail = message => problems.push(`Row ${row.id} (${row.source}:${row.line}): ${message}`);
    const source = byFile.get(row.source);
    if (!source) { fail("unknown source page"); continue; }
    const problem = targetProblem(source, row.target, targets);
    if (problem) fail(problem);
    const passage = source.prose.get(row.line);
    if (typeof row.anchor !== "string" || !row.anchor.trim() || row.anchor !== row.anchor.trim()
      || !passage || findAnchor(passage.text, row.anchor) < 0) {
      fail("the anchor is not plain text of a paragraph on that line");
      continue;
    }
    if (row.passage !== undefined && !source.lines[row.line - 1].includes(row.passage)) {
      fail("the passage changed since the proposal");
    }
    const page = seen.get(row.source) ?? { count: 0, targets: new Set(), blocks: new Set() };
    seen.set(row.source, page);
    page.count += 1;
    if (page.targets.has(row.target)) fail("another row already links this page to the same target");
    if (page.blocks.has(passage.block)) fail("another row already adds a link to this paragraph");
    if (page.count > maxPerPage) fail(`more than ${maxPerPage} new links on the page`);
    page.targets.add(row.target);
    page.blocks.add(passage.block);
  }
  return problems;
}

/** Match queries with passages, best targets first, within the limits of `checkRows`. */
export function proposeRows(queries, sources, targets, { maxPerPage } = DEFAULT_LIMITS) {
  const used = new Map(sources.map(source => [source.file, { targets: new Set(), blocks: new Set() }]));
  const rows = [];
  for (const entry of queries) {
    for (const source of sources) {
      const page = used.get(source.file);
      if (page.targets.size >= maxPerPage || page.targets.has(entry.target)
        || targetProblem(source, entry.target, targets)) continue;
      for (const [line, { block, text }] of source.prose) {
        const match = page.blocks.has(block) ? null : findTerms(text, entry.terms);
        if (!match) continue;
        const anchor = text.slice(match.start, match.end);
        // `apply` links the first occurrence of the anchor, so quote that one.
        const start = findAnchor(text, anchor);
        rows.push({
          id: rows.length + 1, source: source.file, line, anchor, target: entry.target, query: entry.query,
          position: entry.position, impressions: entry.impressions, pagePosition: entry.pagePosition,
          passage: sentenceAround(source.lines[line - 1], start, start + anchor.length),
        });
        page.targets.add(entry.target);
        page.blocks.add(block);
        break;
      }
    }
  }
  return rows;
}

/** Text of each edited file, by path. Throws, and edits nothing, when a row breaks a rule. */
export function applyRows(rows, sources, targets, limits = DEFAULT_LIMITS) {
  const problems = checkRows(rows, sources, targets, limits);
  if (problems.length) throw new Error(problems.join("\n"));
  const edited = new Map();
  for (const row of rows) {
    const source = sources.find(item => item.file === row.source);
    const lines = edited.get(row.source) ?? [...source.lines];
    // One link per paragraph, so an edit never moves another row's anchor.
    const at = findAnchor(source.prose.get(row.line).text, row.anchor);
    const line = lines[row.line - 1];
    lines[row.line - 1] = `${line.slice(0, at)}[${row.anchor}](${row.target})${line.slice(at + row.anchor.length)}`;
    edited.set(row.source, lines);
  }
  return new Map([...edited].map(([file, lines]) => [file, lines.join("\n")]));
}

/** The table a person approves or refuses, row by row. */
export function renderTable(rows, site = DEFAULT_SITE) {
  const cell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
  const number = value => (Number.isFinite(value) ? value.toFixed(1) : "");
  return [
    "| # | Source page | Anchor | Target URL | Target query | Query position | Page position | Impressions | Passage |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map(row => `| ${[row.id, `${row.source}:${row.line}`, row.anchor, new URL(row.target, site).href, row.query,
      number(row.position), number(row.pagePosition), row.impressions, row.passage].map(cell).join(" | ")} |`),
    "",
  ].join("\n");
}

const USAGE = `Usage:
  internal-links.mjs propose --data <answer.json> [--data <answer.json>] [--min-impressions 10] [--max-per-page 5] [--out <directory>]
  internal-links.mjs check --proposal <proposal.json>
  internal-links.mjs apply --proposal <proposal.json> --rows <1,3|all>
Every command also accepts --sitemap <file or URL> (default: the live sitemap).`;

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = { command, data: [], limits: { ...DEFAULT_LIMITS }, out: "output/internal-links", sitemap: `${DEFAULT_SITE}/sitemap.xml` };
  const count = value => {
    if (!/^[1-9]\d*$/.test(value)) throw new Error(USAGE);
    return Number(value);
  };
  for (let index = 0; index < rest.length; index += 2) {
    const value = rest[index + 1];
    if (value === undefined) throw new Error(USAGE);
    if (rest[index] === "--data") options.data.push(value);
    else if (rest[index] === "--proposal") options.proposal = value;
    else if (rest[index] === "--rows") options.rows = value === "all" ? "all" : value.split(",").map(count);
    else if (rest[index] === "--min-impressions") options.limits.minImpressions = count(value);
    else if (rest[index] === "--max-per-page") options.limits.maxPerPage = count(value);
    else if (rest[index] === "--out") options.out = value;
    else if (rest[index] === "--sitemap") options.sitemap = value;
    else throw new Error(USAGE);
  }
  const complete = { propose: options.data.length > 0, check: options.proposal, apply: options.proposal && options.rows };
  if (!Object.hasOwn(complete, command ?? "") || !complete[command]) throw new Error(USAGE);
  return options;
}

async function readTargets(location) {
  if (!/^https?:\/\//.test(location)) return sitemapTargets(readFileSync(location, "utf8"));
  const response = await fetch(location, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Sitemap returned HTTP ${response.status}`);
  return sitemapTargets(await response.text());
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const targets = await readTargets(options.sitemap);
  if (targets.size === 0) throw new Error("The sitemap lists no English page");
  const sources = loadSources();

  if (options.command === "propose") {
    const rows = options.data.flatMap(file => searchRows(readFileSync(file, "utf8")));
    const queries = anchorQueries(rankedPages(rows, targets), options.limits);
    const proposal = { limits: options.limits, rows: proposeRows(queries, sources, targets, options.limits),
      queries: queries.map(({ terms: _terms, ...entry }) => entry) };
    const base = path.join(options.out, new Date().toISOString().slice(0, 10));
    mkdirSync(options.out, { recursive: true });
    writeFileSync(`${base}.json`, `${JSON.stringify(proposal, null, 2)}\n`);
    writeFileSync(`${base}.md`, renderTable(proposal.rows));
    console.log(`${rows.length} Search Console rows, ${queries.length} anchor queries, ${proposal.rows.length} proposed links`);
    console.log(`${base}.md\n${base}.json`);
    return;
  }

  const proposal = JSON.parse(readFileSync(options.proposal, "utf8"));
  if (options.command === "check") {
    const problems = checkRows(proposal.rows, sources, targets, proposal.limits);
    if (problems.length) throw new Error(problems.join("\n"));
    writeFileSync(options.proposal.replace(/\.json$/, "") + ".md", renderTable(proposal.rows));
    console.log(`${proposal.rows.length} rows meet every rule`);
    return;
  }

  const approved = options.rows === "all" ? proposal.rows : options.rows.map(id => {
    const row = proposal.rows.find(item => item.id === id);
    if (!row) throw new Error(`The proposal has no row ${id}`);
    return row;
  });
  for (const [file, text] of applyRows(approved, sources, targets, proposal.limits)) {
    writeFileSync(path.join(root, file), text);
    console.log(`Edited ${file}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(); } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
