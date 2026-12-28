---
{
  "id": "install-locally",
  "locale": "de",
  "title": "Lokale Instanzen",
  "shareHighlights": [
    {
      "text": "Lokale",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Installiere eine private lokale Instanz, die die Desktop-App in Docker betreibt, aktualisiert und sichert, oder öffne einen vorbereiteten Klon.",
  "topic": "Instanz betreiben",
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
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: translated from English revision 36; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 35; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/de.json); agent:claude-code (MIN-1178 lot: translated from English revision 32; see the English fact for sources); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-858 second-instance passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1162 passages on the loopback ports and View log, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1174 loopback sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1166 invitations passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1164 two-factor sentence translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
  ],
  "aliases": [],
  "tags": [
    "Eine lokale Instanz aus der Desktop-App starten"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/de/install-locally-flow.svg",
      "alt": "Diagramm: App installiert und aktualisiert minddy. Loopback-Anwendung: Port 6463. Minimales Supabase und dauerhafte Daten. Beenden stoppt App und Backend.",
      "caption": "Die Desktop-App installiert, startet, aktualisiert und stoppt die lokale Instanz; ihre Daten bleiben in Docker-Volumes.",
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
            "title": "App installiert und aktualisiert minddy"
          },
          {
            "title": "Loopback-Anwendung: Port 6463"
          },
          {
            "title": "Minimales Supabase und dauerhafte Daten"
          },
          {
            "title": "Beenden stoppt App und Backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/de/install-locally-wizard.webp",
      "alt": "Öffentlicher Installationsassistent mit ausgewähltem Profil für diesen Computer.",
      "caption": "Wähle die persönliche Installation, wenn die Desktop-App die lokalen Dienste verwalten soll.",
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

## minddy auf diesem Computer installieren {#install-locally}

Eine lokale Instanz betreibt minddy in Docker auf einem einzigen Computer, mit eigener Datenbank, zur Erprobung oder für den persönlichen Gebrauch. Ihre Daten bleiben auf diesem Computer. Die Desktop-App installiert sie, startet und stoppt sie, aktualisiert sie und sichert sie: Du installierst kein Werkzeug von Hand und tippst keinen Docker-Befehl. Sie braucht Docker und die Supabase CLI, die die App installiert oder aktualisiert, wenn sie fehlen oder zu alt sind. Plane mindestens 4 GB freien RAM, zwei CPU-Kerne und 10 GB freien SSD-Speicher ein; empfohlen sind 8 GB, vier Kerne und 20 GB. Installiere zuerst die signierte Desktop-App von der Download-Seite. Windows nutzt den Microsoft Store; macOS und Linux nutzen ihre Plattform-Downloads.

1. Öffne die Desktop-App. Sie startet mit minddy Cloud: Beim ersten Start öffnet sich dessen Bildschirm **Anmelden oder registrieren**. Klicke unten auf diesem Bildschirm auf **minddy selbst hosten**. Bist du angemeldet, öffnest du denselben Bildschirm mit **Connect to a Server…** im nativen Menü minddy (das native Menü ist englisch; unter Windows und Linux blendet Alt die Menüleiste ein) oder über **Kontoeinstellungen** → **Einstellungen** → **Desktop-App** → **Verbundener Server** → **Ändern…**.
2. Wähle in **minddy selbst hosten** die Option **Auf diesem Computer installieren**.
3. Unter **Voraussetzungen** prüft die App die Supabase CLI und Docker. Ein fehlendes Werkzeug zeigt **Nicht gefunden, wird installiert**. Eine Supabase CLI in einer anderen Version als 2.115.0 zeigt **Version … gefunden, wird aktualisiert**. Eine Docker Engine älter als 27.0.0 zeigt **Version … gefunden, 27.0.0 oder neuer erforderlich**, und der Hinweis unter der Liste sagt, dass das Update Docker neu startet und deine anderen Container stoppen, bis es wieder läuft; **Installieren** aktualisiert es dann. Ein installiertes, aber gestopptes Docker zeigt **Installiert, läuft aber nicht, wird gestartet**, eines, das noch startet, zeigt **Installiert, antwortet aber noch nicht, minddy wartet darauf**. Ein bereits installiertes Docker wird nie erneut installiert. Unter Linux zeigt ein Docker, das dein Konto noch nicht nutzen darf, **Dein Konto kann es noch nicht nutzen, erhält Zugriff**. Du musst vorher nichts installieren: **Installieren** übernimmt das. **Erneut prüfen** wiederholt die Prüfung. Muss Docker installiert oder aktualisiert werden, nennt **Was dein Computer dich fragen wird** unter der Liste die Fenster, die auf deine Antwort warten werden.
4. Klicke auf **Installieren**. Es gibt keinen Ordner zu wählen und keine E-Mail-Adresse anzugeben: Ein Hinweis erklärt, dass minddy dein Konto auf diesem Computer erstellt und dich selbst anmeldet.
5. Lass das Fenster offen, während die vier Phasen laufen. Die laufende Phase zeigt ihre Schritte. **Docker vorbereiten** lädt Docker herunter, installiert, aktualisiert oder startet es, je nachdem, was dieser Computer braucht, und zeigt sofort ein Häkchen, wenn Docker bereit ist. **minddy herunterladen** mit der Versionsnummer lädt das Server-Image von minddy in der Version, mit der die App gebaut wurde. Die App kennt dieses Image an seinem Digest, daher akzeptiert Docker kein anderes. **Datenbank vorbereiten** installiert die Supabase CLI, falls sie fehlt, lädt die Datenbank herunter, macht dein lokales Konto zum Administrator der Instanz, startet Supabase in Docker und wendet die Migrationen und die Storage-Konfiguration der Version an. **minddy öffnen** startet den Server und seinen Scheduler, wartet, bis der Server antwortet, und erstellt dein Konto auf der Instanz. Ein laufender Schritt zeigt die vergangene Zeit, ein Download die bereits empfangene Menge. Nach einer Minute ohne Neuigkeit sagt der Schritt, dass er noch läuft. **Du bist dran** heißt, dass ein Systemfenster auf deine Antwort wartet; siehst du es nicht, schau hinter deinen anderen Fenstern nach. Die erste Installation kann einige Minuten dauern, während Docker die Images herunterlädt.
6. Sobald minddy läuft, öffnet die App es, bereits mit deinem lokalen Konto angemeldet.

Die Instanz liegt im Ordner `instances/default` des Benutzerdatenordners der App: ihre Einstellungen (`.env.local`), ihre Supabase-Konfiguration, ihre Protokolle und ihre Sicherungen. Datenbank und Dateien liegen in Docker-Volumes, die nach dem eigenen Supabase-Projekt der Instanz benannt sind (`minddy_desktop_` gefolgt von acht Zeichen); ein Supabase-Projekt, das du auf demselben Computer entwickelst, wird daher nie berührt. Der Server antwortet auf Port 6463. Supabase nimmt die Ports 54321 und 54322 oder das nächste freie Paar (54421 und 54422 und so weiter), wenn ein anderes Programm sie belegt; die App merkt sich die gewählten Ports und behält sie. Die Schlüssel, die die Daten öffnen, etwa der Wurzelschlüssel der Verschlüsselung, liegen außerdem verschlüsselt im Schlüsselbund des Systems, sodass eine Neuinstallation sie wiederfindet.

Das lokale Konto ist ein gewöhnliches Konto, benannt nach deinem Benutzerkonto auf dem Computer, mit der Adresse `owner@local.minddy.app`. Es verwaltet die Instanz, und Einstellungen sowie Projekteigentum funktionieren wie gewohnt. Die App erzeugt sein Passwort und bewahrt es verschlüsselt im Schlüsselbund des Systems auf: Du gibst es nie ein, und die Seite erhält nur eine Sitzung. Immer wenn das Fenster diese Instanz zeigt, meldet die App das Konto selbst an, hinter einem kurzen Bildschirm **Dein minddy wird geöffnet…**. Installierst du nach einer Deinstallation, die die Daten behalten hat, erneut, übernimmt die App diese Daten, findet dasselbe Konto wieder und gibt ihm ein neues Passwort. Das gilt nur für eine Instanz, die die App installiert hat: Ein Ordner, den du mit **Bestehende Installation verwenden** › **Auf diesem Computer** öffnest, behält seine eigenen Konten und die gewohnte Anmeldung, und entfernte Server verwenden immer die gewohnte Anmeldung. Die App schreibt außerdem `MINDDY_CONFIG_OVERRIDES=1` in die Datei `.env.local` der Instanz, sodass der Tab **Variablen** des Admin-Dashboards die Variablen der Instanz bearbeitet; siehe [die Variablen der Instanz bearbeiten](/docs/instance-administration#instance-variables).

Die App schreibt dort außerdem `MINDDY_LOCAL_OWNER_ADMIN=1`, sodass das lokale Konto das Admin-Dashboard ohne Zwei-Faktor-Authentifizierung öffnet. Der Bereich Sicherheit bietet auf dieser Instanz keine Zwei-Faktor-Authentifizierung an. Siehe [die Administrationskonsole](/docs/instance-administration#instance-administration). Um dich von einem Browser auf demselben Computer an dieser Instanz anzumelden, gib dem Konto mit **Mein Passwort festlegen** in deinen Sicherheitseinstellungen ein Passwort; die App meldet sich danach mit diesem Passwort an.

**Abmelden** lässt diese Instanz auf **Du bist abgemeldet**, und die App meldet dich nicht mehr von selbst an, bis du auf **Als … anmelden** mit deinem Namen klickst oder die App neu startest. Weder Adresse noch Passwort werden abgefragt, und Registrierungen sind geschlossen: Die Instanz hat ein einziges Konto, deines. **Server wechseln** öffnet **minddy selbst hosten**, wo die Karte **minddy Cloud** zu Cloud zurückführt; von Cloud aus startet **Lokales minddy öffnen** in **minddy selbst hosten** diese Instanz wieder und meldet dich an. Antwortet die App nicht innerhalb von 30 Sekunden, bietet **minddy konnte dich nicht anmelden** die Schaltflächen **Erneut versuchen** und **Protokoll anzeigen** an; Letztere öffnet den Protokollordner der Instanz. Zu Cloud wechselst du auch mit **minddy Cloud verwenden** unter **Kontoeinstellungen** → **Einstellungen** → **Desktop-App**.

Die Supabase CLI wird ohne Administratorrechte in einen Ordner `toolchain` im Benutzerdatenordner der App installiert. Sie stammt aus dem GitHub-Release der Supabase CLI selbst, geprüft gegen den SHA-256-Digest, den die App mitbringt, und ersetzt keine Supabase CLI, die schon auf dem System ist: Die App setzt sie nur für ihre eigenen Prozesse an den Anfang von `PATH`.

Docker läuft über die Bestätigung deines Systems. Unter macOS und Windows lädt die App Docker Desktop herunter, prüft, dass Docker Inc es signiert hat, installiert es und startet es im Hintergrund. Die Installation von Docker Desktop akzeptiert das Docker Subscription Service Agreement, wie der Hinweis unter den Voraussetzungen sagt; Docker Desktop fragt deshalb nicht noch einmal danach. Beim ersten Start kann es trotzdem eigene Fragen stellen. macOS fragt nach einem Administratorpasswort in einem Fenster mit dem Text „minddy benötigt dein Passwort, um Docker zu installieren.“; Windows fragt über die Benutzerkontensteuerung. Ein zu altes Docker Desktop wird auf dieselbe Weise aktualisiert: Es stoppt, wird ersetzt und startet wieder. Unter Linux installiert oder aktualisiert eine einzige Abfrage des Systempassworts Docker Engine mit Dockers offiziellem Skript `get.docker.com`, startet den Docker-Dienst und fügt dich der Gruppe `docker` hinzu. Melde dich ab und wieder an, damit dein Konto Docker nutzen kann, und klicke dann auf **Erneut versuchen**. Ist Docker Desktop für Linux installiert, startet die App es ohne diese Abfrage.

Braucht die App Docker und findet es gestoppt, startet sie es im Hintergrund und wartet darauf. Auf ein Docker, das bereits startet, wartet sie nur. Docker Desktop öffnet sein Dashboard nicht: Die App schaltet seine Einstellung zum Öffnen des Dashboards beim Start aus, sofern du sie nicht selbst geändert hast, und öffnet Docker Desktop nie ein zweites Mal, solange es läuft. Das Laufzeitprotokoll der App, das **Export Diagnostic…** enthält, hält fest, was Docker geantwortet und was die App getan hat. Beenden der App stoppt minddy und seinen Supabase-Stack, lässt Docker aber für deine anderen Programme laufen. Solange die App läuft, startet Docker die Container von minddy nach einem Absturz oder nach einem Neustart von Docker selbst neu.

Wie eine manuelle Installation verschlüsselt die neue Instanz Arbeitsbereichsinhalte standardmäßig. Siehe [Verschlüsselung des Arbeitsbereichs](/de/dokumentation/workspace-encryption#workspace-encryption).

Die neue Instanz hat keine gemeinsame KI. Füge deinen eigenen Anbieterschlüssel unter **Kontoeinstellungen** → **KI** hinzu, oder füge im Tab **KI** des Admin-Dashboards unter **Anbieter** einen Anbieter hinzu, um ihn mit allen Konten dieser Instanz zu teilen ([eine Instanz-KI teilen](/docs/instance-configuration#instance-ai)). Nach deinem Profil beginnen die ersten Schritte mit **Richte deine Instanz ein**, wo **Einrichten** neben KI einen solchen Anbieter hinzufügt, ohne sie zu verlassen ([die Instanz in den ersten Schritten einrichten](/de/dokumentation/instance-administration#instance-setup)).

![Diagramm: App installiert und aktualisiert minddy. Loopback-Anwendung: Port 6463. Minimales Supabase und dauerhafte Daten. Beenden stoppt App und Backend.](/documentation/de/install-locally-flow.svg)

## Updates einer lokalen Instanz {#local-updates}

Jede Version der Desktop-App bringt die minddy-Version mit, die sie installiert. Läuft eine Instanz mit einer älteren Version als der, die die App mitbringt, fragt die App vor dem Start auf einem Bildschirm, der beide Versionen nennt:

- **Aktualisieren** installiert die neue Version und öffnet dann deine Instanz.
- **Später** startet die Instanz mit ihrer aktuellen Version. Die App fragt beim nächsten Öffnen erneut.
- **Diese Version überspringen** startet die Instanz ebenfalls mit ihrer aktuellen Version. Die App fragt erneut, wenn sie eine neuere Version mitbringt.

Eine Instanz, die du auf ihrer Version lässt, funktioniert wie bisher. Um sie später zu aktualisieren, wähle **Local Instance** › **Update to minddy**, gefolgt von der Versionsnummer, im nativen Menü minddy.

Das Update läuft hinter einem Bildschirm **Deine Instanz wird aktualisiert** mit seinen Schritten:

1. **Deine Daten sichern** schreibt ein Sicherungsarchiv von Datenbank und Dateien in den Ordner `backups` der Instanz. Schlägt die Sicherung fehl, passiert sonst nichts: Die Instanz läuft weiter mit der vorherigen Version.
2. **minddy herunterladen**, gefolgt von der neuen Versionsnummer, lädt das neue Server-Image.
3. **Datenbank aktualisieren** wendet die Migrationen der neuen Version an. Die PostgreSQL-Hauptversion einer bestehenden Instanz ändert sich bei einem Update nie.
4. **minddy starten** startet den neuen Server, und **Prüfen, ob minddy antwortet** wartet auf seine Zustandsprüfung.

Antwortet die neue Version nicht, startet die App wieder die vorherige und sagt es dir: Deine Daten wurden vor dem Update gesichert, und Migrationen bleiben mit der vorherigen Version kompatibel. Beim nächsten Start fragt dich die App erneut.

Eine Instanz, die eine frühere Version der App in einem Ordner deiner Wahl installiert hat, wird bei ihrem ersten Start mit dieser Version übernommen: Die App kopiert ihre Einstellungen nach `instances/default` und behält ihr Supabase-Projekt, ihre Ports und ihre Schlüssel, sodass ihre Daten bleiben, wo sie sind. Dieser erste Start durchläuft die Update-Schritte oben, Sicherung inklusive, ohne zu fragen: Die App hat kein Image der früheren Version, mit dem sie weiterlaufen könnte. Der Ordner bleibt, wie er war; sobald die Instanz läuft, kannst du ihn löschen.

Solange die Instanz läuft, prüft die App jede Minute, ob minddy antwortet. Nach zwei Prüfungen ohne Antwort startet sie den Server neu und wartet vor jedem Versuch etwas länger, bis zu fünfmal hintereinander. Danach lässt sie die Instanz, wie sie ist, bis du sie neu startest.

## Das Menü Local Instance {#local-instance-menu}

Solange die Desktop-App eine Instanz zeigt, die sie installiert hat, enthält das native Menü minddy das Untermenü **Local Instance**. Seine Beschriftungen sind englisch.

- **Update to minddy**, gefolgt von einer Versionsnummer, erscheint, solange ein Update der Instanz aussteht. Nach einer Bestätigung startet es das [Update](#local-updates).
- **Restart** stoppt die Instanz und startet sie wieder.
- **Back Up Now** schreibt ein Sicherungsarchiv in den Ordner `backups` der Instanz, im selben Format wie die Sicherungen einer Serverinstallation; siehe [Sicherung und Wiederherstellung](/docs/backups-and-restoration#minddyctl). **Show Backups** öffnet diesen Ordner.
- **Restore a Backup…** ersetzt die Daten der Instanz nach einer Bestätigung durch ein Archiv. Ein Archiv aus einer anderen minddy-Installation fragt zusätzlich nach der Passphrasen-Datei dieses Servers, `backup.passphrase`. Die aktuellen Daten werden nicht gelöscht: Sie bleiben in ihren Docker-Volumes neben den wiederhergestellten. Schlägt die Wiederherstellung fehl, startet die Instanz wieder mit ihren aktuellen Daten. Steht ein Update der Instanz aus, installiert die Wiederherstellung es mit, und die Bestätigung weist darauf hin.
- **Export Diagnostic…** speichert eine Textdatei mit dem Zustand der Instanz, der Docker-Version, ihren Containern und ihren jüngsten Protokollen, ohne Schlüssel und Passwörter. Hänge sie an, wenn du ein Problem meldest.
- **Uninstall…** stoppt die Instanz und löscht ihre Container und die heruntergeladenen Images. **Löschen, Daten behalten** behält Datenbank, Dateien und Schlüssel, sodass eine spätere Installation sie übernimmt. **Alles löschen** löscht außerdem Datenbank, Dateien und Sicherungen auf diesem Computer und lässt sich nicht rückgängig machen. In beiden Fällen bleiben Docker und die Supabase CLI installiert. Du kannst auch mit **Lokale Instanz löschen** beginnen, unter **Kontoeinstellungen** → **Einstellungen** → **Desktop-App** oder unter den Auswahlmöglichkeiten von **minddy selbst hosten**. Kann Docker nicht alles löschen, sagt die App das und behält die Instanz, damit du es erneut versuchen kannst.

## Einen vorbereiteten Klon verwenden {#launch}

Bereite den Klon selbst vor, wenn du die Version wählen oder den Checkout vor dem Start prüfen möchtest. Nutze einen eigenen Klon und wähle darin die zu erprobende Version, bevor du Abhängigkeiten installierst.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

Neue lokale Installationen verschlüsseln Inhalte des Arbeitsbereichs standardmäßig. Um eine ausdrückliche Wahl festzuhalten, führe im Klon `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (oder `--encryption disabled`) aus, bevor du ihn in der App öffnest; spätere Starts behalten die gespeicherte Wahl bei.

Öffne den Schritt **minddy selbst hosten** wie im ersten Schritt oben, wähle **Bestehende Installation verwenden**, dann **Auf diesem Computer**, und wähle den Stammordner des Klons. Die App startet `self-host:local --no-open`, bereitet minimales Supabase vor, führt Migrationen und Storage-Konfiguration aus, erstellt bei Bedarf den Build und wartet auf `/api/health`, bevor sie die Registrierung öffnet. Sie lauscht ausschließlich auf Loopback-Port 6463, merkt sich den Ordner und steuert Start und Beenden beider Dienste. Die öffentliche Installationsanleitung beschreibt dieselbe persönliche Installation.

Läuft das lokale Supabase bei einem Start noch mit ausgeschalteter Zwei-Faktor-Authentifizierung, obwohl die Konfiguration des Klons sie einschaltet, etwa nach einem Update von einer älteren Version, startet minddy Supabase einmal neu, damit die Einstellung greift. Deine Daten bleiben erhalten.

Jede Installation hat ihre eigenen Supabase-Schlüssel. Der erste Start erzeugt ein JWT-Secret, die damit signierten Schlüssel `anon` und `service_role` sowie die Schlüssel `sb_publishable_` und `sb_secret_` und schreibt sie in die `.env.local` des Klons, aus der die Supabase CLI sie liest. Supabase läuft im Docker-Netzwerk `minddy_local`, und seine Ports werden nur auf `127.0.0.1` veröffentlicht: Die API auf Port 54321 und PostgreSQL auf Port 54322 antworten diesem Computer, nicht deinem Netzwerk. Docker Desktop ignoriert die Loopback-Einstellung des Netzwerks selbst, deshalb gibt minddy jedem Port diese Adresse, wenn die Supabase CLI die Container erstellt. Veröffentlicht Docker trotzdem einen Port über diesen Computer hinaus, stoppt minddy Supabase und sagt, warum, statt die Datenbank in deinem Netzwerk zu lassen. Die Datenbank behält das Passwort der Supabase CLI, `postgres`, das die CLI nicht ändern lässt; Programme auf diesem Computer erreichen sie also weiterhin. Eine Instanz, die eine frühere Version gestartet hat, lief mit den öffentlichen Schlüsseln der Supabase CLI auf allen Netzwerkschnittstellen. Der erste Start mit dieser Version gibt ihr eigene Schlüssel und startet Supabase einmal neu; deine Daten bleiben erhalten. Bei einer Instanz, die sie installiert hat, erledigt die Desktop-App das beim nächsten Start, auch wenn der Klon älter ist, und zeigt eine Benachrichtigung. An der Instanz angemeldete Konten müssen sich neu anmelden, außer dem eigenen Konto der App, das sich selbst anmeldet.

![Öffentlicher Installationsassistent mit ausgewähltem Profil für diesen Computer.](/documentation/de/install-locally-wizard.webp)

## Eine zweite Instanz neben der ersten betreiben {#second-instance}

Um eine Version oder einen Branch auszuprobieren, ohne deine tägliche Instanz anzufassen, starte aus einem vorbereiteten Klon eine zweite und gib ihr einen Namen:

```bash
pnpm self-host:local -- --instance test
```

Sie bekommt ein eigenes Supabase-Projekt (`minddy-test`), also eigene Konten und Daten, und eigene Ports, die beim ersten Start gewählt und danach beibehalten werden. Das Terminal zeigt ihre Adresse, etwa `http://localhost:6481`; `--port` ändert sie. Ihre Einstellungen und ihre `.env.local` liegen im Ordner `.minddy/instances/test/` des Klons; `supabase/config.toml` und `.env.local` des Klons bleiben unverändert. Die Instanz, die die Desktop-App betreibt, läuft daneben weiter.

Strg+C stoppt die Instanz und ihr Supabase; die Daten bleiben für den nächsten Start erhalten. Hast du sie mit `--keep-backend` gestartet, stoppt `pnpm self-host:local -- --instance test --stop` ihr Supabase. Um die Instanz mit ihren Konten, Daten und ihrem Ordner zu löschen, führe `pnpm self-host:local -- --instance test --destroy` aus und gib zur Bestätigung ihren Namen ein.

## Geplante Aufgaben einer lokalen Instanz {#scheduled-work}

Eine lokale Instanz führt ihre geplanten Aufgaben nur aus, solange minddy auf diesem Computer läuft: Routinen, Numos Hintergrundarbeit, das Neuschreiben von Seiten, Smart Fill, die automatische Zuweisung, den Suchindex und das Aufräumen verwaister Dateien. Schläft der Computer, ist er aus oder beendest du die Desktop-App, läuft nichts. Startet minddy wieder, läuft jede Aufgabe, die ihren Zeitpunkt verpasst hat, einmal: Das nächtliche Aufräumen, verpasst bei ausgeschaltetem Computer, läuft beim Start, und eine um 9:00 verpasste Routine läuft sofort und ist in ihren Ausführungen als verspätet markiert. Verpasste Termine werden nie einzeln nachgespielt. Auf einer Instanz, die die App installiert hat, startet und stoppt ein Scheduler-Container mit dem Server; `pnpm self-host:local` tut dasselbe für einen Klon. Beide nutzen das `CRON_SECRET` aus `.env.local`. **Geplante Aufgaben** im Tab **Instanz** der Admin-Konsole zeigt die letzte und nächste Ausführung jeder Aufgabe. Für Routinen, die zu einer festen Zeit laufen müssen, nutze eine Instanz auf einem Server, der eingeschaltet bleibt.

## MCP-Verfügbarkeit und Netzwerkzugriff {#mcp-network-access}

MCP ist in selbst gehostetem minddy enthalten und startet mit der Anwendung. Es funktioniert sofort unter `/api/mcp` an der mit `MINDDY_PUBLIC_APP_URL` konfigurierten Instanzadresse. OAuth-Erkennung und dynamische Client-Registrierung sind enthalten: Ein separater MCP-Server, eine eigene OAuth-Anwendung oder ein minddy-Cloud-Proxy ist nicht erforderlich. Verbinde deinen MCP-Client mit dem Endpunkt deiner Instanz, melde dich an und erteile den Zugriff im Browser.

Die Verfügbarkeit des Dienstes garantiert keine Erreichbarkeit im Netzwerk. Sowohl der MCP-Client als auch der Browser für die Autorisierung müssen die bekannt gegebenen MCP- und OAuth-URLs erreichen können. Wenn du `OAUTH_ISSUER` ausdrücklich überschreibst, muss auch diese Adresse erreichbar sein. Der Client muss die Verbindung, den OAuth-Ablauf und den gewählten Netzwerkweg unterstützen; manche Clients verlangen auch in privaten Netzwerken HTTPS.

Dieses von der Desktop-App verwaltete Profil bindet nur an die Loopback-Schnittstelle. Clients, die auf demselben Computer laufen, etwa Claude Code, Codex oder Cursor, verbinden sich mit `http://localhost:6463/api/mcp`, genau so geschrieben: Die Anmeldung nennt `localhost` und lehnt `127.0.0.1` ab. Claude Desktop verbindet sich über die lokale Brücke, die der Verbindungsassistent einrichtet. Ein anderer Computer, ein gehosteter Cloud-Agent und Web-Connectors wie claude.ai oder ChatGPT erreichen dieses Profil nicht. Nutze für LAN/VPN-Zugriff eine Serverinstallation mit erreichbarer konfigurierter Adresse, etwa `http://192.168.1.50`, und erlaube den Anwendungsport über Bindungsadresse, Firewall und Routing. Außerhalb dieses Netzwerks benötigt der Client eine erreichbare HTTPS-Adresse wie `https://tickets.example.com` oder einen anderen unterstützten Netzwerkweg. Eine lokale Installation ermöglicht nicht automatisch den Zugriff aus dem Internet.

[Lies die Hinweise zum MCP-Netzwerkzugriff, bevor du einen entfernten Client verbindest](/docs/minddy-mcp#network-access).

## Was eine lokale Instanz nicht empfangen kann {#inbound-reachability}

Eine lokale Instanz antwortet nur auf diesem Computer, unter `http://localhost:6463`. Alles, was minddy von woanders erreichen muss, endet dort:

- **Integrationen.** Code, der auf diesem Computer läuft, etwa deine App in der Entwicklung, kann die Integrations-API aufrufen. Eine bereitgestellte App, ein Browser auf einem anderen Gerät oder ein Onlinedienst kann es nicht. Der Assistent **Neue Integration** sagt das gleich im ersten Schritt, und die Nutzungshinweise des Schlüssels sowie der erzeugte Prompt sagen es deinem Coding-Agent.
- **Einladungen.** Niemand sonst kann die Instanz öffnen, deshalb bietet minddy weder Einladungen noch den Beitritt zu einem Projekt an. Die ersten Schritte haben keinen Schritt **Jemanden einladen**, der Projekt-Assistent zeigt kein **Ich möchte einem Projekt beitreten**, und kein Bildschirm zeigt **Teilen**.
- **Das Kollaborations-Board und geteilte Links.** Ein Link zu einer Seite, Datenbank oder Ansicht würde sich nur auf diesem Computer öffnen, deshalb bietet minddy keine neuen an und auch kein Kollaborations-Board. Was schon geteilt war, bleibt unter **Projekteinstellungen** → **Teilen** aufgeführt, wo du es öffnen oder ausschalten kannst. Dieser Tab verschwindet, sobald nichts mehr geteilt ist. Auch ein Link zum Zurücksetzen des Passworts öffnet sich nur auf diesem Computer.

Was die Instanz verlässt, funktioniert weiterhin: ausgehende Webhooks an eine Adresse, die deine App bereitstellt, und die Verbindungen von Numo zu Onlinediensten.

Um Integrationen zu empfangen oder das Board auf anderen Geräten zu öffnen, installiere minddy auf einem Server und setze `MINDDY_PUBLIC_APP_URL` auf eine Adresse, die sie erreichen. Bei einer Adresse in einem privaten Netzwerk oder VPN wie `http://192.168.1.50` weist minddy darauf hin, dass nur damit verbundene Geräte seine Links öffnen können. Hinter einer öffentlichen HTTPS-Adresse, etwa einem Reverse Proxy vor dem Server, verschwinden diese Hinweise. Die Desktop-App öffnet keinen Tunnel zu einer lokalen Instanz.

## Fehler beheben {#recover}

Der Bildschirm zur Serverauswahl ist in die Desktop-App eingebaut: Er öffnet sich ohne Internetverbindung, sodass eine lokale Instanz immer offline gewählt oder gewechselt werden kann.

Schlägt ein Installationsschritt fehl, markiert ihn der Installationsbildschirm und nennt den Grund in einfachen Worten, wenn er ihn erkennt: Docker gestoppt, volle Festplatte, fehlendes WSL 2 unter Windows, ein Port, den ein anderes Programm nutzt, ein Konto, das Docker unter Linux nicht nutzen darf, ein zu altes Docker oder ein Image, das sich nicht herunterladen ließ. Andernfalls meldet er, dass das lokale minddy nicht starten konnte, und **Protokoll anzeigen** öffnet die Details. Brichst du ein Systemfenster ab oder lehnst es ab, steht dort **Installation nicht abgeschlossen**, und nichts geht verloren: **Erneut versuchen** fragt noch einmal. Ein fehlgeschlagener Werkzeugschritt bietet außerdem **Manuell installieren** an, das die Download-Seite dieses Werkzeugs öffnet. Behebe die Ursache, etwa indem du die Abfragen von Docker Desktop akzeptierst oder Speicherplatz freigibst, und klicke dann auf **Erneut versuchen**. Die Installation setzt fort: Bereits installierte Werkzeuge und bereits heruntergeladene Images werden nicht erneut geholt. **Zurück** führt zu den Voraussetzungen. **Abbrechen** unter den Schritten stoppt eine laufende Installation, ebenso das Verlassen dieses Bildschirms; das Schließen des Fensters blendet es nur aus.

Startet die Instanz nicht, zeigt die App **minddy konnte nicht starten** mit der Ursache und, wenn es einen gibt, der Schaltfläche, die sie behebt, etwa **Docker starten**, oder **Erneut versuchen**. Unter einem fehlgeschlagenen Installationsschritt und auf diesem Bildschirm öffnet **Protokoll anzeigen** den Protokollordner der Instanz mit der Ausgabe jedes Befehls. **Andere Optionen** führt zur Serverauswahl, etwa um in der Zwischenzeit minddy Cloud zu nutzen. Um das Problem zu melden, wähle **Local Instance** › **Export Diagnostic…** und hänge die Datei an.

Wenn du ein Fenster schließt, läuft die Desktop-App weiter; verwende den Befehl zum Beenden der Anwendung, um auch die lokale Instanz zu stoppen. Das Fenster zeigt dann **minddy wird beendet** und schließt sich von selbst, sobald die Instanz gestoppt ist. Für einen Klon, den du vorbereitet hast, ist `pnpm self-host:local` eine Diagnosealternative im Terminal. Beende sie mit Strg+C, bevor die App übernimmt; sie beansprucht keinen fremden Prozess. Beim Beenden der App stoppt normalerweise auch Supabase. `--keep-backend` ändert dies ausdrücklich. Verwende `supabase db reset --local` niemals zur Wiederherstellung: Es löscht Erprobungsdaten. Prüfe neues Konto, Projekt, Ticket und Anhang, bevor du dich auf die Instanz verlässt.
