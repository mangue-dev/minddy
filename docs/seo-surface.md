# Public SEO surface

This document is the content and routing inventory for Minddy's indexable product site. It records which pages are intentionally indexed, the search intent each page serves, and the terminology that public copy must use.

## Positioning and terminology

The primary product description is the landing page's metadata title in `messages/en.json` (`Landing.metaTitle`):

> minddy - open-source project management for solo devs and small teams

Public copy may expand that statement with issues, objectives, cycles, feedback, wiki pages, Numo, connected coding agents, minddy Cloud, and self-hosting, but it must not obscure or contradict the primary description. Change it in the catalogs, not in this document.

- **Open source:** Link to the public repository and identify the license as GNU AGPL v3.0 only. Use the repository, license, self-hosting guide, contribution paths, and public release process as evidence of transparency.
- **Desktop:** Minddy provides native desktop applications for macOS, Linux, and Windows. macOS and Linux builds are distributed by Minddy; the Windows application is distributed through Microsoft Store. All three are presented on the download hub; there is no per-platform landing page.
- **Mobile:** On iPhone and iPad, Minddy is an App Store app (iOS 16 or later) that loads the interface of minddy Cloud or of a self-hosted server. On Android, it is an installable progressive web app (PWA), not a Google Play app; describe that surface as a “web app” installed from the browser, never as an Android app.
- **Cloud and self-hosting:** Minddy Cloud is the managed service. Self-hosted Minddy uses the same public core on infrastructure controlled by the operator. Do not imply that the Cloud subscription changes the public core's license.

## Indexable route inventory

