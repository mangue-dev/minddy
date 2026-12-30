---
{
  "id": "transfer-between-instances",
  "locale": "de",
  "title": "Übertragung von Kontodaten",
  "shareHighlights": [
    {
      "text": "Übertragung",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Übertrage deine Kontodaten zwischen minddy-Instanzen: Exportiere eine private JSON-Datei, importiere sie ergänzend, prüfe Konflikte und verbinde deine Dienste neu.",
  "topic": "Konto und Apps",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 12,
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
      "content/knowledge/settings-and-data.md",
      "components/settings/account-data-section.tsx",
      "lib/server/account-import.ts",
      "components/settings/account-settings-page.tsx",
      "lib/account-transfer.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1277: secrets stay out of the export, checked against lib/server/account-export.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: project workflows are exported but not brought back by import, checked against lib/account-transfer.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: the export no longer holds home briefs; checked against lib/account-data-manifest.ts; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 recapture of transfer-between-instances-workflow, transfer-between-instances-export-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-762 figure update; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "choose-an-instance",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Kontodaten zwischen Instanzen übertragen"
  ],
  "figures": [
    {
      "id": "transfer-between-instances-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/transfer-between-instances-workflow.webp",
      "alt": "Datenübertragung mit Schaltfläche zum Import einer Datei.",
      "caption": "Wähle die unveränderte JSON-Exportdatei des Quellkontos. Prüfe das Importergebnis vor dem Schließen.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "transfer-between-instances-export-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/transfer-between-instances-export-workflow.webp",
      "alt": "Exportfunktion des Kontos.",
      "caption": "Exportfunktion des Kontos. Der Export enthält keine Schlüssel oder Tokens; die Aufnahme zeigt die Schaltfläche vor dem Download.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "transfer-between-instances-workflow",
    "transfer-between-instances-export-workflow"
  ]
}
---

## Exportieren und importieren {#transfer-between-instances}

Melde dich an der Quellinstanz an und öffne den Tab **Datenschutz & Daten** in den Kontoeinstellungen. Wähle **Meine Daten herunterladen** und bewahre die JSON-Datei privat auf: Sie enthält Konto- und Projektinhalte einschließlich der Dateibytes. Erstelle dein Konto auf der Zielinstanz oder melde dich dort am bestehenden Konto an. Prüfe deren Adresse, öffne denselben Tab und wähle **Eine Übertragungsdatei importieren**. Wähle die unveränderte Exportdatei und warte auf das Ergebnis, bevor du die Seite schließt.

Der Import fügt Daten hinzu, statt das Ziel zu ersetzen. Kennungen bleiben erhalten, wenn sie sicher wiederverwendbar sind; Konflikte erhalten neue Kennungen. Das Ergebnis nennt neu zugeordnete Kennungen und übersprungene Mitgliedschaften. Eine Mitgliedschaft aus der Datei bleibt nur erhalten, wenn du auf dem Ziel bereits Mitglied dieses Projekts bist; der Import fügt dich nie einem Projekt hinzu. Prüfe nach dem Neuladen Projekte, Tickets, Seiten und persönliche Daten.

Der Import stellt deine Kontoeinstellungen wieder her, deine Projekte mit ihren Tickets, Seiten, Zielen, Kategorien, Ansichten, Routinen und Zyklen, deine Kommentare und Dateien, deine Numo-Unterhaltungen, das Gedächtnis und die Einstellungen von Numo, dein Aufgabennotizbuch, Benachrichtigungen und Statistiken sowie die Projekte, die du in der Seitenleiste ausgeblendet hattest. Ausgeblendete Projekte kommen nur für Projekte zurück, die auf dem Ziel existieren und die du öffnen kannst; die übrigen Einträge entfallen. Die Datei enthält außerdem Daten, die nur zum Lesen und Aufbewahren da sind und die der Import nicht zurückbringt: Numos Journal und seine Beobachtungen, die [Workflows](/docs/workflows) deiner Projekte (teile oder lade jeden herunter, um ihn am Ziel wieder hinzuzufügen), deine Projektmitgliedschaften (die Projektinhaberin oder der Projektinhaber vergibt den Zugriff am Ziel neu), Push-Geräte, API-Schlüssel, verbundene Apps, Git-Verbindungen und -Identitäten, KI-Anbieterschlüssel, den Stand deines Abonnements und das Protokoll der KI-Nutzung. Deine Anmeldedaten und deine E-Mail-Adresse bleiben beim Zielkonto.

![Datenübertragung mit Schaltfläche zum Import einer Datei.](/documentation/de/transfer-between-instances-workflow.webp)

## Dienste neu verbinden {#exclusions}

Passwörter, API-Schlüssel, OAuth-Tokens, Repository-Zugangsdaten, [Secrets](/docs/secrets) der Projekte und Abrechnungsabonnements werden nicht übertragen. Konfiguriere und autorisiere benötigte Dienste am Ziel erneut. Ein exportiertes Projekt beweist keinen funktionierenden Anbieterzugriff. Prüfe Dateiressourcen und ihre Verfügbarkeit, statt JSON als betriebliches Backup von Datenbank und Storage-Bytes zu behandeln. Ein Export aus v0.11.0 oder früher kann gespeicherte Ansichten der Befehlspalette und Unterhaltungen des Code-Agenten enthalten; diese Release hat diese Funktionen nicht mehr und ignoriert sie beim Import. Die Readme am Anfang der Datei sagt für jeden Abschnitt, ob der Import ihn wiederherstellt.

Behalte die Quellinstanz, bis die übertragenen Arbeiten geprüft sind. Schlägt der Import fehl, bewahre die Fehlermeldung auf und prüfe den Zielzustand vor einer Wiederholung. Lösche oder schütze Übertragungsdateien, sobald sie nicht mehr benötigt werden; hänge sie niemals an einen öffentlichen Fehlerbericht an.

![Exportfunktion des Kontos.](/documentation/de/transfer-between-instances-export-workflow.webp)

Das Ergebnis bleibt geöffnet, bis du Konto neu laden wählst oder den Dialog schließt. Beide Aktionen laden das Konto neu, nachdem du die Zahlen geprüft hast.
