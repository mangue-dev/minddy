# Deliver minddy: the site, the desktop app, and why they are not the same thing

> **Ticket**: MIN-292 · Neighbors: the instance signature configuration
> (Apple account and certificate, once and for all),
> [desktop-electron.md](desktop-electron.md) (framing),
> [desktop/README.md](../desktop/README.md) (the shell code).

**The question this page answers**: I have just delivered a feature,
do I need to republish the macOS app?

**The short answer**: almost never, and `npm run deploy` tells you so.

---

## Why there are two things to deliver

The desktop app is **a window to `www.minddy.app`**, without any local rendering
(§2 of the framework). This is the decision that governs this entire document: to deliver a
feature does not ask to re-sign a binary, and the app always says the same
thing than the web.

| | What it is | How it is delivered | Who sees it, and when |
| --- | --- | --- | --- |
| **The site** | all that appears | `npm run deploy` | everyone, right away — including the app, the next time you reload |
| **The shell** | window, menu, `minddy://`, navigation guard, native notifications, update | build signed + notarized, then publication of the flow | existing installations, within 6 hours, once the person agrees to install it |

A deployment of the site **never triggers** an app update: as long as
that no binary is republished, the flow announces the same version and nothing
move at no one's house.

---

## Which really requires republishing

Not “did I touch `desktop/`”. The esbuild bundle also includes what these
files import, and **the list overflows the folder** — noted on the real
bundle, not guessed:

```
desktop/src/{main,menu,preload,updater}.ts
lib/desktop/{auth-link,config,nav-guard,window-routes}.ts
lib/public-routes.ts     ← the navigation guard derives from it
lib/site.ts              ← the origin loaded by the window
lib/auth-redirect.ts
lib/changelog.ts
```

Plus what does not enter via esbuild but still produces the binary:
`desktop/electron-builder.yml`, entitlements, icon, versions
of Electron and electron-updater, and `scripts/build-desktop.mjs`. The `.dmg`
window's `background.tiff` and `volume.icns` count too: they change only the
installer, but the installer is published. Regenerate both with
`node scripts/build-dmg-assets.mjs` (macOS with Xcode 26) after editing
`desktop/build/background.svg` or the app icon.

**The surprising line is `lib/public-routes.ts`.** Add a public page
changes the binary: without republication, existing installations will not be able to
not that this page is public and **will display it in the window** instead of
open it in the browser. This is the normal drift of a shell that lives in
people facing a site that moves every day — but they might as well get to know it.

### Which does not require anything, and which had to be explicitly excluded

Three contents enter the bundle without saying anything about its behavior. Without
these cuts, **each deployment of the site would republish the app** — ten minutes of
Mac immobilized, and 120 MB downloaded by each user for nothing:

- **the version number**, rewritten for each build from that of the repository;
- **`lib/changelog.ts`**, which only provides a date (`CHANGELOG_LAST_MODIFIED`);
- **the `lastModified` of `lib/public-routes.ts`**, held by hand for
  sitemap. The shell only reads PATHS.

They live in `NORMALIZE`, at the head of
[scripts/desktop-fingerprint.mjs](../scripts/desktop-fingerprint.mjs), each
with his reason.

---

## The mechanism: a print, and a reading

[`desktop-fingerprint.mjs`](../scripts/desktop-fingerprint.mjs) asks esbuild
which files actually go into the bundle, hashes them after normalization,
and makes a print. This is a **derived** list, not maintained by hand: a
`import` added tomorrow will be taken into account without anyone thinking about it.

[`desktop/released.json`](../desktop/released.json) is the statement of the last
publication — version, date, fingerprint, and hash of each file. He is
**committee**: the response is read in a diff, and an offline deployment remains
possible. It is written by `publish-desktop.mjs` **after** sending, never before
— a statement which would announce a failed publication would cause all the
subsequent deployments.

```bash
npm run desktop:check      # what changed since publication
```

```
Published: 0.9.2 (e5bb38213348)
Current: c28ea4e2f76e

  modified   desktop/src/main.ts
  modified   lib/desktop/window-routes.ts
```

---

## Documentation before a desktop version change

Every release that changes the desktop version requires a documentation review
and any necessary updates before freezing the release candidate. Individual
small fixes, refactors, formatting and test-only PRs that leave documentation
accurate need no documentation edit or new illustration. Compare the release
delta with the manual, including changes delivered through the web application.
Add guides for new features, correct changed instructions and remove retired
content and figures. Keep all six public languages, examples, captions,
alternative text, screenshots and responsive diagrams current together.
Update compatibility and actual review evidence, and review technical
references and internal instructions as well.

