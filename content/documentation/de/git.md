---
{
  "id": "git",
  "locale": "de",
  "title": "Git-Repositories und Issue-Synchronisierung",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "Issue",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Verbinde ein persönliches Git-Konto mit minddy, lass den Projekteigentümer ein Repository verknüpfen und synchronisiere dessen Issues mit dem Git-Anbieter.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 11,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop"
    ],
    "evidence": [
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: de labels aligned on the corrected catalog and the Ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1337 passages written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1091 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Git verbinden und ein Repository verknüpfen",
    "Forge-Issues synchronisieren"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/de/git-connection-flow.svg",
      "alt": "Die Verbindung des persönlichen Kontos und die Verknüpfung eines Projekt-Repositories sind getrennte Schritte.",
      "caption": "Autorisiere zuerst das Konto und verknüpfe dann als Projektinhaber ein Repository.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Konto verbinden, dann Repository verknüpfen",
        "items": [
          {
            "title": "Persönliches Git-Konto",
            "detail": "Autorisiere GitHub oder GitLab für die benötigten Repositories."
          },
          {
            "title": "Projektinhaber",
            "detail": "Wähle in den Git-Einstellungen des Projekts ein verfügbares Repository."
          },
          {
            "title": "Verknüpftes Repository",
            "detail": "Aurora → aurora/web. Die Synchronisierung von Issues ist eine separate Entscheidung."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/de/forge-issue-sync-mapping.svg",
      "alt": "GitHub-Synchronisierung mit Einrichtung, Ereignisprüfung, Import und Statusabgleich.",
      "caption": "GitHub-Ereignisse bewahren neuere Änderungen und verhindern doppelte Zustellungen. GitLab-Zuordnungen sind separat zu prüfen.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "GitHub-Issue-Synchronisierung",
        "items": [
          {
            "title": "Einrichtung durch den Inhaber",
            "detail": "Repository verknüpfen, Issues lesen/schreiben erlauben und Synchronisierung aktivieren."
          },
          {
            "title": "Eingehende Ereignisse",
            "detail": "Zustellungs-IDs deduplizieren; ältere Daten überschreiben keine neueren lokalen Änderungen."
          },
          {
            "title": "Import und Zuordnung",
            "detail": "Importierte Issues landen in der Triage. Titel/Text werden Titel/Beschreibung; Labels liefern Kategorien und erkannte Priorität/Aufwand."
          },
          {
            "title": "Statusabgleich",
            "detail": "Offen/geschlossen wird in beide Richtungen gespiegelt. Bei konkurrierenden Änderungen Zeitstempel vergleichen."
          }
        ],
        "note": "Kommentare behalten die entfernte Identität und werden nicht doppelt angelegt. GitLab-Zuordnungen können abweichen."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/forge-issue-sync-workflow.webp",
      "alt": "Verknüpftes GitHub-Demonstrationsrepository mit deaktivierter Issue-Synchronisierung und aktivierter Sicherheitsanalyse der Pull Requests.",
      "caption": "Das Demonstrationsrepository ist mit GitHub verknüpft. Die Issue-Synchronisierung ist noch ausgeschaltet. Prüfe den Umfang und den vorhandenen Backlog vor der Aktivierung. Diese Aufnahme belegt keinen synchronisierten Import.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

Ein persönliches Git-Konto zu verbinden, Projekt-Repositories zu verknüpfen und Forge-Issues zu synchronisieren sind getrennte Aktionen. Autorisiere zuerst das Konto. Danach wählt der Projekteigentümer die Repositories und kann die Synchronisierung mit den erforderlichen Anbieterrechten aktivieren.

## Git verbinden und ein Repository verknüpfen {#git-accounts-and-repositories}

Verbinde GitHub oder GitLab in den Git-Kontoeinstellungen und schließe die Browserfreigabe ab. Gewähre nur erforderlichen Repository-Zugriff. Kehre bei Desktop danach zur App zurück. Die Kontoverbindung ist projektübergreifend nutzbar, verknüpft aber nicht automatisch alle Repositories.

Der Eigentümer öffnet den Git-Bereich der Projekteinstellungen und wählt **Repository verknüpfen**: Wähle GitHub oder GitLab, dann ein verfügbares Repository, und bestätige mit **Repository verknüpfen**. Prüfe Anbieter, vollständigen Repository-Namen und angezeigtes handelndes Konto. Nur der Eigentümer kann ein Repository verknüpfen oder die Verknüpfung aufheben. Die Verknüpfung ermöglicht Repository-Kontext, die Verfolgung von Pull Requests und Repository-Skills; Issue-Synchronisierung wird separat aktiviert. Ab dann werden Pull Requests auch [auf Sicherheitsrisiken analysiert](/docs/code-work#security-scan); mit **Pull Requests auf Sicherheitsrisiken analysieren** im selben Tab schaltest du das für alle Repositories des Projekts aus.

Ein Projekt kann mehrere Repositories verknüpfen, auch von GitHub und GitLab zugleich. Wähle erneut **Repository verknüpfen**, um ein weiteres hinzuzufügen: Die Auswahl kennzeichnet bereits verknüpfte mit **Verknüpft**. Jedes Repository behält seine eigene Issue-Synchronisierung und seine eigene Schaltfläche **Verknüpfung aufheben**; die anderen bleiben verknüpft, wenn du eines entfernst. **Code-Review** versammelt die Pull Requests aller Repositories, und Numo liest die Skills aus allen.

Der Eigentümer kann ein Repository auch über **Code-Review** verknüpfen: Solange dort kein Pull Request geöffnet ist, öffnet **Repository verknüpfen** dieselben Schritte, beginnend mit der Wahl eines seiner Projekte. Wähle das Projekt, den Anbieter und dann das Repository. Eine erste Verbindung mit GitHub oder GitLab läuft weiterhin über die Autorisierung beim Anbieter und führt zurück in die Git-Einstellungen des Projekts.

Sobald ein Konto verbunden ist, kannst du auch Numo oder einen mit dem [minddy-MCP](/docs/minddy-mcp) verbundenen Agenten bitten, Repositorys mit einem Projekt, das dir gehört, zu verknüpfen oder die Verknüpfung aufzuheben. Sie wählen unter den Repositorys, auf die deine verbundenen Konten Zugriff geben, und können kein Konto für dich verbinden.

![Die Verbindung des persönlichen Kontos und die Verknüpfung eines Projekt-Repositories sind getrennte Schritte.](/documentation/de/git-connection-flow.svg)

### Fehlende Repositories oder abgelaufener Zugriff {#recovery}

Bei leerer Auswahl prüfe Anbieterrechte und Freigabe der Organisation oder des Repositories. Verbinde abgelaufene Konten erneut, statt Token in Tickets einzutragen. Das Entfernen der Verknüpfung verlangt Eigentümerrechte; lies die Bestätigung. Um eine Installation der GitHub-App mit deinem Konto zu verbinden, brauchst du Adminrechte für mindestens eines ihrer Repositories; sonst bitte die Person, die sie installiert hat, sie zu verbinden.

Self-Hosting kann ein konfiguriertes verwaltetes Relay oder betreibereigene Anbieter-Apps nutzen. Relay-Zugriff startet ausdrücklich und macht die Forge nicht lokal. Verfügbarkeit hängt von der Instanzkonfiguration ab. Prüfe Betreiberregeln vor der Freigabe.


## Forge-Issues synchronisieren {#forge-issue-sync}

Öffne als Eigentümer nach der Repository-Verknüpfung den Git-Bereich. Verknüpft das Projekt mehrere Repositories, hat jedes seinen eigenen Schalter. Aktiviere die Synchronisierung mit erforderlichen Schreibrechten. Importierte Forge-Issues landen als Tickets in der Triage. Prüfe den gemeldeten Nachimport sowie Titel, Beschreibung und Status eines bekannten Remote-Issues.

Offen und geschlossen werden in beide Richtungen gespiegelt. Bei GitHub werden Titel und Inhalt zu Titel und Beschreibung; Labels liefern Kategorien sowie erkannte Priorität und Aufwand; der erste verknüpfte Bearbeiter wird verwendet, die Milestone-Frist als Fälligkeit. Kommentare behalten Remote-Autor, Identität, URL und Zeitpunkte. Blockierbeziehungen verlangen beide Tickets im selben importierten Projekt. Anhangs-URLs bleiben erhalten; Dateibytes und GitHub-Projektfelder besitzen keine native Entsprechung.

### Rechte, Konflikte und Abschalten {#forge-issue-sync-recovery}

Die GitHub App braucht Issues-Lese-/Schreibrechte und Abonnements für Issues, Issue comments und Issue dependencies. Bestehende Installationen müssen neue Rechte akzeptieren. Diese Zuordnung garantiert nicht sämtliche GitLab-Felder.

Ältere GitHub-Ereignisse mit Zeitstempel überschreiben keine neueren lokalen Änderungen. Eindeutige Liefer- und Kommentaridentitäten verhindern Duplikateffekte. Vergleiche Zeitstempel sowie Anbieterereignisse und Betreiberlogs bei fehlendem Nachimport. Deaktiviere im selben Eigentümerbereich; prüfe bereits importierte Arbeit separat.

![GitHub-Synchronisierung mit Einrichtung, Ereignisprüfung, Import und Statusabgleich.](/documentation/de/forge-issue-sync-mapping.svg)

![Verknüpftes GitHub-Demonstrationsrepository mit deaktivierter Issue-Synchronisierung und aktivierter Sicherheitsanalyse der Pull Requests.](/documentation/de/forge-issue-sync-workflow.webp)
