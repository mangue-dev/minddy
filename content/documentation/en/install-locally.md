---
{
  "id": "install-locally",
  "locale": "en",
  "title": "Local instances",
  "shareHighlights": [
    {
      "text": "Local",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Install a private local instance that the desktop app runs in Docker, updates and backs up, or open a clone you prepared.",
  "topic": "Operate an instance",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts",
      "lib/desktop/local-instance.ts",
      "lib/desktop/local-docker.ts",
      "desktop/src/local-runtime.ts",
      "desktop/src/local-backend.ts",
      "desktop/src/local-instance-store.ts",
      "scripts/desktop-self-host-kit.mjs",
      "scripts/local-instance.mjs",
      "lib/mcp-agents.ts",
      "components/settings/mcp-connect-panel.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "lib/managed-services.ts",
      "lib/instance-variables.ts",
      "app/api/account/mfa/route.ts",
      "components/settings/account-security-section.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/auth/desktop-local-sign-in.tsx",
      "lib/desktop/local-sign-out.ts",
      "app/api/auth/signup/route.ts",
      "components/desktop/install-progress.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/desktop/recovery-copy.ts",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: the example clone names v0.60.1, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1242: the example clone moves from v0.20.0 to v0.60.0 with the pnpm version read in the packageManager field of package.json; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/en.json); agent:claude-code (MIN-1185: the instance variables moved to the Variables tab, checked against lib/admin-tabs.ts; no figure affected); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1178 passages with catalog UI labels, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-857 local admin and password passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1142 Supabase keys and loopback passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-859 passage written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-858 second-instance passage written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-867 passage written from the code with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1162 passages on the loopback ports and View log, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1174 loopback sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1166 invitations passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1164 two-factor sentence; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1167 instance setup sentence with catalog UI labels; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
  ],
  "aliases": [],
  "tags": [
    "Run a local instance from the desktop app"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/en/install-locally-flow.svg",
      "alt": "Diagram: App installs and updates minddy. Loopback application: port 6463. Minimal Supabase and durable data. Quitting stops app and backend.",
      "caption": "The desktop app installs, starts, updates and stops the local instance while its data stays in Docker volumes.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "App installs and updates minddy"
          },
          {
            "title": "Loopback application: port 6463"
          },
          {
            "title": "Minimal Supabase and durable data"
          },
          {
            "title": "Quitting stops app and backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/en/install-locally-wizard.webp",
      "alt": "Public installation wizard with the local computer profile selected.",
      "caption": "Choose the personal installation when the desktop app will manage the local services.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        660
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## Install minddy on this computer {#install-locally}

A local instance runs minddy in Docker on one computer, with its own database, for evaluation or personal use. Its data stays on that computer. The desktop app installs it, starts and stops it, updates it and backs it up: you install no tool by hand and type no Docker command. It needs Docker and Supabase CLI, which the app installs or updates when they are missing or too old. Allow at least 4 GB free RAM, two CPU cores and 10 GB free SSD; 8 GB, four cores and 20 GB are recommended. Install the signed desktop app from the download page first. Windows uses Microsoft Store; macOS and Linux use their platform downloads.

1. Open the desktop app. It starts on minddy Cloud: the first launch opens its **Log in or sign up** screen. Click **Self-host minddy** at the bottom of that screen. Once signed in, open the same screen with **Connect to a Server…** in the native minddy menu (press Alt on Windows and Linux to show the menu bar), or with **Account settings** → **Preferences** → **Desktop app** → **Connected server** → **Change…**.
2. In **Self-host minddy**, choose **Install on this computer**.
3. Under **Requirements**, the app checks Supabase CLI and Docker. A missing tool reads **Not found, will be installed**. A Supabase CLI other than version 2.115.0 reads **Version … found, will be updated**. A Docker Engine older than 27.0.0 reads **Version … found, 27.0.0 or later needed**, and the note under the list says that updating Docker restarts it, which stops your other containers until it is back; **Install** then updates it. A Docker that is installed but stopped reads **Installed but not running, will be started**, and one that is still starting reads **Installed but not answering yet, minddy will wait for it**. A Docker that is already installed is never installed again. On Linux, a Docker your account may not use yet reads **Your account cannot use it yet, will be given access**. You do not need to install anything first: **Install** takes care of it. **Check again** repeats the check. When Docker must be installed or updated, **What your computer will ask**, under the list, names the windows that will wait for your answer.
4. Click **Install**. There is no folder to choose and no email to give: a note explains that minddy creates your account on this computer and signs you in by itself.
5. Keep the window open while the four stages run. The stage under way lists its steps. **Prepare Docker** downloads, installs, updates or starts Docker, as this computer needs, and shows a check mark at once when Docker is ready. **Download minddy**, followed by the release number, downloads the minddy server image of the release the app was built with. The app knows that image by its digest, so Docker accepts no other. **Prepare the database** installs Supabase CLI when it is missing, downloads the database, makes your local account the instance administrator, starts Supabase in Docker and applies the release's migrations and Storage configuration. **Open minddy** starts the server and its scheduler, waits until the server answers and creates your account on the instance. A running step shows the time spent on it, and a download how much has arrived. After a minute without news, the step says it is still working. **Your turn** means a system window is waiting for your answer; if you do not see it, look behind your other windows. The first installation can take several minutes while Docker downloads the images.
6. When minddy is running, the app opens it already signed in to your local account.

The instance lives in the `instances/default` folder of the app's user data folder: its settings (`.env.local`), its Supabase configuration, its logs and its backups. Its database and files live in Docker volumes named after the instance's own Supabase project (`minddy_desktop_` followed by eight characters), so a Supabase project you develop on the same computer is never touched. The server answers on port 6463. Supabase takes ports 54321 and 54322, or the next free pair (54421 and 54422, and so on) when another program uses them; the app records the ports it chose and keeps them. The keys that open the data, such as the encryption root key, are also kept encrypted in the system keychain, so a reinstallation finds them again.

The local account is an ordinary account named after your user account on the computer, with the address `owner@local.minddy.app`. It administers the instance, and settings and project ownership work as usual. The app generates its password and keeps it encrypted in the system keychain: you never type it, and the page receives only a session. Whenever the window shows this instance, the app signs the account in by itself behind a short **Opening your minddy…** screen. If you install again after an uninstallation that kept the data, the app takes up the same data, finds the same account again and gives it a new password. This applies only to an instance the app installed: a folder opened with **Use an existing installation** › **On this computer** keeps its own accounts and the usual sign-in, and remote servers always use the usual sign-in. The app also writes `MINDDY_CONFIG_OVERRIDES=1` to the instance's `.env.local`, so the **Variables** tab of the admin dashboard edits the instance variables; see [edit the instance variables](/docs/instance-administration#instance-variables).

The app also writes `MINDDY_LOCAL_OWNER_ADMIN=1` there, so the local account opens the admin dashboard without two-factor authentication. Security does not offer two-factor authentication on this instance. See [establish privileged access](/docs/instance-administration#instance-administration). To sign in to this instance from a browser on the same computer, give the account a password with **Set my password** in your security settings; the app then signs in with that password.

**Sign out** leaves this instance on **You're signed out**, and the app no longer signs in by itself until you click **Sign in as** followed by your name, or until you start the app again. No address or password is asked for, and sign-ups are closed: the instance has one account, yours. **Change server** opens **Self-host minddy**, where the **minddy Cloud** card returns to Cloud; from Cloud, **Open local minddy** in **Self-host minddy** starts this instance again and signs you in. If the app does not answer within 30 seconds, **minddy couldn't sign you in** offers **Try again** and **View log**, which opens the instance's logs folder. You can also leave for Cloud with **Use minddy Cloud** in **Account settings** → **Preferences** → **Desktop app**.

Supabase CLI installs without administrator rights into a `toolchain` folder inside the app's user data folder. It comes from the Supabase CLI's own GitHub release, checked against the SHA-256 digest the app carries, and does not replace a Supabase CLI already on the system: the app puts it first on `PATH` only for its own processes.

Docker goes through your system's own confirmation. On macOS and Windows, the app downloads Docker Desktop, checks that Docker Inc signed it, installs it and starts it in the background. Installing Docker Desktop accepts the Docker Subscription Service Agreement, as the requirements note says, so Docker Desktop does not ask for it again. It may still show questions of its own the first time it starts. macOS asks for an administrator password in a window that reads “minddy needs your password to install Docker.”; Windows asks through User Account Control. A Docker Desktop that is too old is updated the same way: it stops, is replaced and starts again. On Linux, one system password prompt installs or updates Docker Engine with Docker's official `get.docker.com` script, starts the Docker service and adds you to the `docker` group. Sign out and back in so your account can use Docker, then click **Try again**. If Docker Desktop for Linux is installed, the app starts it without that prompt.

Whenever the app needs Docker and finds it stopped, it starts it in the background and waits for it. A Docker that is already starting is only waited for. Docker Desktop does not open its dashboard: the app turns off its **Open Docker Dashboard when Docker Desktop starts** setting unless you changed it yourself, and never opens Docker Desktop a second time while it runs. The app's runtime log, which **Export Diagnostic…** includes, records what Docker answered and what the app did about it. Quitting the app stops minddy and its Supabase stack, but leaves Docker running for your other programs. While the app runs, Docker restarts minddy's containers by itself after a crash or after Docker restarts.

Like a manual installation, the new instance encrypts workspace content by default. See [workspace encryption](/docs/workspace-encryption#workspace-encryption).

The new instance has no shared AI. Add your own provider key in **Account settings** → **AI**, or add a provider under **Providers** in the **AI** tab of the admin dashboard to share it with every account of this instance ([share an instance AI](/docs/instance-configuration#instance-ai)). After your profile, the getting-started steps open on **Set up your instance**, where **Set up** next to the AI adds such a provider without leaving them ([set up the instance from the getting-started steps](/docs/instance-administration#instance-setup)).

![Diagram: App installs and updates minddy. Loopback application: port 6463. Minimal Supabase and durable data. Quitting stops app and backend.](/documentation/en/install-locally-flow.svg)

## Updates of a local instance {#local-updates}

Each version of the desktop app carries the minddy release it installs. When an instance runs an older release than the one the app carries, the app asks before starting it, on a screen that names both releases:

- **Update** installs the new release, then opens your instance.
- **Later** starts the instance on its current release. The app asks again the next time you open it.
- **Skip this version** starts the instance on its current release too. The app asks again when it carries a newer release.

An instance you keep on its release works as before. To update it later, choose **Local Instance** › **Update to minddy**, followed by the release number, in the native minddy menu.

The update runs behind an **Updating your instance** screen with its steps:

1. **Back up your data** writes a backup archive of the database and the files to the instance's `backups` folder. If the backup fails, nothing else happens: the instance keeps running the previous release.
2. **Download minddy**, followed by the new release number, downloads the new server image.
3. **Update the database** applies the new release's migrations. The PostgreSQL major version of an existing instance never changes with an update.
4. **Start minddy** starts the new server, and **Check that minddy answers** waits for its health check.

If the new release does not answer, the app starts the previous one again and says so: your data was backed up before the update, and migrations stay compatible with the previous release. The app asks you again at its next start.

An instance that an earlier version of the app installed in a folder of your choice is taken over at its first start with this version: the app copies its settings to `instances/default` and keeps its Supabase project, ports and keys, so its data stays where it is. That first start goes through the update steps above, backup included, without asking: the app has no image of its former release to keep running. The folder is left as it was; once the instance runs, you may delete it.

While the instance runs, the app checks every minute that minddy answers. After two checks without an answer, it restarts the server, waiting longer before each attempt, up to five times in a row. After that, it leaves the instance as it is until you restart it.

## The Local Instance menu {#local-instance-menu}

While the desktop app shows an instance it installed, the native minddy menu has a **Local Instance** submenu. Its labels are in English.

- **Update to minddy**, followed by a release number, appears while an update of the instance waits. It asks for confirmation, then runs the [update](#local-updates).
- **Restart** stops and starts the instance.
- **Back Up Now** writes a backup archive to the instance's `backups` folder, in the same format as the backups of a server installation; see [backups and restoration](/docs/backups-and-restoration#minddyctl). **Show Backups** opens that folder.
- **Restore a Backup…** replaces the instance's data with an archive, after a confirmation. An archive from another minddy installation also asks for that server's passphrase file, `backup.passphrase`. The current data is not deleted: it stays in its Docker volumes beside the restored ones. If the restoration fails, the instance starts again on its current data. When an update of the instance waits, restoring a backup also installs it, and the confirmation says so.
- **Export Diagnostic…** saves a text file with the instance's state, the Docker version, its containers and its recent logs, with keys and passwords removed. Attach it when you report a problem.
- **Uninstall…** stops the instance and deletes its containers and downloaded images. **Delete, Keep My Data** keeps the database, the files and the keys, so a later installation takes them up again. **Delete Everything** also deletes the database, the files and the backups on this computer, and cannot be undone. Both leave Docker and Supabase CLI installed. You can also start from **Delete the local instance**, in **Account settings** → **Preferences** → **Desktop app** or under the choices of **Self-host minddy**. If Docker cannot delete everything, the app says so and keeps the instance, so you can try again.

## Use a clone you prepared {#launch}

Prepare the clone yourself when you want to choose the release or inspect the checkout before running it. Use a dedicated clone and pin it to the release you intend to evaluate before installing its dependencies.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

New local installations encrypt workspace content by default. To record an explicit choice, run `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (or `--encryption disabled`) in the clone before opening it in the app; later starts keep the saved choice.

Open the **Self-host minddy** step as in the first step above, choose **Use an existing installation**, then **On this computer**, and select the clone root. The app invokes `self-host:local --no-open`, prepares minimal Supabase, applies migrations and Storage configuration, builds when needed and waits for `/api/health` before opening sign-up. The app binds to loopback port 6463, remembers the folder and owns both startup and shutdown. The public installation guide describes the same personal installation.

At each start, if the local Supabase is still running with two-factor authentication off while the clone’s configuration turns it on, as after an update from an older release, minddy restarts Supabase once so that the setting applies. Your data stays.

Each installation has its own Supabase keys. The first start generates a JWT secret, the `anon` and `service_role` keys signed with it, and the `sb_publishable_` and `sb_secret_` keys, then writes them to the clone’s `.env.local`, where the Supabase CLI reads them. Supabase runs in the `minddy_local` Docker network, and its ports are published on `127.0.0.1` only: the API on port 54321 and PostgreSQL on port 54322 answer this computer, not your network. Docker Desktop ignores the network’s own loopback setting, so minddy gives each port that address itself when the Supabase CLI creates the containers. If Docker still publishes a port beyond this computer, minddy stops Supabase and says why rather than leave the database on your network. The database keeps the Supabase CLI’s password, `postgres`, which the CLI cannot change, so programs on this computer can still reach it. An instance started by an earlier release used the Supabase CLI’s public keys, on every network interface. The first start with this release gives it its own keys and restarts Supabase once; your data stays. For an instance it installed, the desktop app does this at its next start even if the clone is older, and shows a notification. Accounts signed in to the instance must sign in again, except the app’s own account, which signs in by itself.

![Public installation wizard with the local computer profile selected.](/documentation/en/install-locally-wizard.webp)

## Run a second instance beside the first {#second-instance}

To try a release or a branch without touching the instance you use every day, run a second one from a clone you prepared and give it a name:

```bash
pnpm self-host:local -- --instance test
```

It gets its own Supabase project (`minddy-test`), so its own accounts and data, and its own ports, chosen at its first start and kept. The terminal shows its address, such as `http://localhost:6481`; `--port` moves it. Its settings and its `.env.local` live in the clone's `.minddy/instances/test/` folder, and the clone's own `supabase/config.toml` and `.env.local` are not changed. The instance the desktop app runs keeps working beside it.

Ctrl+C stops the instance and its Supabase; the data stays for the next start. If you started it with `--keep-backend`, `pnpm self-host:local -- --instance test --stop` stops its Supabase. To delete the instance with its accounts, data and folder, run `pnpm self-host:local -- --instance test --destroy` and type its name to confirm.

## Scheduled work on a local instance {#scheduled-work}

A local instance runs its scheduled jobs only while minddy runs on this computer: routines, Numo's background work, page rewriting, Smart Fill, automatic assignment, search indexing and the cleanup of orphaned files. When the computer sleeps or is turned off, or when you quit the desktop app, nothing runs. When minddy starts again, each job that missed its time runs once: the nightly cleanup missed while the computer was off runs at startup, and a routine missed at 9:00 runs right away, marked as late in its runs. Missed occurrences are never replayed one by one. On an instance the app installed, a scheduler container starts and stops with the server; `pnpm self-host:local` does the same for a clone. Both use the `CRON_SECRET` written to `.env.local`. **Scheduled jobs**, in the **Instance** tab of the admin dashboard, shows each job's last and next run. For routines that must run at a set time, use an instance on a server that stays on.

## MCP availability and network access {#mcp-network-access}

MCP is included in self-hosted minddy and starts with the application. It works out of the box at `/api/mcp` on the instance origin configured with `MINDDY_PUBLIC_APP_URL`. OAuth discovery and dynamic client registration are included: you do not need a separate MCP server, a dedicated OAuth application or a minddy Cloud proxy. Connect your MCP client to your instance endpoint, then sign in and grant access through the browser consent flow.

Availability does not guarantee network reachability. Both the MCP client and the browser used for authorization must be able to reach the advertised MCP and OAuth URLs. If you configure an explicit `OAUTH_ISSUER` override, that origin must also be reachable. The client must support the connection, OAuth flow and chosen network path; some clients require HTTPS even on private networks.

This desktop-managed profile listens only on loopback. Clients that run on the same computer, such as Claude Code, Codex or Cursor, connect to `http://localhost:6463/api/mcp`, written exactly so: the sign-in names `localhost` and refuses `127.0.0.1`. Claude Desktop connects through the local bridge that the connection wizard sets up. Another computer, a hosted/cloud agent and web connectors such as claude.ai or ChatGPT cannot reach this profile. For LAN/VPN access, use a server installation with a reachable configured origin, for example `http://192.168.1.50`, and allow its application port through the listening address, firewall and routing. Outside that network, the client needs a reachable HTTPS origin such as `https://tickets.example.com`, or another supported network path. Local installation does not automatically provide Internet access.

[Read the MCP network guidance before connecting a remote client](/docs/minddy-mcp#network-access).

## What a local instance can't receive {#inbound-reachability}

A local instance answers on this computer only, at `http://localhost:6463`. Whatever must reach minddy from somewhere else stops there:

- **Integrations.** Code running on this computer, such as your app in development, can call the integration API. A deployed app, a browser on another device or an online service can't. The **New integration** wizard says so on its first step, and the key's usage notes and the generated prompt tell your coding agent.
- **Invitations.** Nobody else can open the instance, so minddy offers no way to invite someone or join a project. The getting-started steps have no **Invite someone** step, the project wizard has no **I want to join a project**, and no screen shows **Share**.
- **The collaboration board and shared links.** A link to a page, database or view would open on this computer only, so minddy offers no new one, and no collaboration board either. What was shared before stays listed in **Project settings** → **Sharing**, where you can open it or turn it off. That tab disappears once nothing is shared. A password reset link also opens on this computer only.

What leaves the instance still works: outgoing webhooks to an address your app exposes, and Numo's connections to online services.

To receive integrations or open the board from other devices, install minddy on a server and set `MINDDY_PUBLIC_APP_URL` to an address they can reach. On a private network or VPN address such as `http://192.168.1.50`, minddy says that only devices connected to it can open its links. Behind a public HTTPS address, such as a reverse proxy in front of the server, these notes disappear. The desktop app doesn't open a tunnel to a local instance.

## Recover a failed launch {#recover}

The server choice screen is built into the desktop app: it opens without an Internet connection, so a local instance can always be chosen or changed offline.

If an installation step fails, the installation screen marks it and says why in plain words when it recognizes the cause: Docker stopped, a full disk, WSL 2 missing on Windows, a port another program uses, an account not allowed to use Docker on Linux, a Docker too old, or an image that could not be downloaded. Otherwise it says that local minddy could not start, and **View log** opens the details. If you cancel or refuse a system window, the screen reads **Installation not finished** and nothing is lost: **Try again** asks once more. A failed tool step also offers **Install manually**, which opens that tool's download page. Fix the cause, for example by accepting Docker Desktop's prompts or freeing disk space, then click **Try again**. The installation resumes: tools already installed and images already downloaded are not fetched again. **Back** returns to the requirements. **Cancel** under the steps stops a running installation, and so does leaving this screen; closing the window only hides it.

If the instance does not start, the app shows **minddy could not start** with the cause and, when it has one, the button that fixes it, such as **Start Docker**, or **Try again**. Under a failed installation step and on this screen, **View log** opens the instance’s logs folder, with what each command printed. **Other options** leads to the server choice, for example to use minddy Cloud meanwhile. To report the problem, choose **Local Instance** › **Export Diagnostic…** and attach the file.

Closing a window leaves the desktop application running; use the application's Quit command to stop it and the local instance. The window then shows **Closing minddy** and closes by itself once the instance has stopped. For a clone you prepared, `pnpm self-host:local` is a terminal troubleshooting fallback. Stop it with Ctrl+C before returning control to the app; the app refuses to claim another process. Quitting the app normally stops Supabase too. The `--keep-backend` option deliberately changes that behavior. Never use `supabase db reset --local` as recovery: it destroys evaluation data. Verify a new account, project, issue and attachment before relying on the instance.
