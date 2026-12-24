---
name: changelog
description: Prepare Minddy's version-based product changelog from shipped commits and resolved tickets, with a few illustrated highlights and a categorized list for everything else. Use for changelog preparation, release notes, or historical backfill. Implementation completion alone does not publish an announcement.
---

# Minddy release changelog

Produce one entry per production version. Reuse this skill rather than creating
another changelog workflow. Follow the repository's Git and DCO instructions;
preparing content does not authorize a production deployment.

## Establish what the version ships

Read `docs/changelog.md` for the content schema and publication workflow. Use
`content/changelog/index.json` and the live publication index, when configured,
to identify the preceding production version. Refresh Git references and inspect
the exact commit range between that production SHA and the release candidate.
Do not use the date of the last announcement or a `--since` filter as the boundary.

Discover Minddy tools by their `mcp__minddy__` prefix. Read the resolved tickets
referenced by the shipped commits and their plans/comments. Match each claimed
feature to commits present in the release candidate. A ticket marked done, a
merged pull request, or an implementation date alone is not publication evidence.
Inspect the implementation where a commit subject or ticket is ambiguous.

Keep user-visible capabilities and useful fixes. Explain maintenance releases
briefly even when there are no new features: every newly versioned production
release needs an entry. Do not expose private issue text, internal operational
information, provider keys, or exploit details in public copy.

## Choose the highlights and write the content

Sort the changes before writing. A highlight changes how people use minddy: a
new thing to open, or a habit it replaces. Keep two to four, never more. A
fix, a setting, a faster screen or a refinement goes into `changes`, grouped by
category, however long it took to build. Leave `features` empty for a version
that has nothing of that kind. When you hesitate, it is not a highlight.

Write all six locales: English, French, German, Brazilian Portuguese, Italian,
and Spanish. Follow `docs/localization-and-copy.md` and the `no-slop-writing`
skill. A title names what people can now do, in a few words. A summary is one
sentence that says something the title does not. A highlight adds one or two
short detail paragraphs for its version page: what it does, then a limit or a
condition worth knowing. A change needs a title and one sentence. Avoid em
dashes, emoji, internal jargon, keyboard shortcuts and unsupported claims.

Put the most useful highlight first: the landing links to it by its title, on
one line, so keep that title under about 30 characters. Each one shows a piece of the real
interface, copied from the running app or its components with the landing's demo
workspace: never an invented screen, never an abstract drawing. Reuse a
fragment of `components/changelog/figures.tsx` or add one there, and declare
its name as `docs/changelog.md` describes. External HTTPS images are also
supported: pre-optimize them to WebP/AVIF, at most 1600 px per side and
preferably below 80 KiB, store them outside the app build, and record their
actual dimensions. Do not add per-release bitmap assets to `public/`. Check
light and dark themes, a phone width, and German, whose texts run longest.

Release and feature content lives in `content/changelog/drafts/<version>.json`,
not the translation catalogs or `lib/changelog.ts`. Stable feature slugs are
public detail anchors, so never rename them after publication. Publishing also
creates the version's own page (`/changelog/<version>`), titled
`minddy <version>: <release title>` with the release summary as its search
description, so write the release title and summary to stand on their own. Use distinct
slugs for later improvements to the same capability. Record shipped full commit
SHAs and Minddy issue identifiers in `evidence`; they stay out of public API
responses. Drafts must not contain `publishedAt`, `sha`, or `deploymentId`.

## Preview, save, and verify

Construct the complete localized JSON draft, then preview it:

```bash
node scripts/changelog-add.mjs --file /path/to/release.json --dry-run
```

The preview prints the highlights with their illustration, then the other
changes by category, in each language. Iterate on accuracy and usefulness. Save the
reviewable draft using the same command without `--dry-run`; it validates all
locales, budgets, and commit ancestry, and never publishes it.

Run the relevant changelog tests, `npm run check:owned-english`, and
`git diff --check`. Follow the authorized repository contribution workflow for
commits and the PR. No extra approval is needed for preparation already
requested by the user. Public deployment still requires their explicit request.

## Production publication and history

The protected production promotion workflow validates the draft before moving
production, waits until `www.minddy.app` serves the exact SHA, and then uploads
immutable release content before updating the public index. Only that index
makes content visible. Retries keep the original entry, date, and version;
redeploying the same version creates no second announcement.

Development servers and self-hosted instances read no production catalog: they
show the checked-in history, bounded by their own version. A self-hosted
instance also announces its own version from its draft, so the draft ships as
people will read it. Once a version is
published, run `npm run changelog:sync-history` to copy it into
`content/changelog/index.json` and `releases/`, and commit the result with the
release record so the next release ships it.

A published record never changes. To rewrite how a past version reads, add or
edit its revision in `content/changelog/revisions/<version>.json`: same SHA,
same feature IDs, current format.

For historical backfill, use successful production deployment records, shipped
commits, and verified equivalent patches across rewritten histories. Run
`node scripts/changelog-backfill.mjs --dry-run`, review
`content/changelog/backfill-report.json`, then rerun without `--dry-run` when
authorized. Preserve every legacy feature and translation. Unrecoverable first
publication dates must remain explicit uncertainties; never turn implementation
or tag-commit dates into invented production dates.
