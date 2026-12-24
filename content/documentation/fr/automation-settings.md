---
{
  "id": "automation-settings",
  "locale": "fr",
  "title": "Des automatisations aux routines",
  "shareHighlights": [
    {
      "text": "routines",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Les automatisations de projet ont été remplacées par les routines. Voyez ce que sont devenues vos règles et recréez un workflow en routine contrôlée par le propriétaire.",
  "topic": "Compte et applications",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "A05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 12,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-22",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "components/settings/smart-assign-section.tsx",
      "content/knowledge/settings-and-data.md",
      "lib/server/usage.ts"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/smart-assign-section.tsx and messages/fr.json); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "scheduled-routines",
    "ai-settings-and-usage"
  ],
  "aliases": [],
  "tags": [
    "Recréer une automatisation de projet en routine"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Ce que sont devenues les automatisations de projet {#automation-settings}

Les interrupteurs d’automatisation du projet et les préréglages, tailles d’effort et délais du compte sont remplacés par les [Routines](/docs/scheduled-routines). Les règles d’automatisation configurées dans une version précédente ne s’exécutent plus, et minddy ne les convertit pas en routines. Les chaînes en attente ou attendant une personne ont été arrêtées sans étape suivante. Les règles archivées restent dans le projet et dans les exports du compte.

Pour conserver un workflow, ouvrez Routines avec le compte du propriétaire du projet et [créez une routine](/docs/scheduled-routines#scheduled-routines) avec les instructions, le déclencheur, les conditions et le délai nécessaires.

## Distinguer les autres aides du projet {#mechanisms}

Smart Fill remplit toujours la priorité, l’effort, les catégories et l’objectif manquants. L’attribution automatique, elle aussi assurée par Smart Fill, reste un réglage du propriétaire avec des règles par membre. Smart Triage reste un moteur de règles statiques. L’auto-affectation reste une préférence distincte. Ces aides sont distinctes des routines et ne remplacent pas une automatisation retirée.

Testez manuellement une nouvelle routine, consultez sa conversation privée et son budget, puis activez-la pour écouter les futurs événements. Si un travail inattendu démarre, mettez la routine en pause et consultez l’occurrence avant de réessayer. Le [guide des routines](/docs/scheduled-routines#conditions) explique les attentes et leur invalidation.
