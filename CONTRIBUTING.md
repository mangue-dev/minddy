# Contributing to minddy

Thank you for contributing. Participation is governed by our
[Code of Conduct](CODE_OF_CONDUCT.md). Use
[GitHub Discussions](https://github.com/mangue-dev/minddy/discussions) for usage
questions, the repository issue forms for reproducible bugs and proposals, and
the private channel in [SECURITY.md](SECURITY.md) for vulnerabilities.

Before starting a substantial change, open an issue and agree on its scope with
a maintainer. An issue is not a reservation: say that you intend to work on it,
keep progress visible, and tell the team if you stop. Project roles and review
expectations are documented in [GOVERNANCE.md](GOVERNANCE.md).

## License and DCO

Contributions are licensed under **AGPL-3.0-only**. We do not require a CLA or
copyright assignment. Every commit must include this Developer Certificate of
Origin sign-off:

```
Signed-off-by: First Name Last Name <email@example.com>
```

Use `git commit -s` to add it. Sign-off is required on every commit, including
commits rewritten during a rebase. Use `git commit --amend --signoff` for the
latest commit or an interactive rebase for a series. The sign-off certifies
that you have the right to submit the contribution under the project license;
it does not transfer your copyright. See [docs/licensing.md](docs/licensing.md)
for the full policy.

## Run untrusted changes safely

Repository code executes during common development commands:

| Command | Code that runs |
| --- | --- |
| `pnpm install` or `npm install` | Approved dependency installation scripts |
| `pnpm test` | Test setup, including `scripts/build-pages-md.mjs` |
| `pnpm dev` or `pnpm build` | `predev`/`prebuild` and the page Markdown builder |

Do not execute an untrusted pull request in a checkout that contains production
credentials. Review changes to `scripts/`, package manifests, lockfiles,
`vitest.config.ts`, and `test/` first. Run the pull request in a disposable VM
or container with no `.env` file. `.env.example` is sufficient for static
checks and documents safe placeholders.

## CI and branches

Short-lived branches target `main`. There is no `develop` branch or persistent
release branch. CI runs the publication barrier, secret scan, lint, typecheck,
desktop and mobile bundle builds, test suite, and dependency audit. Pull-request code runs
through `pull_request`, never `pull_request_target`, with a read-only token and
without repository secrets.

The protected promotion workflow is the only writer to `production`.
Maintainer releases use `pnpm deploy`; the release process is documented in
[docs/releases.md](docs/releases.md).

## Prepare a pull request

1. Branch from an up-to-date `main` and keep one goal per pull request.
2. Add or update tests and locale catalogs as appropriate. Always review
   documentation impact and complete required additions, corrections or removals
   in the same pull request, including all public locales and illustrations.
3. Run `pnpm lint`, `pnpm typecheck`, and the smallest relevant tests in an
   environment without secrets.
4. Keep working material out of the tree: no per-change plans, audits,
   reports, evidence files, one-off scripts, pull request screenshots or debug
   images. Put them in the pull request description instead (see
   [Repository hygiene](AGENTS.md#repository-hygiene-what-a-pull-request-may-add));
   `pnpm check:public-repo` rejects the known locations.
5. Explain the motivation, changes, checks, risks, and licenses for new
   dependencies or assets.
6. Sign off every commit with `git commit -s`.

Maintainers review external contributions before executing them. At least one
code-owner approval is required, and authors do not approve their own pull
requests. Maintainers may decline changes that are out of scope, unsafe,
insufficiently tested, or too costly to maintain.

## Maintainer workflow shortcuts

The repository includes a three-command workflow for maintainers who commit
from the VS Code Source Control view:

```bash
npm run work:start -- "short work name"
# Edit files, generate the commit message, and commit in VS Code.
npm run work:pr -- "Short title" -m "Complete description"
# Commit any review fixes, then push them to the same pull request.
npm run work:pr
# Merge the pull request on GitHub after its checks pass.
npm run work:done
```

The start command creates a short-lived branch from the latest `origin/main`.
The pull-request command pushes that branch, adds any missing DCO sign-offs,
and creates its pull request with the given title and description; repeat
`-m` for several description paragraphs. On a pull request that already
exists, the command only pushes the new commits and keeps the title and
description, including manual edits. Supplying another title or description
succeeds without changing either field. A deliberate rewrite needs the
explicit `--replace` flag; only supplied fields are replaced. The description
must be a real, complete text — what was done, why, and anything a reviewer
needs to know — never a bare `Signed-off-by` trailer: the sign-off belongs to
the commits. Run without
arguments when creating a pull request, the command falls back to filling it
from the commit messages. The done command refuses to run until
the pull request is merged, then synchronizes local `main` and removes the work
branch. Repository VS Code settings add the required DCO sign-off to commits
created from the Source Control view.

Run `npm run deploy` separately from a clean, synchronized `main` only when the
merged changes should reach production.

## Repository conventions

- Use pnpm for dependencies and keep `pnpm-lock.yaml`, `package-lock.json`,
  `desktop/package-lock.json`, and `mobile/package-lock.json` synchronized when
  applicable.
- Add a test for new behavior. Typechecking does not replace tests.
- Put user-visible strings in the next-intl catalogs and preserve identical
  keys and placeholders across locales. Run the i18n contract test after
  changing a catalog.
- Write new comments, internal documentation, tests, configuration prose, and
  developer-facing messages in idiomatic English. Official public articles and
  their assets use their declared reader locale.
- Review the origin and license of every new dependency or asset.

## Documentation maintenance

Review documentation impact for every code change. Documentation edits are
required only when documented behavior, controls, configuration or contributor
workflows change. Small fixes, refactors, formatting and test-only PRs that
leave documentation accurate need no documentation edit or new illustration. Document added features, correct changed behavior and
remove retired instructions and visuals before
the pull request is ready. Follow the
[maintenance contract](content/documentation/README.md#release-maintenance) and
[editorial guide](docs/documentation-editorial-guide.md). Keep all six public
languages, localized examples, captions, alternative text, screenshots and
responsive diagrams current together; internal instructions remain English.
List affected article, workflow and figure IDs in the pull request description
when documentation changes.
A brief note suffices for a PR with no documentation impact; it needs no
article IDs or release-wide checks.

Every release that changes the desktop version requires a documentation review
and any necessary updates before the candidate is frozen. Run
`npm run check:documentation`, `npm run check:knowledge`,
`npm run check:owned-english` and `git diff --check`
after documentation edits; require `npm run check:documentation:release`
before publication. Passing structural checks does not replace factual,
language and visual review.

## Measure performance

Measure before changing code for speed, and keep every sample: report the
median and the p95, warm and cold. A gain that moves the cost elsewhere (the
first click, a submenu, startup) does not count.

- **Targets.** Visible feedback for an action within 50 ms, server
  confirmation under 500 ms at p95. A warm navigation feels under 100 ms and
  none takes more than 300 ms; the app is usable 3 s after launch. Under load,
  p95 stays under 500 ms with less than 1 % errors.
- **Where.** On the preview deployment and its measurement accounts, never on
  production, and over HTTP/2: over HTTP/1.1 the startup reads queue behind
  each other. Measure warm, cold and throttled (12 Mbit/s, 40 ms latency), on
  the web and in the desktop app (3 cold launches, 10 warm repetitions).
- **Server phases.** Send the header
  `x-minddy-performance-diagnostic: all-startup-v1` to `/api/me/board`,
  `/api/projects/<id>/issues`, a ticket `PATCH`, a ticket creation or a
  comment: the response then carries a `Server-Timing` header with its phases
  (`auth`, `issues_db`, `issues_decode`, `resources`, `write`, `json`).
- **Harnesses and results.** Keep measurement scripts and their output under
  the ignored `output/` directory and post the numbers on the issue; they are
  not committed.
- **JavaScript budget.** `scripts/route-js-budget.json` caps the JavaScript
  that the landing, Home, `/all`, a board, a Page and the pull request list
  load up front. CI checks it after building the hosted edition; locally, run
  `pnpm run check:route-js-budget` after `pnpm run build`. Lower a budget when a
  change frees room, and raise one only with the reason in the pull request.

## Report a vulnerability

Do not open a public issue. Follow the confidential reporting instructions in
[SECURITY.md](SECURITY.md#report-a-vulnerability).