Follow the [maintenance contract](../content/documentation/README.md#release-maintenance)
and [editorial guide](documentation-editorial-guide.md), including illustration
and capture rules. Complete these changes through the normal reviewed PR and
include them in the candidate. Require `npm run check:documentation`,
`npm run check:knowledge`, `npm run check:owned-english`,
`npm run check:documentation:release` and `git diff --check` before publication.
Do not mark the release complete with unresolved documentation or visual gaps.

## The normal flow: `npm run deploy`

The desktop step of `deploy.sh` uses the version of the core that the wizard comes from
to publish, so that each application carries the version of the site from which it is
taken. The public desktop release, without dependency on the workstation, is described
in [`releases.md`](releases.md) and runs in GitHub Actions; `npm run deploy` triggers
it and waits for its result. Linux formats, GPG verification, key rotation,
XDG paths, and updater behavior are documented in
[`linux-desktop.md`](linux-desktop.md).

1. Nothing has changed in the shell → `Desktop app: unchanged since 0.9.2 —
   nothing to republish.` and the deployment continues. **This is the common case.**
2. The shell has changed → automatic mode offers desktop applications; manual
   mode asks the question with “yes” by default.
3. If desktop applications are retained, `deploy.sh` first waits for the core
   release, then triggers the GitHub jobs for Linux and Windows. It waits for
   Linux GPG signing and the Store MSIX packages, which the jobs attach to the
   release.
4. macOS follows from the maintainer's Mac, as described below.

### macOS from the maintainer's Mac

The Developer ID certificate and the notarization credentials stay in the
maintainer's keychain; GitHub holds no Apple secret and the workflow has no
macOS job. Publish macOS once the core release exists:

1. Check out the release tag in a clean tree: `publish-desktop.mjs`
   fingerprints the working tree, and the application must carry the tagged
   sources.
2. Export `MINDDY_DESKTOP_FEED_URL` and `APPLE_KEYCHAIN_PROFILE` (the
   `notarytool` profile) and the release's server images, which the local
   instance runs pinned by digest:

   ```bash
   gh release download "v$VERSION" --pattern "minddy-v$VERSION-*container.txt" --dir "$TMPDIR/release-images"
   export $(node scripts/desktop-release-images.mjs "$VERSION" "$TMPDIR/release-images" | xargs)
   ```

   Then run `npm --prefix desktop run dist:mac`. It signs, notarizes and
   staples both architectures. Skip the export and the build has no server
   image: the app it produces refuses to install a local instance, and
   `publish-desktop.mjs` refuses to publish it. A build never falls back on
   another release's image by tag (MIN-1160).
3. Run `node scripts/publish-desktop.mjs --verify-only`, then the same command
   without the flag and with the feed stores' credentials set
   (`BLOB_READ_WRITE_TOKEN`, `MINDDY_DESKTOP_R2_*`; see
   [Feed stores](#feed-stores-vercel-blob-and-cloudflare-r2)). It checks the
   signature, the stapled ticket and the manifest before the first byte, and
   writes `latest-mac.yml` last in each store.
4. Attach the `.dmg`, `.zip`, blockmaps, `latest-mac.yml` and a
   `SHA256SUMS-macOS` file to the release with `gh release upload`. Stage them
   outside the repository.
5. Commit the `desktop/released.json` that the publication wrote and merge it
   through a pull request. The record makes the next detection accurate, and it
   is never written before the binaries and their manifest are published. It
   changes no deployed file, so it needs no promotion of its own.

### How long, and should you stay ahead

Linux and Windows run in GitHub Actions: the workstation can sleep, and
`npm run deploy` only follows the workflow and displays its result. The macOS
publication keeps the Mac busy while it signs, waits for the Apple verdict,
**staples the ticket in the bundle**, produces the `.dmg` and `.zip`, then
uploads them.

Measured on the first real release (0.9.2):

| | |
| --- | --- |
| arm64 submission → x64 submission | ~4 min (notarization + `.dmg`/`.zip`) |
| x64 submission → written manifest | ~1 min 20 |
| **total, shipping included** | **~10 mins** |

The very first submission took 25 minutes and ended with a `HTTP 500`:
it was Apple that was going bad that day, not the norm. The binary had been
accepted.

It's not every deployment, and that's the whole point of the footprint: the
Most deliveries do not touch the shell and skip the step. If that
fails, the already published core and web remain valid; the desktop stream keeps
its previous manifesto until a successful relaunch.

---

## What someone who has the app installed receives

The app reads `latest-mac.yml` **on launch, then every 6 hours**. It downloads a
more recent version's `.zip` in the background, then asks: **Install and
Relaunch**, **Later** (asked again after 24 hours) or **Skip This Version**
(asked again for the next version). The sidebar's **Update** offers the same three
answers. Nothing is installed without a yes, not even when the app quits
(`autoInstallOnAppQuit` is off, MIN-1368). The answer is kept in
`userData/update-choice.json`, and **Check for Updates…** clears it. Shells
released before this change still install at the next ⌘Q.

The feed also carries the bundle's macOS minimum: `publish-desktop.mjs` reads
`LSMinimumSystemVersion` from the built apps and writes the matching Darwin
version as `minimumSystemVersion` into `latest-mac.yml`. electron-updater
compares it with `os.release()`, so an app installed on an older macOS skips a
release that would not start there and keeps its working version.
`scripts/macos-desktop-release.test.mjs` runs the shipped electron-updater
against a gated manifest. At release time, confirm that the published
`latest-mac.yml` carries exactly one `minimumSystemVersion` line.

Account → Preferences provides **Check for Updates…** as the primary manual
check — the only check that has the right to answer "you are up to date",
because someone asked the question. The native menu retains the command as a
fallback when the remote interface cannot load. Background checks stay silent:
otherwise the only thing the app would say to someone offline would be that it
was unable to update.

**The `.zip` is not a duplicate of the `.dmg`**: Squirrel.Mac can only read it.
The `.dmg` is used for the first download, the `.zip` for all updates
following. Publishing one without the other results in an app that installs and does not
never updated, without saying anything.

---

## Windows: Microsoft Store

Windows is distributed exclusively through Microsoft Store as x64 and ARM64
MSIX packages. Microsoft signs the submitted packages and owns their update
lifecycle. There is no Windows direct installer, Authenticode certificate, or
Windows `electron-updater` feed.

The shell never initializes `electron-updater` on Windows. The **Check for
Updates…** command in Account → Preferences instead says that Microsoft Store
owns the installation. The native application menu is auto-hidden so the window
uses normal Windows chrome without an extra menu strip; Alt reveals the menu as
a recovery surface.

The packaged app also includes a small C++/WinRT probe that calls
`StoreContext.GetAppAndOptionalStorePackageUpdatesAsync` at startup and every
six hours. When Microsoft Store reports an update for the current package, the
shared sidebar update card links to the immutable product page
(`ProductId=9P181CDLRFBC`) and can be hidden for a day with **Later**. Detection failures remain silent and retry on the
next interval; Microsoft Store continues to own download and installation.

The shared `protocols` declaration writes `minddy://` into
`AppxManifest.xml`. Windows delivers cold-start and second-instance links
through `argv`; both routes are handled before the renderer subscribes. AppX
also declares `runFullTrust`, which the Electron shell needs to launch the
supported local self-hosted runtime. Stopping that runtime uses `taskkill /t`
so the `cmd`, pnpm, Supabase, and Next.js child processes are closed together.

### Partner Center setup and Store submission

1. The reserved **minddy** product has this immutable identity:
   `mangue-dev.minddy`, publisher
   `CN=D5052B10-735B-4EF0-920F-642DFBDEB04F`, and publisher display name
   `mangue-dev`.
2. Configure them as GitHub environment variables
   `WINDOWS_STORE_IDENTITY_NAME` and `WINDOWS_STORE_PUBLISHER` on
   `public-release`. They are injected as
   `MINDDY_WINDOWS_STORE_IDENTITY_NAME` and
   `MINDDY_WINDOWS_STORE_PUBLISHER` during packaging.
3. Run **Public desktop release** for an already published core version. The
   Windows job creates one x64 and one ARM64 MSIX, unpacks both with the Windows
   SDK, and verifies identity, publisher, `minddy://`, and `runFullTrust`. It
   signs disposable copies with a temporary certificate to test installation,
   protocol activation, and uninstall; the submission packages remain unsigned.
4. Download the attested `.msix` assets from the GitHub Release and add both to
   the same Partner Center submission. These artifacts are intentionally
   unsigned: Partner Center applies the production signature and distributes
   Store updates.
5. After Store certification, install from the Store on a clean Windows
   machine and verify login through `minddy://`, local runtime startup and
   shutdown, update ownership, and uninstall. This post-certification check is
   the only validation that exercises Microsoft's final signature and delivery.

### Dormant WNS implementation and future activation

WNS background delivery is currently parked: the managed server credentials and
the `public-release` WNS variables are intentionally not configured. The native
helper, server transport, migration, and tests remain in the repository so the
work can be resumed without a rewrite, but normal Windows Store packages do not
contain the helper or COM activator and do not advertise background WNS support.
Local native notifications continue to work while the Electron process runs.

The absence of both `WINDOWS_WNS_APP_ID` and `WINDOWS_WNS_OBJECT_ID` is a valid
release configuration. Packaging enables WNS only when both are present and
valid GUIDs; a partial configuration fails early. Missing server-side
`WNS_TENANT_ID`, `WNS_APP_ID`, and `WNS_CLIENT_SECRET` similarly leaves delivery
disabled and opens no connection to Microsoft.

To activate the dormant Windows App SDK push path later:

1. Register a multi-tenant Microsoft Entra application. Record its Application
   (client) ID, Directory (tenant) ID, and the Object ID of the managed
   application/service principal. The Object ID is not the object ID shown on
   the app registration overview.
2. Store the Application ID as the `WINDOWS_WNS_APP_ID` GitHub environment
   variable and the service-principal Object ID as `WINDOWS_WNS_OBJECT_ID` in
   `public-release`. Packaging injects the AppId as the stable COM class ID and
   compiles the Object ID into both x64 and ARM64 helpers. Neither value is a
   secret.
3. Configure the server with `WNS_TENANT_ID`, `WNS_APP_ID`, and
   `WNS_CLIENT_SECRET`. The secret stays server-side and must never enter the
   MSIX or GitHub environment variables used by the desktop build.
4. Copy the Package Family Name from Partner Center, then email
   `Win_App_SDK_Push@microsoft.com` with subject `Windows App SDK Push
   Notifications Mapping Request` and body `PFN: <PFN>, AppId: <Application
   ID>, ObjectId: <service-principal Object ID>`. Microsoft processes mapping
   requests weekly; keep the confirmation with the release record.

When WNS is enabled, the Windows build refuses partial or malformed AppId/Object
ID values. The manifest verifier then checks that every MSIX contains the native
helper and registers its COM class with the configured AppId. With WNS dormant,
the verifier instead rejects accidental helper or COM contents. A successful
unsigned CI installation does not prove WNS delivery: the PFN mapping and final
Store signature are exercised only by the post-certification acceptance pass.

For a Windows-only publication or retry of an existing core release, run:

```bash
npm run deploy -- windows
```

This mode dispatches only the `windows-2022` Store packaging job. It skips the
macOS and Linux runners, does not redeploy the web or rebuild the public core,
and does not rewrite the full cross-platform desktop release record. The x64
and ARM64 MSIX packages and `SHA256SUMS-Windows` are attached to the existing
GitHub release for manual Partner Center submission.

The identity name and publisher must remain byte-for-byte stable after the
first submission. `scripts/build-windows-store.mjs` refuses missing values and
renames electron-builder's AppX target output to the modern `.msix` extension.
The application version is converted to the four-component Windows package
version by electron-builder; every Store submission must therefore use a newer
SemVer release.

Local packaging and validation commands are:

```powershell
$env:MINDDY_WINDOWS_STORE_IDENTITY_NAME = "mangue-dev.minddy"
$env:MINDDY_WINDOWS_STORE_PUBLISHER = "CN=D5052B10-735B-4EF0-920F-642DFBDEB04F"
$env:MINDDY_WINDOWS_WNS_APP_ID = "<Entra Application ID>"
$env:MINDDY_WINDOWS_WNS_OBJECT_ID = "<service-principal Object ID>"
$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"
npm --prefix desktop run dist:win:store
./scripts/verify-windows-desktop.ps1
```

---

## Fresh macOS installations and provisioning profiles

Minddy's APNs entitlement requires an Apple-signed Developer ID provisioning
profile. `desktop/build/minddy-developer-id.provisionprofile` contains the public
authorization and certificate, not a private signing key. Electron Builder embeds
it in `Contents/embedded.provisionprofile` before signing. When replacing the
signing certificate or enabling another restricted capability, regenerate this
profile through Apple Developer and update the application entitlements together.

A profile installed on the build Mac can authorize launch locally even when it
is absent from the distributed app. Signing verification and notarization alone
therefore cannot prove that a fresh Mac will launch the app. The publisher also
checks the embedded profile's expiration, all-device distribution grant, app and
team identifiers, APNs environment, and authorization of the actual signing
certificate. It repeats this check inside every DMG and ZIP before publication.

See Apple's [provisioning profile documentation](https://developer.apple.com/documentation/technotes/tn3125-inside-code-signing-provisioning-profiles).

## The publication checks

[`publish-desktop.mjs`](../scripts/publish-desktop.mjs) checks before sending
a byte, and he does not do it out of an abundance of caution: **the three failures
corresponding are silent**. Nothing breaks when published, everything is broken
in people.

1. **Unsigned app** → it installs and will never update
   (Squirrel.Mac requires a signature).
2. **Notarization ticket missing** → macOS refuses to open it. And the lack
   is not seen in the build: when the identifiers are missing, electron-builder writes
   `skipped macOS notarization` to `warn` in the middle of a hundred lines and renders an app
   normal in appearance.
3. **`app-update.yml` without feed URL** → the app doesn't search anywhere. This
   file is written at packaging, so a `MINDDY_DESKTOP_FEED_URL` missing CE
   that day is not seen anywhere else.

It also only publishes what `latest-mac.yml` announces**: the file
`desktop/release/` is not cleaned between two builds, and naive scanning
would republish binaries from a previous version. What he leaves on the ground, he
says — a quiet ceiling is a lie.

---

## Where the settings live

| Varies | Role | Who reads it |
| --- | --- | --- |
| `PUBLIC_DESKTOP_FEED_URL` | the public folder of the stream | build workflow; same value configured for `/api/desktop/download` |
| Developer ID certificate, `APPLE_KEYCHAIN_PROFILE` | macOS signature and notarization | the maintainer's keychain; never GitHub |
| `WINDOWS_STORE_IDENTITY_NAME`, `WINDOWS_STORE_PUBLISHER` | immutable Partner Center package identity | GitHub environment variables on `public-release` |
| `WINDOWS_WNS_APP_ID`, `WINDOWS_WNS_OBJECT_ID` | Reserved WNS COM class and channel registration identities | Currently unset; optional paired GitHub environment variables on `public-release` when WNS is activated |
| `PUBLIC_DESKTOP_BLOB_READ_WRITE_TOKEN` | write the Vercel Blob feed | GitHub-only workflow |
| `PUBLIC_DESKTOP_R2_ACCESS_KEY_ID`, `PUBLIC_DESKTOP_R2_SECRET_ACCESS_KEY` (secrets), `PUBLIC_DESKTOP_R2_ENDPOINT` (variable) | write the Cloudflare R2 feed, with a token limited to the downloads bucket | GitHub-only workflow; the Mac reads them as `MINDDY_DESKTOP_R2_*` |

The public value of the flow is also configured on the server for the route of
download. The Linux signing key and the feed write token used by the workflow
belong to the organization and are exposed only to the approved runner. The
macOS signing identity and notarization profile are the exception: they live
in the maintainer's keychain, and the Mac reads the feed write token from its
local environment when it publishes.

**The trap to know**: the feed URL must be present **at
moment of build**, not only on the server. It is in the packaging that it enters
in the `app-update.yml` of the bundle; the workflow provides it from
`PUBLIC_DESKTOP_FEED_URL`, without `source .env`.

## Feed stores: Vercel Blob and Cloudflare R2

The desktop feed moved from Vercel Blob to the R2 bucket `minddy-downloads`, served
at `https://downloads.minddy.app/desktop` (MIN-654). An installed app only ever
reads the URL it was built with, so the move goes through a gateway release,
0.60.0. Steps 1 to 3 are done since 2026-12-24; step 4 remains:

1. **Publish to both stores.** `publish-desktop.mjs` and
   `publish-linux-desktop.mjs` write every file to each configured store
   (`scripts/desktop-feed-stores.mjs`), Blob first, the manifests last in each
   one. Both stores then announce the same version with the same files.
2. **Gateway release.** The first build made with
   `MINDDY_DESKTOP_FEED_URL=https://downloads.minddy.app/desktop` (the Mac's
   environment and `PUBLIC_DESKTOP_FEED_URL`) is published to both stores.
   Apps installed before it read Blob, update to it, and from then on read R2.
3. **Download route.** The server's `MINDDY_DESKTOP_FEED_URL` switches to the
   R2 URL in the same release, so `/download` and `/api/desktop/download`
   serve the new store.
4. **Drop Blob.** Keep publishing to both stores until the apps installed
   before the gateway have updated (desktop sessions by version in PostHog),
   then remove the Blob token from `public-release` and the Mac, and delete
   the store with the rest of the Vercel account. An app that never updated by
   then has to be reinstalled from `/download`: the release notes and the
   download page say so.

A half-configured R2 store (some `MINDDY_DESKTOP_R2_*` variables missing) stops
the publication before the first byte rather than silently skipping the new
feed. The Linux packages do not update themselves (see `docs/linux-desktop.md`),
so for Linux the move only changes where `/download` points.
