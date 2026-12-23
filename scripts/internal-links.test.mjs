import assert from "node:assert/strict";
import test from "node:test";

import {
  anchorQueries, applyRows, checkRows, loadSources, parseArgs, proposeRows, queryTerms, rankedPages, readSource,
  renderTable, searchRows, sitemapTargets,
} from "./internal-links.mjs";

const SITE = "https://www.minddy.app";
const TARGETS = new Set(["/", "/mcp", "/pricing", "/alternatives/linear", "/best/self-hosted", "/blog/post", "/blog/other", "/docs/issues", "/docs/pages"]);

const source = (raw, { file = "content/blog/post.md", url = "/blog/post" } = {}) => readSource({ file, url, raw });
const query = (text, target, extra = {}) => ({ target, pagePosition: 8, query: text, position: 6, impressions: 100, terms: queryTerms(text), ...extra });
const row = (extra = {}) => ({ id: 1, source: "content/blog/post.md", line: 3, anchor: "MCP server", target: "/mcp", ...extra });

test("reads query answers in every shape an MCP client saves", () => {
  const rows = [{ keys: [`${SITE}/mcp`, "mcp tracker"], impressions: 3, position: 5 }];
  const text = JSON.stringify({ rows });
  assert.deepEqual(searchRows(text), rows);
  assert.deepEqual(searchRows(JSON.stringify(rows)), rows);
  assert.deepEqual(searchRows(JSON.stringify([{ type: "text", text }])), rows);
  assert.deepEqual(searchRows(JSON.stringify({ result: { content: [{ type: "text", text }] } })), rows);
  assert.deepEqual(searchRows(JSON.stringify({ structuredContent: { rows } })), rows);
  assert.deepEqual(searchRows(JSON.stringify({ responseAggregationType: "BY_PAGE" })), []);
  assert.throws(() => searchRows(JSON.stringify({ isError: true, content: [] })), /is an error/);
  assert.throws(() => searchRows(JSON.stringify({ error: { code: 401 } })), /Unrecognized/);
});

test("keeps the English pages of the sitemap as targets", () => {
  const url = (loc, links) => `<url><loc>${SITE}${loc}</loc>${links.map(([language, href]) =>
    `<xhtml:link rel="alternate" hreflang="${language}" href="${SITE}${href}" />`).join("")}</url>`;
  const alternates = [["fr", "/fr/tarifs"], ["en", "/pricing"], ["x-default", "/pricing"]];
  assert.deepEqual([...sitemapTargets(url("/pricing", alternates) + url("/fr/tarifs", alternates)
    + url("/blog/post", [["en", "/blog/post"], ["x-default", "/blog/post"]]))], ["/pricing", "/blog/post"]);
});

test("merges URL variants and prefers the page's own average position", () => {
  const pages = rankedPages([
    { keys: [`${SITE}/mcp`, "mcp tracker"], impressions: 30, position: 4 },
    { keys: [`${SITE}/mcp#setup`, "mcp tracker"], impressions: 10, position: 8 },
    { keys: [`${SITE}/mcp`], impressions: 100, position: 12 },
    { keys: [`${SITE}/fr/mcp`, "suivi mcp"], impressions: 50, position: 3 },
  ], TARGETS);
  assert.deepEqual(pages, [{ target: "/mcp", impressions: 100, position: 12,
    queries: [{ query: "mcp tracker", impressions: 40, position: 5 }] }]);
  assert.throws(() => rankedPages([{ keys: ["mcp tracker", `${SITE}/mcp`], impressions: 1, position: 1 }], TARGETS), /PAGE/);
});

test("anchors are precise first-page queries, pages at positions 4 to 15 first", () => {
  const page = (target, position, queries) => ({ target, position, impressions: 1, queries });
  const entry = (text, position, impressions) => ({ query: text, position, impressions });
  const result = anchorQueries([
    page("/pricing", 2, [entry("issue tracker pricing", 2, 900)]),
    page("/mcp", 9, [entry("mcp issue tracker", 7, 50), entry("mcp", 5, 500), entry("minddy mcp server", 1, 500),
      entry("agent issue board", 11, 500), entry("agent task list", 6, 9)]),
    page("/alternatives/linear", 14, [entry("mcp issue trackers", 9, 400), entry("linear alternative", 10, 60)]),
  ]);
  assert.deepEqual(result.map(item => [item.target, item.query]),
    [["/alternatives/linear", "linear alternative"], ["/mcp", "mcp issue tracker"], ["/pricing", "issue tracker pricing"]]);
});

test("never links a heading, the first sentence, a link, code, bold text, an image or a table", () => {
  const page = source([
    "An MCP server opens the article. The rest of it follows.", "",
    "## Which MCP server?", "",
    "See [the MCP server](https://example.com), `MCP server`, **MCP server** and ![MCP server](/a.webp).", "",
    "| MCP server | yes |", "| --- | --- |", "| MCP server | no |", "",
    "```", "MCP server", "```",
  ].join("\n"));
  assert.deepEqual(proposeRows([query("mcp server", "/mcp")], [page], TARGETS), []);
  for (const line of [1, 3, 5, 7, 9, 12]) {
    assert.match(checkRows([row({ line })], [page], TARGETS).join(), /not plain text of a paragraph/, `line ${line}`);
  }
});

