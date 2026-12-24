# Production release changelog

The changelog announces one version at a time. A version shows a few
highlights, each with a piece of the real interface, then every other change as
one line in a closed list grouped by category. A release that only fixes things
has no highlight and shows its changes directly. The public list opens the
latest versions in full and names the earlier ones, which have their own page.
The public page, in-app dialog, menu preview, RSS, Markdown, and sitemap read the
same confirmed publication index.
Each published version also has its own public page, `/changelog/<version>`
under every localized changelog path (`/fr/nouveautes/0.45.0`), with a dated
`BlogPosting` graph and a Markdown version (`/changelog/0.45.0.md`). Release
titles on the public list, RSS items and sitemap entries point to it; a version
absent from the publication index answers 404. The proxy recognizes these paths
by shape through `lib/changelog-routes.ts`, since versions are not rows of
`lib/public-routes.ts`.
The landing's hero links to the first highlight of the newest version that has
one (`getLatestHighlight`), so a release of fixes leaves the previous highlight
in place. The link is left out when the catalog does not answer within a second.
The public history starts at version 0.11.0, including when a remote catalog
still contains older announcements.

## Content and budgets

`content/changelog/drafts/<version>.json` contains a prepared release:

- `version`: stable SemVer without `v`;
- `copy`: one `{ title, summary }` object for each of `en`, `fr`, `de`, `pt-BR`,
  `it`, and `es`;
- `features`: up to four highlights, each with a stable `id`, an `illustration`
  and localized `{ title, summary, details: string[] }` copy;
- `changes`: everything else, each with a stable `id`, a `category` and
  localized `{ title, summary }` copy. The categories are `collaboration`,
  `code`, `issues`, `pages`, `numo`, `apps`, `account` and `self-hosting`;
- `evidence`: full shipped `commits` and resolved `issues` identifiers.

A highlight is a change that alters how people use minddy: something new to
open, or a habit it replaces. A faster screen, a setting, a fix or a refinement
goes into `changes`, however long it took to build. When a version has nothing
of that kind, leave `features` empty.

A highlight shows `{ kind: "code", name }`, a fragment of the interface built in
`components/changelog/figures.tsx`, or `{ kind: "image", url, width, height }`.
A fragment copies the screen it announces, with the app's own components,
its catalog labels and the demo workspace of the landing (Camille Roy, the
Aurora project, `AUR-42`). It never draws a screen that does not exist. Add a
new one to that file, then declare its name in `ChangelogFigureName`
(`lib/changelog-types.ts`) and `CHANGELOG_FIGURES`
(`scripts/changelog-lib.mjs`). Images require external HTTPS, real dimensions,
and optimized assets up to 1600 px per side, at most 80 KiB each if possible.

The validator caps a version at 192 KiB, four highlights, 64 other changes,
70-character titles, 140-character summaries and three 400-character detail
paragraphs. Historical content lives in server files; it is never imported into
a client bundle. `/api/changelog` returns one locale and at most four releases
per page, with a 48 KiB JSON budget. API and catalog caches refresh within
60 seconds; publication index replacement uses a 60-second cache. RSS and
Markdown include the latest 50 versions.

## Retired format and revisions

Versions published up to 0.50.0 were records of another shape: a `layout`
(`compact` or `bento`) and one illustrated card per feature. A published record
is immutable, so those files still validate and are never edited.

`content/changelog/revisions/<version>.json` holds the rewritten announcement of
a published version, in the current format. It ships with the application and
replaces what readers see on every surface, for the live catalog and for the
checked-in history alike. The record keeps deciding whether a version is
visible, and its date. `validateRevision` and `revisionMatches` refuse a
revision that names another SHA or that adds, removes or renames a feature ID,
so every link and anchor keeps its target. A version without a matching
revision is still readable: its features appear as a plain list.

To correct a published announcement, edit or add its revision and set
`revisedAt`. The sitemap reads that date.

Prepare and preview with the existing skill at
[`.claude/skills/changelog/SKILL.md`](../.claude/skills/changelog/SKILL.md):

```bash
node scripts/changelog-add.mjs --file /path/to/release.json --dry-run
node scripts/changelog-add.mjs --file /path/to/release.json
npm run test:changelog
```

The writer verifies all locales, budgets, stable feature IDs, and commit
ancestry. Drafts cannot claim publication timestamps. The dry run prints the
highlights, then the other changes by category; saving only creates a draft. Include the
draft in the release preparation commit. It can be authored before bumping
`package.json`; production promotion requires it to match the selected version.

