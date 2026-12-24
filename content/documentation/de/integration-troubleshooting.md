---
{
  "id": "integration-troubleshooting",
  "locale": "de",
  "title": "Fehlerbehebung bei Verbindungen",
  "shareHighlights": [
    {
      "text": "Verbindungen",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Finde die fehlgeschlagene Verbindung (minddy MCP, persönlicher MCP-Server, API, Webhook oder Git-Anbieter), verbinde sie neu und prüfe das Ergebnis vor dem nächsten Versuch.",
  "topic": "Technische Grundlagen",
  "type": "troubleshooting",
  "audiences": [
    "integrator"
  ],
  "workflows": [
    "T08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 8,
  "sourceRevision": 8,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "content/knowledge/agents-and-mcp.md",
      "docs/github-issue-sync.md",
      "lib/server/integration-auth.ts",
      "lib/mcp-authorization.ts",
      "lib/server/mcp-http.ts",
      "lib/server/mcp-client.ts",
      "lib/server/safe-fetch.ts",
      "app/api/mcp/route.ts"
    ]
  },
  "review": {
    "revision": 8,
    "fact": "agent:claude-code (MIN-912: desktop MCP sign-in sentence checked against lib/mcp-authorization.ts and app/api/account/mcp-connections/oauth/callback/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "api-and-webhooks",
    "minddy-mcp"
  ],
  "aliases": [],
  "tags": [
    "OAuth-, MCP-, Webhook- oder Git-Verbindung wiederherstellen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## OAuth-, MCP-, Webhook- oder Git-Verbindung wiederherstellen {#integration-troubleshooting}

minddy MCP verbindet externe Assistenten mit minddy; persönliche MCP-Verbindungen lassen Numo fremde Server aufrufen. Kontotabs und Zugangsdaten unterscheiden sich. Prüfe persönliche Verbindungen in Einstellungen und verwende Test/Neuverbindung. OAuth-Discovery, dynamische Registrierung, PKCE und Refresh sind möglich, aber Katalogeinträge umgehen weder Anbieterfreigabe, Entwicklervorschau noch registrierte Apps. Prüfe aktuelle Voraussetzungen, bevor du einen minddy-Fehler annimmst.


## Mit passenden Rechten neu verbinden {#oauth}

Registriere den exakt angezeigten Callback in der Anbieter-App, wenn bestehende Clientzugänge erforderlich sind. In der Desktop-App öffnet die MCP-Anmeldung im Systembrowser nur die Seite des Anbieters, und die App schließt sie ab: Der Browser braucht keine minddy-Sitzung. Persönliche MCP-Verbindungen von Numo benötigen öffentliches HTTPS; lokale Befehle und private Netzserver sind ausgeschlossen. Für externe Assistenten, die sich mit minddy MCP verbinden, siehe [Netzwerkzugriff auf deine Instanz](/docs/minddy-mcp#network-access). Bearertokens und Geheimnisse gehören in Auth/Header, nicht in URLs. URL-Wechsel löscht gespeicherte Zugangsdaten und Header. Deaktivieren/Entfernen stoppt neue Aufrufe, gesendete können noch enden. Routinen nutzen den aktuellen Projekteigentümer; Eigentümerwechsel leiht keine bisherigen persönlichen Zugänge.

## Vor Wiederholung das Ergebnis prüfen {#webhooks}

Aufrufe von Numo an persönliche MCP-Server haben 30 Sekunden Deadline, 1 MiB Transport- und 64 KB Ergebnisgrenze. Timeout beweist keinen Mutationsfehler. Prüfe das Ziel vor Wiederholung. Bei API-401 prüfst du Instanz, Art und Widerruf ohne Schlüsselausgabe; falsche Art ergibt 403. Bei Webhooks prüfst du letzten Status, öffentliches Ziel, Rohkörper-HMAC und `delivery_id`-Deduplizierung. Verworfene Zustellungen haben keine dauerhafte Wiederholungswarteschlange. Bewahre kontrollierte Codes und Zeiten ohne private Inhalte oder Zugangsdaten.

## Rechte und Synchronisierung prüfen {#git}

Gitadapter zielen auf github.com und gitlab.com. Prüfe verknüpftes Repository, Installationszugriff und Verbindungskanal. GitHub-Synchronisierung benötigt Issues lesen/schreiben und Webhookabonnements für Issues, Issue comments und Issue dependencies; bestehende Installationen müssen neuen Rechten zustimmen. Ältere Payload-Zeitstempel überschreiben keine neueren lokalen Änderungen. Remote-IDs verhindern doppelte Zustellung. Inline-Anhang-URLs bleiben Forgelinks statt kopierter Bytes. Prüfe lokalen und entfernten Zustand vor Neuverbindung oder Schreibwiederholung und teile nur bereinigte Diagnosen.
