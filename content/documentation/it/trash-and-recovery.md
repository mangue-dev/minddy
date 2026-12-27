---
{
  "id": "trash-and-recovery",
  "locale": "it",
  "title": "Cestino e ripristino",
  "shareHighlights": [
    {
      "text": "Cestino",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Trova un ticket, un obiettivo, una pagina o un progetto eliminato nel Cestino di minddy, ripristinalo con le sue dipendenze e riconosci l’eliminazione definitiva.",
  "topic": "Pianificare e trovare lavoro",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W19"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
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
      "mobile",
      "desktop"
    ],
    "evidence": [
      "components/ui/confirm-delete-dialog.tsx",
      "lib/repeat-deletions.ts",
      "app/(app)/trash/page.tsx",
      "content/knowledge/productivity.md",
      "lib/server/trash.ts",
      "components/app-sidebar.tsx"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1284: workflows in the list of recoverable items, checked against lib/server/trash.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1266: Don't ask again for 5 minutes in the confirmation of a recoverable deletion, checked against components/ui/confirm-delete-dialog.tsx, lib/repeat-deletions.ts, its call sites and messages/en.json, with a component test; no figure shows a confirmation); agent:claude-code (December UI refinements: figure reader-trash recaptured: trash rows are gray cards without a border, shown with the seeded issue as response-only data; checked against app/(app)/trash/page.tsx; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1266 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Ripristinare lavoro eliminato"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/it/reader-trash.webp",
      "alt": "Ticket AUR-20 recuperabile nel cestino, con progetto, autore dell’eliminazione e conservazione residua.",
      "caption": "Le azioni della riga permettono di ripristinarlo. Svuotare il cestino è un’operazione definitiva separata.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        526
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "trash-and-recovery-steps"
  ]
}
---

## Trovare e ripristinare un elemento {#trash-and-recovery}

Apri il cestino dal menu dell’account. Contiene lavoro eliminato recuperabile, inclusi ticket, obiettivi, feedback, routine, workflow, progetti e pagine supportati. Controlla tipo, momento dell’eliminazione e conservazione rimanente mostrata nell’interfaccia prima di scegliere il ripristino.

Ripristina prima il padre o contenitore richiesto quando l’elemento ne dipende. Per esempio, ripristina un database eliminato prima di una voce eliminata separatamente. Riapri la destinazione ripristinata ed esamina contenuto e proprietà. Gli elementi eliminati restano recuperabili per 30 giorni prima che la conservazione li rimuova definitivamente. Solo il proprietario può ripristinare o rimuovere in modo permanente un progetto o una routine. Il proprietario e i Membri possono ripristinare o rimuovere gli altri oggetti supportati finché mantengono accesso. Un Lettore non può modificare un progetto, quindi gli elementi di un progetto che ti limiti a leggere non compaiono nel tuo cestino.

Quando elimini più elementi di seguito, seleziona **Non chiedere più per 5 minuti** nella conferma. In quel periodo, o finché non ricarichi minddy, gli elementi successivi dello stesso tipo vengono eliminati senza chiedere. L’opzione esiste per un ticket, un obiettivo, una pagina, una voce di database e un feedback, che vanno nel cestino, e per una riga o colonna di tabella e una colonna di database, che l’annullamento ripristina. minddy continua a chiedere conferma per una selezione di più elementi, una pagina o una voce con sottopagine, l’ultima riga o colonna di una tabella e tutto ciò che non si può recuperare.

![Ticket AUR-20 recuperabile nel cestino, con progetto, autore dell’eliminazione e conservazione residua.](/documentation/it/reader-trash.webp)

## Eliminazione definitiva e recupero non riuscito {#permanent-removal}

La rimozione definitiva e lo svuotamento del cestino non possono essere annullati. Leggi conferma e numero di elementi prima di procedere; non sono normali modi per nascondere il lavoro concluso. Un elemento oltre la conservazione disponibile potrebbe non essere più recuperabile dall’interfaccia.

Se il ripristino fallisce, leggi l’errore e controlla che progetto o padre esistano e che tu abbia ancora accesso. Non eliminare definitivamente o ricreare oggetti più volte per risolvere un conflitto di ripristino. Esporta i dati importanti prima di eliminare l’account; l’eliminazione dell’account ha conseguenze diverse dal mettere un singolo oggetto nel cestino recuperabile.
