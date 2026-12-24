---
{
  "id": "choose-an-instance",
  "locale": "de",
  "title": "Cloud und selbst gehostete Instanzen",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "selbst gehostete",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Vergleiche minddy Cloud und selbst gehostetes minddy: wer den Dienst betreibt, wohin deine Daten gehen, was beides kostet und welche optionalen Anbieter du einrichtest.",
  "topic": "Erste Schritte",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Cloud oder eine eigene Instanz wählen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Ein Betriebsmodell wählen {#choose-an-instance}

minddy Cloud und selbst gehostetes minddy nutzen denselben öffentlichen Kern. Wähle Cloud, wenn minddy die Anwendung, Datenbank, Storage und den Scheduler betreiben soll. Wähle Selbsthosting, wenn du den Hostingstandort, Anbieter oder Updatezeitpunkt bestimmen musst und diese Dienste selbst betreiben kannst.

Ein Cloud-Konto gehört zur Cloud. Erstelle für eine selbst gehostete Instanz ein Konto auf dieser Instanz; ein minddy-Cloud-Konto ist dafür nicht erforderlich. Eine lokale Instanz, die die Desktop-App installiert, erstellt dieses Konto für dich. Prüfe die Adresse vor der Anmeldung oder einer Einladung. Zwei minddy-Instanzen teilen Konten und Zugangsdaten nicht automatisch.


## Verantwortung und Kosten {#responsibilities}

| Verantwortung | Cloud | Selbsthosting |
| --- | --- | --- |
| Infrastruktur, Updates und Störungen | minddy betreibt den Dienst. | Du wartest Hosts, TLS, Überwachung und Release-Updates. |
| Sicherungen und Wiederherstellung | minddy betreibt den Cloud-Dienst. | Du sicherst Datenbankdaten, Storage-Dateien, Konfiguration und Verschlüsselungsschlüssel und testest Wiederherstellungen. |
| Anbieterkonten | minddy besitzt die Konten für die von minddy betriebenen Dienste. | Du wählst und bezahlst Infrastruktur und optionale Anbieter. |
| Support | Es gelten die Cloud-Supportbedingungen. | Release-Werkzeuge und Community-Hilfe nach Möglichkeit unterstützen bei reproduzierbaren Fehlern im Kern; ein SLA für deinen Infrastrukturbetrieb ist nicht enthalten. |

Ein Team ohne Kapazität für den Datenbankbetrieb kann beispielsweise Cloud nutzen. Ein Betreiber mit Vorgaben zum Speicherort kann Selbsthosting wählen und die Datenziele jedes aktivierten Anbieters prüfen. Selbsthosting der Anwendung macht einen externen KI-, E-Mail- oder Git-Anbieter nicht lokal.

## Erforderliche und optionale Dienste {#services}

Eine unterstützte Installation benötigt die Anwendung sowie Supabase mit PostgreSQL, Auth, Storage und Realtime. PostgreSQL allein reicht nicht aus. Verwende ein Release-Tag und dessen Kompatibilitätsmatrix. Nicht fest versionierte Supabase-Abwandlungen sowie selbst verwaltete GitHub-Enterprise- oder GitLab-Adapter liegen außerhalb des unterstützten Vertrags.

KI, E-Mail, Git, Push-Benachrichtigungen und Nutzungsanalyse hängen von der Konfiguration ab. Selbsthosting erfordert weder Stripe noch PostHog, einen von minddy verwalteten KI-Schlüssel oder ein Cloud-Konto. Fehlende optionale Konfiguration wird gemeldet und nicht stillschweigend durch einen Anbieter ersetzt. Auf einer selbst gehosteten Instanz fügt jede Person ihren eigenen KI-Anbieterschlüssel hinzu, den dieser Anbieter abrechnet, außer die Administration teilt einen OpenRouter-Schlüssel mit allen Konten als [Instanz-KI](/docs/instance-configuration#instance-ai). minddy Cloud enthält KI in seinen Plänen.

Prüfe vor dem Aktivieren einer Integration die Berechtigungen und Datenbedingungen des Anbieters. Git-Verbindungen können den verwalteten Forge-Relay nutzen, wenn du die Integration ausdrücklich startest; eigene Anbieteranwendungen und das Abschalten des Relays sind ebenfalls möglich. Selbsthosting ist keine abgespeckte Stufe für Kernfunktionen.

## Quelle und nächster Schritt {#next-step}

Der maßgebliche Quellcode liegt in [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy) und steht ausschließlich unter GNU AGPL v3.0. Beachte Lizenz und Namensregeln bei veränderten oder gehosteten Bereitstellungen. Um minddy auf deinem eigenen Computer auszuführen, verwende die Desktop-App: **minddy selbst hosten** › **Auf diesem Computer installieren** installiert und startet eine [lokale Instanz](/de/dokumentation/install-locally#install-locally) für dich. Beginne für einen Server mit dem [Selbsthosting-Installationsassistenten](/de/selbst-hosten/installieren). Nutze die [Installationsreferenz](/de/dokumentation/installation) für technische Details und zusätzliche Prüfungen. Prüfe vor dem Übertragen vorhandener Arbeit die Anleitung zum Instanzwechsel: Zugangsdaten und Abonnements werden nicht mit den Kontodaten übertragen.
