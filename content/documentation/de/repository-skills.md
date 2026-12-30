---
{
  "id": "repository-skills",
  "locale": "de",
  "title": "Repository-Skills",
  "shareHighlights": [
    {
      "text": "Skills",
      "tone": "peach",
      "icon": "code"
    }
  ],
  "summary": "Stelle wiederverwendbare Anweisungen als SKILL.md-Dateien im verknüpften Repository bereit und wähle bis zu fünf Skills für Numo in einer Unterhaltung oder Routine aus.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member",
    "integrator"
  ],
  "workflows": [
    "N07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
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
      "content/knowledge/repository-skills.md",
      "components/assistant/skill-preview-dialog.tsx",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: skills of every linked repository, the first linked one wins on the same path; checked against lib/server/repository-skills.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1423: pointer to the Convert skills workflow, checked against lib/workflows/instructions.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: how a workflow differs from a skill, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1423 sentence self-written with the catalog label; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "scheduled-routines",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Repository-Skills verwenden"
  ],
  "figures": [
    {
      "id": "repository-skills-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/repository-skills-workflow.webp",
      "alt": "Vorschau eines Repository-Skills mit stabilem Namen, Dateipfad und vollständigen Anweisungen.",
      "caption": "Prüfe den Skill, bevor du ihn an eine Nachricht anhängst. Dieser echte Demonstrationsskill verlangt `npm test` und untersagt das Mergen des Pull Requests. Die Vorschau führt keine dieser Aktionen aus.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-22",
      "viewport": [
        916,
        868
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "repository-skills-workflow"
  ]
}
---

## Den Skill auffindbar machen {#repository-skills}

Numo liest `SKILL.md` in Skill-Unterverzeichnissen von `.agents/skills`, `.claude/skills`, `.github/skills`, `.cursor/skills`, `.codex/skills` und `.gemini/skills`, in dieser Rangfolge. Name und Beschreibung im Frontmatter identifizieren den Skill; Skripte und Referenzen können daneben liegen.

Committe und pushe die Dateien in den Standardbranch des verknüpften GitHub- oder GitLab-Repositorys; Numo liest Skills aus diesem Branch. Verknüpft das Projekt mehrere Repositorys, liest Numo die Skills aus jedem, jeweils aus dessen Standardbranch; liegt in zweien ein Skill unter demselben Pfad, gilt der aus dem zuerst verknüpften Repository. Dateien, die nur auf deinem Computer oder in einem anderen Branch liegen, sind nicht verfügbar. Die Liste aktualisiert sich beim Öffnen eines Gesprächs und beim Projektwechsel.

## Auswählen und prüfen {#selection}

Nutze `/`, `@` oder das `+`-Menü und prüfe die Vorschau vor dem Senden. Bis zu fünf Skills sind auswählbar; grüne Abzeichen zeigen die Auswahl. `@` zeigt die Skills unter **Skills**, neben allem anderen, das du erwähnen kannst, `/` zeigt nur Skills. In der Anweisung einer Routine tippst du `@` und wählst einen Skill unter **Skills**: In der Anweisung bleibt er eine Skill-Erwähnung, die Numo unter ihrem Namen liest. `/` öffnet das Blockmenü des Editors. Ein Skill lässt sich in jedem Text seines Projekts erwähnen, etwa in einer Ticketbeschreibung oder auf einer Seite, und nirgends sonst.

Die Auswahl gilt für diesen Benutzerbeitrag. Bei Routinen gilt sie für jeden Durchlauf. Skills sind Repository-Dateien, keine globalen Kontoinstallationen, und überschreiben keine System- oder Sicherheitsanweisungen. Zum Erstellen oder Ändern bearbeitest du die Repository-Dateien selbst oder mit deinem eigenen Coding-Agenten. Pushe vor Auswahl der neuen Version.

Ein [Workflow](/docs/workflows) ist etwas anderes: eine Methode mit einem erwarteten Ergebnis, die in minddy liegt und der der Code-Agent folgt. Er kann Skills des Repositorys nennen. Der Workflow **Skills umwandeln** erstellt einen aus einem vorhandenen Skill.

![Vorschau eines Repository-Skills mit stabilem Namen, Dateipfad und vollständigen Anweisungen.](/documentation/de/repository-skills-workflow.webp)