Each route family below is published in English, French, German, Brazilian Portuguese, Italian, and Spanish, except the blog, which is English only (see [Blog](#blog)). `lib/public-routes.ts` owns canonical paths, locale variants, sitemap inclusion, and modification dates.

| Route family | Search intent | Decision |
| --- | --- | --- |
| Home | Open-source issue tracker and project workspace; what minddy is and whether it is free | Retain and refresh positioning, headings, metadata, social preview, and product links. The definition of minddy opens the Markdown version (`Landing.faq_what_a`); the FAQ only covers what the page does not say |
| Pricing | Minddy Cloud plans and the self-hosted boundary | Retain and refresh metadata and open-source context |
| MCP | MCP issue tracker for coding agents | Retain and refresh software entity references |
| Self-hosting | Self-hosted issue tracker; run Minddy on controlled infrastructure | Retain and keep repository, license, and installation paths prominent. The footer links to this guide, not to the installer |
| Self-hosting installer | Guided local or server setup | Retain as a lower-priority utility page |
| Downloads | All supported desktop and PWA options | Retain as the single platform hub for macOS, Linux, Windows, and the PWA |
| Mobile PWA | Install Minddy on phones and tablets | Retain as the Android guide; iPhone and iPad visitors are sent to the App Store |
| Changelog | Current product and release history | Retain; freshness comes from the release catalog |
| Linear comparison | Linear alternative with a flat price and self-hosting | Retain; argues Smart Fill on every plan, the monthly bill by team size and self-hosting |
| Notion comparison | Track issues without building the tracker in Notion | Retain; argues a tracker that is ready, status from pull requests and a wiki beside the issues |
| Jira comparison | Jira alternative without administration; self-hosting after Data Center | Retain; contrasts a configurable suite with fixed statuses and a built-in wiki |
| GitHub Issues comparison | Run a project around GitHub issues, with people who have no GitHub account | Retain; the page presents minddy as a companion, because GitHub Issues was the tracker Claude recommended most in the December 2026 AEO audit, so the page names what minddy adds beside the code |
| Shortcut comparison | minddy or Shortcut: team iterations or continuous work | Retain; one argument, planning by iteration |
| Plane comparison | minddy or Plane, two open-source trackers | Retain; compares what each installable edition contains |
| OpenProject comparison | minddy or OpenProject: software tracking or scheduled projects | Retain; one argument, code review in the tracker |
| Taiga comparison | minddy or Taiga: Scrum or a board that follows the repository | Retain; one argument, how cards move |
| Self-hosted Jira alternatives (list) | Jira alternatives to run on your own servers, now that Data Center is no longer sold to new customers | Retain; several sourced tools, minddy among them and labeled as ours |
| Issue trackers for AI coding agents (list) | Trackers with an official MCP server for Claude Code, Codex and Cursor | Retain; several sourced tools, minddy among them and labeled as ours |
| Linear alternatives without per-seat pricing (list) | Trackers that do not charge per user | Retain; several sourced tools, minddy among them and labeled as ours |
| Legal, terms, privacy, cookies | Required legal and policy information | Intentionally retain with low sitemap priority |
| Documentation | How each feature works, for readers and operators | Retain; every published guide is listed in the sitemap in each locale |
| Blog | Questions developers ask before choosing a tool ("which trackers have a mobile app", "is GitHub Issues enough") | Retain; English only, one URL per article |

The former macOS, Linux, and Windows installation pages are retired. `DESKTOP_GUIDE_REDIRECTS` in `next.config.mjs` sends their localized URLs permanently to the download hub of the same locale.

Documentation lives under `/docs` in English and under a localized root in the other locales (`documentationRoots` in `lib/documentation-core.mjs`). Only guides that `getPublishedDocumentation()` returns are public; drafts are neither linked nor listed. The legacy `/<locale>/docs` and `/<locale>/docs/<article>` URLs redirect permanently to the localized root, and `content/documentation/legacy-routes.json` maps retired guide IDs to their current article and section.

The tool lists in `lib/tool-lists.ts` answer one buyer question with several products, under `/best/<slug>` in English and a translated slug in each other locale. They follow the comparison rules below: a source per cell, text values rather than ticks, alphabetical order, and minddy labeled as our product rather than ranked first. Each tool gets one sentence under its name. A fact every listed tool shares (`criterion`, such as the official MCP server) has no column; its sources stay with the others.

Each comparison in `lib/comparisons.ts` carries its own `reviewedAt` date and one official source per table row. Compare with a product only while it is maintained and its official pages agree with its repository, and state what an open-source competitor's free edition includes rather than calling minddy the open-source option.

A comparison page opens on its own title and a picture of minddy, then gives the arguments that hold against this product, the sourced table, when the other product is the better choice, the import steps when minddy reads that product's export, and links to the other comparisons. Its entry in `lib/comparisons.ts` chooses the arguments (`reasons`), the pictures (`figure`, `reasonFigures`), the table rows (`rows`) and the number of cases for the other product (`stays`). Every argument is written for one page: `lib/comparisons.test.ts` fails when two pages share a title. A less searched product gets one argument rather than three padded ones. minddy's own numbers come from `lib/billing-plans.ts` through `lib/comparison-copy.ts`, never from the catalogs.

The sources of a comparison or a list are folded under its table ("See the sources"), in a `<details>` element that is always in the HTML. On a comparison they include the published guides behind minddy's column (`COMPARISON_GUIDES` in `lib/comparisons.ts`), so a claim can be checked against the manual. The Markdown export links each source from its table cell.

## Blog

`/blog` answers questions that no product page can: how to do something, or whether a tool is enough. The registry in `lib/blog.ts` lists each article's slug, title, description, dates, illustration and color; its body is Markdown in `content/blog/<slug>.md`. Each article has its own drawing in `components/blog/blog-illustration.tsx`, made of real interface components and shown on its card and above its text. The table of contents comes from the body's `##` headings.

- **English only.** These questions are asked in English, and an article is useful only while its facts are current; six hand-kept copies would drift. The blog is therefore not in `PUBLIC_ROUTES`: each article has one URL, its sitemap entry names itself as `en` and `x-default`, and the footer labels the link as English in the other locales.
- **Answer first.** The first two sentences answer the title's question. Section headings are questions. A comparison is a table with a source per row and the date it was checked, and the page shows the date of the last change of substance (`updatedAt`).
- **One presentation sentence.** Every article closes with `MINDDY_ONE_LINER`, which `lib/blog.test.ts` keeps identical to the start of the definition in the landing's Markdown version (`Landing.faq_what_a`). Use the same sentence in store listings and directories.
- **Honest about minddy.** An article names minddy's gaps as plainly as other tools' (for example, no Android store app), and mentions minddy in one section at most.

Add an article only for a question that brings impressions or that assistants are asked, and that the comparison and list pages do not answer already.

### Keep the blog current

- **A finding becomes an article.** When work establishes something other developers would search for (a checked fact about a tool, a pitfall and its fix, a measurement, a method that worked), add or update an article in the same pull request. If that is not possible, open an issue for the article in the current objective, with the finding and its sources. A finding specific to minddy's own code goes into the code or its documentation, not into the blog.
- **A changed fact changes the article.** When a fact an article states changes, correct it and its `updatedAt` in the same pull request. At each release, re-check the comparison tables and their "Checked on" dates.
- **An article that is no longer true is corrected or removed**, never left stale.

## Commercial queries come first

A page targets the query of someone choosing a tool before the query of someone learning a topic: "open-source Linear alternative", "self-hosted issue tracker" and "MCP issue tracker" rather than "what is an issue tracker". Each such query belongs to one existing route, named in its metadata title; improve that page before adding another, and add a page only for a query no route can answer. A comparison with another product needs the same sourced table and balanced verdict as the existing ones.

Write the opening of a page and each FAQ answer so that it stands alone: name minddy, state the fact, and leave out references to the rest of the page. Search engines and assistants quote a passage without its surroundings. Google's AI features use the same index and ranking as Search and need no dedicated file or markup, so there is no separate work for them.

A page's meta description is a `metaDescription` catalog value or, for a guide, the article's `summary`. Write roughly 110 to 170 characters that name minddy and say what the page lets the reader do; Bing Webmaster Tools reports shorter descriptions, and a summary that only repeats the article's first sentence tells a searcher nothing.

A page that should rank needs a link from the shared navigation or footer; a sitemap entry alone is a weak signal. Link to the page that explains the subject, and let that page link to the tool.

Authentication pages, application routes, tokenized public boards, shared views, and published wiki pages are intentionally excluded from the sitemap. Tokenized surfaces remain `noindex`; their URLs grant access and are not discovery pages.

## Technical ownership

- `lib/public-routes.ts`: route families, localized canonical URLs, sitemap dates, and priorities.
- `lib/seo.ts`: titles, descriptions, canonical tags, reciprocal hreflang, Open Graph, and X/Twitter metadata.
- `components/marketing/structured-data.tsx`: organization, website, software, offers, license, repository, platform data and the official store listings in `sameAs`, plus the page entity and breadcrumb trail of every page below the home page and the `TechArticle` of each published guide. Declare only what the visible page says, and reuse the route table's `lastModified` or the guide's `updatedAt` as `dateModified`. `lib/structured-data.ts` holds the pure builders.
- `app/sitemap.ts`: all canonical locale variants and reciprocal sitemap alternates.
- `app/robots.txt/route.ts`: production discovery rules and non-production blocking. Use only directives Googlebot reads (`User-agent`, `Allow`, `Disallow`, `Sitemap`); Search Console reports any other line as an ignored rule, so content signals are stated in a comment.
- `next.config.mjs`: obsolete localized-slug redirects, public cache coverage, and non-production `X-Robots-Tag`.
- `lib/public-markdown-delivery.ts` and `proxy.ts`: public `.md` URLs, content negotiation, and alternate links.
- `app/md/route.ts`: localized Markdown representations and their canonical links, including shared legal content.
- `lib/blog.ts`, `lib/server/blog.ts`, `app/(marketing)/blog/` and `app/md/blog/route.ts`: the blog's registry, its Markdown bodies, its pages and its Markdown representation.

When adding or consolidating a public route, update these owners together and run the public-route, metadata, and English-prose checks.

## Search performance review

Search changes are judged on Search Console data, not on a paid SEO tool. No scheduled job collects this data; an agent can read it through the [Search Console connection](#connect-search-console).

1. Export the Performance report filtered by page for the routes under review, for the last 28 complete days and the preceding 28 days, with the 90 days before as context. Record the dates, country, device, and search appearance filters.
2. Compare clicks, impressions, CTR, and average position for the same page and filters only. Do not add totals from different filters, and do not record missing data as zero.
3. Check the URL Inspection and Pages reports for canonical and indexing status, and the Sitemaps report for the last successful read.
4. Choose at most one comparison or landing page to rework, based on queries that already bring impressions. Read the current top results for that query and locale, and write down the question they answer that our page does not.
5. After the change ships, wait at least 28 days before comparing again. `landing_cta_clicked` events in PostHog show what visitors do on the page; they are not evidence of ranking.

Record the data, the decision, and the result on the Minddy issue that tracks the change, not in this repository.

## Internal linking

A recurring pass looks for passages that already state a query another page ranks for, and proposes to link them to that page. It helps pages ranked just below the first results (average positions 4 to 15) the most. The procedure is the `internal-links` skill ([`.claude/skills/internal-links/SKILL.md`](../.claude/skills/internal-links/SKILL.md)); `scripts/internal-links.mjs` builds the table of proposed links and applies the rows a person approved. The script adds no link without that approval. The Minddy page « Maillage interne » records each pass and when to run the next one.

- **Sources are Markdown pages:** blog articles and the English manual. The other public pages render plain catalog strings, which cannot hold a link, but they are valid targets. A link approved in the manual is repeated in its five translations.
- **Targets are the English URLs of the live sitemap.** The manual may link only to itself and to `manualLinkPaths` in `lib/documentation-core.mjs`.
- **The text never changes.** An anchor is wording the page already has, outside headings, tables, code, bold labels and the page's first sentence. A page gets at most five new links per pass, one per paragraph, and never two to the same target.

The pages that hold no Markdown link to one another through fixed blocks instead:

- **"See also" block:** `RelatedLinks` (`components/marketing/related-links.tsx`) closes the pricing, MCP and self-hosting pages. `lib/related-pages.ts` chooses its targets. Blog articles appear in English only. The Markdown version of each page carries the same links.
- **"Other comparisons" section:** `OtherComparisons` (`components/marketing/other-comparisons.tsx`) closes the comparisons and the tool lists. A comparison links to all the others and to every list that includes the product or is about leaving it, plus the blog article that goes further on it in English. A list links to the other lists, and its table links each tool to its comparison.
- **Related articles in the manual:** the `related` field of an article, identical in the six locales. Every published article must be named by at least one other article, in its text or in this field.

A new list, comparison or article needs an incoming link from one of these blocks or from a paragraph, in the same pull request; the footer alone does not say what the page is about.

### Connect Search Console

Google hosts an MCP server for Search Console at `https://searchconsole.googleapis.com/mcp`, with two read-only tools: `sites_list` and `query`. On December 23, 2026, it answered but appeared in no Google documentation, so it may change or disappear. If it does, the `searchAnalytics.query` method of the Search Console API returns the same rows, and the script reads its answers too.

The server does not register clients by itself, so the owner of the Search Console property creates one once:

1. In a Google Cloud project, enable the Google Search Console API.
2. In Google Auth Platform, set up the app with the External audience and publish it. While it stays in testing, the sign-in expires after seven days.
3. Create an OAuth client of type Desktop app.
4. Add the server to Claude Code with the client ID. The command asks for the client secret, which must never be committed or pasted in a conversation:

   ```bash
   claude mcp add-json gsc '{"type":"http","url":"https://searchconsole.googleapis.com/mcp","oauth":{"clientId":"<client-id>","scopes":"https://www.googleapis.com/auth/webmasters.readonly"}}' --scope user --client-secret
   ```

5. Start a new session, run `/mcp`, choose `gsc` and sign in with the Google account that has access to the property.

## Mentions outside the site

Most of what makes a new domain rank, and most of what assistants cite for a product query, is published by third parties: directories of alternatives, curated lists of self-hosted software, reviews, and community threads. On-site changes cannot replace them.

- List minddy only where the listing is free, editorially reviewed or community-maintained, and read by people choosing a tool. Never pay for a link.
- Describe minddy with the primary description above, or the blog's presentation sentence, and the same facts everywhere: license, hosting options, platforms, and the free plan.
- `sameAs` lists only the profiles minddy controls (the App Store, Microsoft Store, and, once they exist, a Wikidata item and an X account), never a directory listing.
- Keep the repository's description and topics aligned with that description; the repository is itself a search result for open-source queries.
- Register the site with Bing Webmaster Tools as well as Search Console. Bing's index also feeds other search engines and assistants.
