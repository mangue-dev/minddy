/**
 * The Markdown and blocks a page body accepts, in the words a model reads
 * (MIN-1111). Numo's page tools and the MCP page tools build their body
 * description from this one list; each adds its own closing sentences, which
 * name its own tools.
 */
export const PAGE_BODY_SYNTAX =
  "The page BODY in markdown. Supported: headings (## and ###, since a single " +
  "'# ' is the page title), bold/italic/inline code, <sup> and <sub>, links, bullet and " +
  "numbered lists, task lists ('- [ ]' / '- [x]'), quotes, fenced code " +
  "blocks (a 'mermaid' one is shown as its diagram), " +
  "tables (GitHub style: a header row, then '| --- | --- |'; one line " +
  "per row, '<br>' for a line break in a cell, '\\|' for a pipe; a " +
  "'<!-- column widths: … -->' line above one sizes its columns, keep it), horizontal " +
  "rules, <details><summary>…</summary>…</details> " +
  "collapsibles, <aside data-type=\"callout\" " +
  "data-page-callout-color=\"blue\" data-page-callout-icon=\"💡\">…</aside> " +
  "callouts, LaTeX equations ('$E = mc^2$' inline; a block is a '$$' line, the " +
  "LaTeX, then a closing '$$' line; a dollar that is not math, like a price, " +
  "stays plain), " +
  "and page mentions '[@Title](mention:page/<page_id>)' to link " +
  "another page (inline: text can follow it; '[[page:<page_id>]]' is read as " +
  "the same mention). Anything else degrades to plain text.";
