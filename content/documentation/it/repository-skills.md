---
{
  "id": "repository-skills",
  "locale": "it",
  "title": "Skill del repository",
  "shareHighlights": [
    {
      "text": "Skill",
      "tone": "peach",
      "icon": "code"
    }
  ],
  "summary": "Pubblica istruzioni riutilizzabili come file SKILL.md nel repository collegato, poi seleziona fino a cinque skill per Numo in una conversazione o in una routine.",
  "topic": "Numo e integrazioni",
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
      "content/knowledge/repository-skills.md",
      "components/assistant/skill-preview-dialog.tsx",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1337: skills of every linked repository, the first linked one wins on the same path; checked against lib/server/repository-skills.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1423: pointer to the Convert skills workflow, checked against lib/workflows/instructions.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: how a workflow differs from a skill, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1423 sentence self-written with the catalog label; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "scheduled-routines",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Usare le skill del repository"
  ],
  "figures": [
    {
      "id": "repository-skills-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/repository-skills-workflow.webp",
      "alt": "Anteprima di una skill del repository con nome stabile, percorso e istruzioni complete.",
      "caption": "Leggi la skill prima di allegarla a un messaggio. Questa skill dimostrativa reale richiede `npm test` e vieta l’unione della pull request; l’anteprima non esegue nessuna di queste azioni.",
      "revision": 12,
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

## Rendere la skill disponibile {#repository-skills}

Numo legge `SKILL.md` nelle sottocartelle di `.agents/skills`, `.claude/skills`, `.github/skills`, `.cursor/skills`, `.codex/skills` e `.gemini/skills`, in questo ordine di priorità. Nome e descrizione nel frontmatter identificano la skill; script e riferimenti possono essere accanto.

Esegui commit e push sul branch predefinito del repository GitHub o GitLab collegato; Numo legge le skill da quel branch. Se il progetto collega più repository, Numo legge le skill di ognuno, dal rispettivo branch predefinito; se due hanno una skill nello stesso percorso, viene usata quella del primo repository collegato. I file presenti solo sul tuo computer o su un altro branch non sono disponibili. L’elenco si aggiorna quando apri la conversazione o cambi progetto.

## Selezionare e controllare {#selection}

Usa `/`, `@` o il menu `+` e leggi l’anteprima prima di inviare. Puoi selezionare fino a cinque skill; i badge verdi indicano la scelta. `@` mostra le skill sotto **Skill**, tra ciò che puoi menzionare, `/` mostra solo le skill. Nell'istruzione di una routine, digita `@` e scegli una skill sotto **Skill**: resta una menzione di skill nell'istruzione, e Numo la legge con il suo nome. `/` apre il menu dei blocchi dell'editor. Una skill si può menzionare in qualsiasi testo del suo progetto, come la descrizione di un ticket o una pagina, e da nessun'altra parte.

La scelta vale per quel turno dell’utente. Nelle routine vale per ogni esecuzione. Le skill sono file del repository, non installazioni globali dell’account, e non sostituiscono istruzioni di sistema o sicurezza. Per crearne o modificarne una, modifica i file del repository tu stesso o con il tuo agente di codice. Esegui il push prima di selezionare la nuova versione.

Un [workflow](/docs/workflows) è un’altra cosa: un metodo con un risultato atteso, conservato in minddy e seguito dall’agente di codice. Può citare le skill del repository. Il workflow **Convertire le skill** ne crea uno da una skill esistente.

![Anteprima di una skill del repository con nome stabile, percorso e istruzioni complete.](/documentation/it/repository-skills-workflow.webp)