## Confirmed publication

The promotion workflow runs `scripts/changelog-publish.mjs --check <sha>` before
fast-forwarding production. A new version without its reviewed draft or storage
configuration fails this check. Once production is proven to serve the exact
SHA, the workflow invokes the publisher again. `MINDDY_PRODUCTION_HOST`, set by
the workflow, names the proof. Minddy Cloud uses `server`: the proof is
`https://www.minddy.app/api/version` answering with the SHA, the publication
time is the current time and the deployment ID is the workflow run's. `vercel`
belongs to the [former Vercel path](releases.md#the-former-vercel-path) and
reads the GitHub deployment `Production` instead. The publisher uploads the
release JSON, and only then replaces the public index. Failed uploads leave the
previous index visible. Reruns verify partial immutable uploads; an already
published version retains its original content and date. Marketing-only
deployments of the same version add no entry.

Set these secrets in the existing `cloud-production` GitHub environment before
publishing the first new version:

- `MINDDY_PUBLIC_SUPABASE_URL`: the production Supabase origin;
- `SUPABASE_SERVICE_ROLE_KEY`: the production storage publisher credential.

The server already receives the Supabase origin. The publisher creates a public
`changelog` storage bucket restricted to JSON; credentials stay in the protected
workflow. It seeds the verified historical releases on first publication. No
account data, encryption keys, or encrypted-table migrations are involved.
The bucket is intentionally public and must contain product announcements only.

Runtime reads `<supabase-origin>/storage/v1/object/public/changelog`. Set
`MINDDY_CHANGELOG_URL` to a different catalog base URL for a CDN or self-hosted
instance that should follow the Cloud announcements. The base must serve
`index.json` and `releases/<version>.json`; it is an operator-controlled server
setting. A missing or unavailable catalog falls back to the checked-in verified
history. That history holds every published release:
`npm run changelog:sync-history` copies a version from the production catalog
once it is published, verified against its index entry, and the next release
ships it. An instance shows only the releases up to its own version, so a
development server and a self-hosted instance announce what they run and make
no request to minddy Cloud. The history cannot hold the version being released,
because it is copied from the catalog after publication: a self-hosted instance
announces its own version from the checked-in draft of that version, dated by
its build (`MINDDY_BUILD_DATE`, which `next.config.mjs` sets). minddy Cloud and
every other version never read a draft. `--check` fails when the history lags the catalog. Self-hosted operators may serve that same catalog from
their own storage. No publisher is invoked by a build, ordinary commit, or test.

## Historical backfill

`legacy.json` preserves all 63 displayed features and their six translations.
`backfill-evidence.json` records successful production deployments and the
implementation commits associated with them. Equivalent patches were checked
across rewritten histories; the mapped commits were verified as ancestors of the recorded production SHA.
The evidence freezes that verification and both stable patch fingerprints.
Fingerprints use `git show --format= --first-parent --full-index --no-color`
followed by `git patch-id --stable`. Full index IDs keep binary fingerprints
independent of clone size and `core.abbrev` settings.
Reruns validate those records and recheck any Git objects still available. This
keeps the migration reproducible in fresh clones after history rewrites, without
fetching vanished commits. Use `--verify-git` with the audited history archive to
require a complete live ancestry and patch recheck.

```bash
node scripts/changelog-backfill.mjs --dry-run
node scripts/changelog-backfill.mjs
node scripts/changelog-backfill.mjs --dry-run
```

The deterministic backfill verifies all 63 archived mappings, then publishes
only versions from 0.11.0 onward. It retains 13 features in the current release
and excludes the 50 earlier features. It writes the release files, a small index,
sitemap fallback metadata, and `backfill-report.json`, and removes generated
release files below the cutoff. The final dry run must report zero changed files.
The records keep the full original translated bodies in the details.

Thirty early features can only be mapped to the first surviving confirmed
version, 0.9.5. Earlier deployment SHAs are unavailable after history rewrites;
the source archive retains their implementation dates and marks these mappings
as uncertain. They are excluded from the public changelog.
The 44 unresolved deployment IDs are recorded for future investigation. Tag
commit dates are not substituted for production dates.

The new RSS GUID is `minddy:release:<version>`. Feed readers see the migrated
history once as release announcements. Retained feature anchors remain usable:
opening `#<feature-id>` leads to the change, opening the list that holds it and
loading its release first if needed.
Version anchors use `#v0-11-0` and keep working on the list, but links to a
release use its version page; versions below the cutoff are not served.