test("matches a query and its close variants without crossing punctuation", () => {
  const find = text => proposeRows([query("alternatives to linear", "/alternatives/linear")], [source(`Opening.\n\n${text}`)], TARGETS)
    .map(item => item.anchor);
  assert.deepEqual(find("Look for an alternative to Linear here."), ["alternative to Linear"]);
  assert.deepEqual(find("- An Alternative for Linear's users"), ["Alternative for Linear's"]);
  assert.deepEqual(find("There is no alternative. Linear stays."), []);
  assert.deepEqual(find("Linear is an alternative."), []);
  assert.deepEqual(find("An alternative that beats Linear."), []);
  assert.deepEqual(find("Compare every alternative and Linear."), []);
});

test("proposes one link per paragraph and target, up to the limit, never to the page itself or a linked page", () => {
  const page = source(["Opening.", "", "An MCP server and a Linear alternative.", "", "A Linear alternative and a pricing table.", "",
    "An MCP server and an issue view, then [a guide](https://www.minddy.app/docs/issues#views)."].join("\n"));
  const queries = [query("mcp server", "/mcp"), query("linear alternative", "/alternatives/linear"),
    query("pricing table", "/pricing"), query("issue view", "/docs/issues"), query("linear alternative", "/blog/post")];
  const rows = proposeRows(queries, [page], TARGETS);
  assert.deepEqual(rows.map(item => [item.id, item.line, item.target]), [[1, 3, "/mcp"], [2, 5, "/alternatives/linear"]]);
  assert.deepEqual(checkRows(rows, [page], TARGETS), []);
  assert.equal(proposeRows(queries, [page], TARGETS, { maxPerPage: 1 }).length, 1);
});

test("check names each rule a reviewed row breaks", () => {
  const page = source(["Opening.", "", "An MCP server and a Linear alternative.", "", "Another MCP server, [priced](/pricing)."].join("\n"));
  const problems = rows => checkRows(rows, [page], TARGETS, { maxPerPage: 2 }).join("\n");
  assert.equal(problems([row()]), "");
  assert.match(problems([row({ target: "/fr/mcp" })]), /not an English page/);
  assert.match(problems([row({ target: "/blog/post" })]), /link to itself/);
  assert.match(problems([row({ target: "/pricing" })]), /already links to this target/);
  assert.match(problems([row({ source: "content/blog/none.md" })]), /unknown source page/);
  assert.match(problems([row({ anchor: "CP server" })]), /not plain text/);
  assert.match(problems([row(), row({ id: 2, line: 5 })]), /same target/);
  assert.match(problems([row(), row({ id: 2, anchor: "Linear alternative", target: "/alternatives/linear" })]), /this paragraph/);
  assert.match(problems([row(), row({ id: 2, line: 5, target: "/docs/issues" }), row({ id: 3, line: 5, target: "/" })]), /more than 2/);
});

test("limits the manual to the links its checker accepts", () => {
  const page = source("---\n{}\n---\n\nOpening. An MCP server.", { file: "content/documentation/en/pages.md", url: "/docs/pages" });
  const at = target => checkRows([row({ source: page.file, line: 5, target })], [page], TARGETS);
  assert.deepEqual(at("/docs/issues"), []);
  assert.deepEqual(at("/mcp"), []);
  assert.match(at("/alternatives/linear").join(), /manual may not link/);
});

test("apply changes only the approved anchors and refuses a changed passage", () => {
  const raw = ["Opening.", "", "A link to `MCP server` and an MCP server, twice an MCP server.", "", "A Linear alternative."].join("\n");
  const rows = proposeRows([query("mcp server", "/mcp"), query("linear alternative", "/alternatives/linear")], [source(raw)], TARGETS);
  const edited = applyRows([rows[0]], [source(raw)], TARGETS);
  assert.deepEqual([...edited], [["content/blog/post.md",
    raw.replace("an MCP server, twice", "an [MCP server](/mcp), twice")]]);
  assert.throws(() => applyRows([rows[0]], [source(raw.replace("twice", "then"))], TARGETS), /passage changed/);
  assert.throws(() => applyRows([rows[0]], [source(edited.get("content/blog/post.md"))], TARGETS), /already links/);
});

test("renders one table row per link and escapes cell separators", () => {
  const table = renderTable([row({ query: "a | b", position: 6.04, pagePosition: 8, impressions: 12, passage: "An MCP server." })]);
  assert.match(table, /\| 1 \| content\/blog\/post\.md:3 \| MCP server \| https:\/\/www\.minddy\.app\/mcp \| a \\\| b \| 6\.0 \| 8\.0 \| 12 \| An MCP server\. \|/);
});

test("reads the repository's blog and English manual", () => {
  const sources = loadSources();
  assert.ok(sources.some(item => item.url === "/blog/is-github-issues-enough"));
  assert.ok(sources.some(item => item.url === "/docs/issues"));
  for (const item of sources) assert.ok(item.prose.size > 0, item.file);
});

test("requires the arguments of each command", () => {
  assert.deepEqual(parseArgs(["apply", "--proposal", "a.json", "--rows", "1,3"]).rows, [1, 3]);
  assert.equal(parseArgs(["propose", "--data", "a.json", "--max-per-page", "3"]).limits.maxPerPage, 3);
  for (const argv of [[], ["propose"], ["apply", "--proposal", "a.json"], ["apply", "--proposal", "a.json", "--rows", "x"],
    ["propose", "--data"], ["toString"]]) assert.throws(() => parseArgs(argv), /Usage/);
});
