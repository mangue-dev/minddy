---
{
  "id": "repository-skills",
  "locale": "fr",
  "title": "Skills du dépôt",
  "shareHighlights": [
    {
      "text": "Skills",
      "tone": "peach",
      "icon": "code"
    }
  ],
  "summary": "Publiez des instructions réutilisables en fichiers SKILL.md dans le dépôt lié, puis sélectionnez jusqu’à cinq skills pour Numo dans une conversation ou une routine.",
  "topic": "Numo et intégrations",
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
    "language": "agent:claude-code (fr MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1423 sentence self-written with the catalog label; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "scheduled-routines",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Utiliser des skills du dépôt"
  ],
  "figures": [
    {
      "id": "repository-skills-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/repository-skills-workflow.webp",
      "alt": "Prévisualisation d’un skill du dépôt avec son nom stable, son chemin et ses instructions complètes.",
      "caption": "Relisez le skill avant de le joindre à un message. Ce vrai skill de démonstration demande `npm test` et interdit de fusionner la pull request ; sa prévisualisation n’exécute aucune de ces actions.",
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

## Rendre le skill accessible {#repository-skills}

Numo lit les fichiers `SKILL.md` dans les sous-dossiers de `.agents/skills`, `.claude/skills`, `.github/skills`, `.cursor/skills`, `.codex/skills` et `.gemini/skills`, dans cet ordre de priorité. Le nom et la description du frontmatter identifient le skill ; scripts et références peuvent rester à côté.

Commitez et poussez ces fichiers sur la branche par défaut du dépôt GitHub ou GitLab lié : Numo lit les skills depuis cette branche. Quand le projet lie plusieurs dépôts, Numo lit les skills de chacun, sur sa propre branche par défaut ; si deux dépôts ont un skill au même chemin, celui du premier dépôt lié est utilisé. Les fichiers présents uniquement sur votre ordinateur ou sur une autre branche sont indisponibles. La liste s’actualise à l’ouverture de la conversation ou au changement de projet.

## Sélectionner et examiner {#selection}

Utilisez `/`, `@` ou le menu `+` et prévisualisez les instructions avant l’envoi. Sélectionnez jusqu’à cinq skills ; les badges verts indiquent la sélection. `@` présente les skills sous **Skills**, parmi ce que vous pouvez mentionner, `/` ne présente que les skills. Dans l’instruction d’une routine, tapez `@` et choisissez une skill sous **Skills** : elle reste une mention de skill dans l’instruction, que Numo lit sous son nom. `/` ouvre le menu des blocs de l’éditeur. Une skill se mentionne dans tout texte de son projet, comme la description d’un ticket ou une page, et nulle part ailleurs.

La sélection s’applique à ce tour utilisateur. Celle d’une routine s’applique à chaque occurrence. Ce sont des fichiers du dépôt, pas des installations globales du compte ; ils ne remplacent pas les consignes système ou de sécurité. Pour créer ou modifier un skill, modifiez ses fichiers vous-même ou avec votre propre agent de code, puis poussez avant de sélectionner la nouvelle version.

Un [workflow](/docs/workflows) est autre chose : une méthode avec un résultat attendu, conservée dans minddy et suivie par l’agent de code. Il peut citer des skills du dépôt. Le workflow **Convertir des skills** en crée un à partir d’un skill existant.

![Prévisualisation d’un skill du dépôt avec son nom stable, son chemin et ses instructions complètes.](/documentation/fr/repository-skills-workflow.webp)
