---
{
  "id": "glossary-and-data-model",
  "locale": "de",
  "title": "Glossar und Datenmodell",
  "shareHighlights": [
    {
      "text": "Glossar",
      "tone": "lavender",
      "icon": "book"
    },
    {
      "text": "Datenmodell",
      "tone": "sky",
      "icon": "database"
    }
  ],
  "summary": "Ein Projekt ist der gemeinsame Bereich für Mitglieder, Tickets, Kategorien, gespeicherte Ansichten, Seiten, Integrationen und Feedbackboard.",
  "topic": "Technische Grundlagen",
  "type": "explanation",
  "audiences": [
    "member",
    "integrator"
  ],
  "workflows": [
    "T01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 8,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "content/knowledge/core-tracker.md",
      "content/knowledge/productivity.md",
      "content/knowledge/pages.md",
      "content/knowledge/feedback.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 8,
    "fact": "agent:claude-code (MIN-1284: the definition of a workflow, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: de labels aligned on the corrected catalog and the Ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "permissions-and-public-links",
    "numo"
  ],
  "aliases": [],
  "tags": [
    "Projekte, Tickets, Ziele und persönliche Arbeit verstehen"
  ],
  "figures": [
    {
      "id": "glossary-and-data-model-flow",
      "kind": "diagram",
      "src": "/documentation/de/glossary-and-data-model-flow.svg",
      "alt": "Diagramm: Projekt: gemeinsame Arbeit und Wissen. Ticket: Arbeit; Ziel: Ergebnis. Persönlicher Zyklus: projektübergreifende Arbeit. Seite: dauerhafter Kontext; Feedback: Bedarf.",
      "caption": "Die Objekte verbinden Tickets, Ergebnisse und dauerhaften Kontext, während der persönliche Zyklus die eigene Arbeit über Projekte hinweg ordnet.",
      "revision": 8,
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
            "title": "Projekt: gemeinsame Arbeit und Wissen"
          },
          {
            "title": "Ticket: Arbeit; Ziel: Ergebnis"
          },
          {
            "title": "Persönlicher Zyklus: projektübergreifende Arbeit"
          },
          {
            "title": "Seite: dauerhafter Kontext; Feedback: Bedarf"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "glossary-and-data-model-flow"
  ]
}
---

## Projekte, Tickets, Ziele und persönliche Arbeit verstehen {#glossary-and-data-model}

| Begriff | Bedeutung |
| --- | --- |
| Projekt | Gemeinsamer Bereich für Mitglieder, Tickets, Kategorien, gespeicherte Ansichten, Seiten, Integrationen und das Feedbackboard. Jede Person darin hat eine Rolle: ein Eigentümer, Mitglieder, die an den Inhalten arbeiten, und Leser, die sie verfolgen. |
| Ticket | Arbeitseinheit mit Status und Zuständigkeit. Optional gehören Plan, Frist, Ziel, Kategorien, Beziehungen, Kommentare und Ressourcen dazu. |
| Ziel | Bündelt Projekttickets um ein Ergebnis und verfolgt dessen Fortschritt. |
| Persönlicher Zyklus | Wählt die Arbeit eines Nutzers für eine oder zwei Wochen aus, auch über mehrere Projekte hinweg. Er ist weder ein gemeinsamer Sprint noch ein Projektziel. |

![Diagramm: Projekt: gemeinsame Arbeit und Wissen. Ticket: Arbeit; Ziel: Ergebnis. Persönlicher Zyklus: projektübergreifende Arbeit. Seite: dauerhafter Kontext; Feedback: Bedarf.](/documentation/de/glossary-and-data-model-flow.svg)

## Wissen und Anfragen unterscheiden {#knowledge-and-feedback}

Eine Seite bewahrt dauerhaft Kontext wie Spezifikation, Entscheidung oder Ablauf mit Unterseiten, Dateien und Diskussion. Eine Seitendatenbank enthält Eigenschaften; jeder Eintrag ist eine vollständige Seite. Feedback beschreibt einen Nutzerbedarf mit Stimmen und öffentlichem Status getrennt vom internen Ticket. Ein verknüpfter Beitrag folgt dem Ticketstatus. Gespeicherte Ansichten filtern und sortieren Tickets ohne Änderung. Das Aufgabenheft enthält private Notizen und Checkboxen; wandle einen Punkt um, wenn das Projekt ihn verfolgen soll.

Ein [Workflow](/docs/workflows) ist eine in Schritten geschriebene Methode, der der Code-Agent bis zu einem Ergebnis folgt. Er gehört zu einem Projekt oder wird von minddy bereitgestellt.

## Mit einem Beispiel überprüfen {#example}

Lege für eine Veröffentlichung ein Projektziel an, dokumentiere die Entscheidung auf einer Seite und hänge diese an Umsetzungstickets. Mitglieder können ausgewählte Tickets in ihren persönlichen Zyklus aufnehmen. Kundenfeedback kann verknüpft werden, ohne private Ticketdiskussion zu veröffentlichen. Eine Routine startet eine neue Numo-Konversation mit Projektkontext nach Zeitplan oder wenn ein gewähltes Ereignis ihre Bedingungen erfüllt, etwa wenn ein Ticket einen Status erreicht oder ein neuer Datenbankeintrag entsteht. Sie ist kein wiederkehrendes Ticket und ändert keinen Repository-Code. Bewahre bei Integrationen IDs und Eigentum: verwandter Kontext bedeutet nicht gleiche Zugriffsrechte.
