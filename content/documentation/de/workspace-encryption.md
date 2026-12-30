---
{
  "id": "workspace-encryption",
  "locale": "de",
  "title": "Arbeitsbereichsverschlüsselung",
  "shareHighlights": [
    {
      "text": "Arbeitsbereichsverschlüsselung",
      "tone": "sage",
      "icon": "lock"
    }
  ],
  "summary": "Wähle die Verschlüsselung ruhender Daten für eine selbst gehostete minddy-Instanz, behandle bestehende Daten und bewahre die Schlüssel zur Wiederherstellung der Inhalte auf.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H10"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 10,
  "sourceRevision": 10,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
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
      "scripts/self-hosting-encryption.mjs",
      "lib/server/encryption/data-policy.json",
      "desktop/src/local-installer.ts"
    ]
  },
  "review": {
    "revision": 10,
    "fact": "agent:claude-code (MIN-1277: project secrets are encrypted whatever the setting, checked against lib/server/project-secret-content.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the local paragraph now distinguishes the desktop app's built-in installer, which keeps the default, from a clone you prepare yourself; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "encryption-and-data-boundaries",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Arbeitsbereich verschlüsseln und Schlüssel erhalten"
  ],
  "figures": [
    {
      "id": "workspace-encryption-flow",
      "kind": "diagram",
      "src": "/documentation/de/workspace-encryption-flow.svg",
      "alt": "Diagramm: Eigener Wurzelschlüssel außerhalb PostgreSQL. Umschlossene Projekt-, Nutzer-, Systemschlüssel. Autorisierte Serverentschlüsselung. Restore: Datenbank + Storage + passende Schlüssel.",
      "caption": "Bewahre die zu den gesicherten Daten passenden Schlüssel auf, damit die wiederhergestellte Instanz ihre Inhalte entschlüsseln kann.",
      "revision": 10,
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
            "title": "Eigener Wurzelschlüssel außerhalb PostgreSQL"
          },
          {
            "title": "Umschlossene Projekt-, Nutzer-, Systemschlüssel"
          },
          {
            "title": "Autorisierte Serverentschlüsselung"
          },
          {
            "title": "Restore: Datenbank + Storage + passende Schlüssel"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "workspace-encryption-flow"
  ]
}
---

## Arbeitsbereich verschlüsseln und Schlüssel erhalten {#workspace-encryption}

Die hier beschriebenen `--encryption`-Optionen für Installationsprogramm und Bootstrap werden mit den Werkzeugen dieser Version ausgeliefert. Installationsprogramm und Bootstrap von v0.11.0 akzeptieren sie nicht. Dessen Anwendungslaufzeit erkennt `MINDDY_CONTENT_ENCRYPTION_ENABLED`; der Referenz-Compose-Dienst lädt die geschützte Datei über `env_file`. Nach einer ausdrücklichen Änderung des Schalters musst du daher den Anwendungsdienst mit derselben Umgebung neu erstellen und Schema sowie tatsächliches Verhalten prüfen. Ein erzeugter `MINDDY_DATA_ROOT_KEY` beweist keine Verschlüsselung der Workspace-Inhalte. Verwende zusammengehörige, für die gewählte Version ausdrücklich geprüfte Werkzeuge und Konfiguration, bevor du Benutzer zulässt oder eine bestehende Instanz änderst.

Neue lokale und Serverinstallationen aktivieren Inhaltsverschlüsselung standardmäßig und erzeugen einen eigenen `MINDDY_DATA_ROOT_KEY`. Für neue Server kannst du `--encryption enabled` oder `--encryption disabled` ausdrücklich setzen. Beide erhalten Zugangsdatenverschlüsselung und erzeugen einen unabhängigen Wurzelschlüssel; die Auswahl betrifft Arbeitsbereichsinhalte. Das integrierte lokale Installationsprogramm der Desktop-App behält die Voreinstellung bei. Für einen selbst vorbereiteten Klon legst du die gewählte Konfiguration mit dem folgenden Befehl fest, bevor du den Klon in der App öffnest. Der zufällige 32-Byte-Schlüssel besteht aus genau 64 Hexadezimalzeichen und liegt außerhalb PostgreSQL.

```bash
pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled
```


![Diagramm: Eigener Wurzelschlüssel außerhalb PostgreSQL. Umschlossene Projekt-, Nutzer-, Systemschlüssel. Autorisierte Serverentschlüsselung. Restore: Datenbank + Storage + passende Schlüssel.](/documentation/de/workspace-encryption-flow.svg)

## Bestandsdaten und Wiederholungen behandeln {#existing-data}

Eine vorhandene Konfiguration ohne Flag bleibt bis zur bewussten Änderung deaktiviert. Wiederholungen erhalten Flag und Schlüssel; widersprechende Installer-Auswahl scheitert. Erzeuge zur Reparatur einer aktivierten Instanz niemals einen Ersatzschlüssel, sondern beschaffe das Original. Wende erforderliches Schema und Prüfungen vor Datenimport an. Begrenzte Wartungsläufe konvertieren Altdaten und rotieren Schlüssel; das Flag allein belegt keine vollständige Konvertierung historischer Inhalte oder Kopien. Abschalten entschlüsselt geschützte Daten nicht und erlaubt keine Klartextschreibzugriffe in aktivierten Bereichen.

Die [Secrets](/docs/secrets#secret-protection) eines Projekts sind immer verschlüsselt, auch wenn die Inhaltsverschlüsselung ausgeschaltet ist: Ohne `MINDDY_DATA_ROOT_KEY` kann eine Instanz keine aufbewahren, und geht der Schlüssel verloren, sind sie nicht mehr lesbar.

## Wiederherstellbarkeit erhalten {#recovery}

Der Server entschlüsselt für autorisierte Benutzer und KI. Es handelt sich um Verschlüsselung im Ruhezustand, nicht um Ende-zu-Ende-Geheimhaltung gegenüber dem Betreiber. Login-E-Mails und Routingmetadaten bleiben lesbar; Exporte und externe Anbieter brauchen eigenen Schutz. Erhalte aktuelle und historische Wurzelschlüssel für aufbewahrte Backups. Verschlüssele und beschränke Sicherungen mit Daten und Konfiguration. Erprobe Datenbank-/Storage-Restore mit passenden Schlüsseln. Wurzelschlüsseländerungen benötigen geschütztes Offline-Neuverpacken bei gestoppten Anwendungen; einfacher Austausch macht Inhalte unlesbar.
