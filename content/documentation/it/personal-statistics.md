---
{
  "id": "personal-statistics",
  "locale": "it",
  "title": "Statistiche personali",
  "shareHighlights": [
    {
      "text": "Statistiche",
      "tone": "sage",
      "icon": "chart"
    }
  ],
  "summary": "Trova le tue statistiche nel profilo minddy, confronta lavoro completato e misure di tempo entro il loro ambito effettivo e interpreta dati scarsi o modificati.",
  "topic": "Pianificare e trovare lavoro",
  "type": "explanation",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W18"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 14,
  "sourceRevision": 13,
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
      "components/stats/profile-statistics.tsx",
      "components/settings/account-profile-section.tsx",
      "components/settings/account-settings-page.tsx",
      "components/stats/effort-durations.tsx",
      "content/knowledge/productivity.md",
      "lib/stats-derive.ts",
      "lib/server/stats.ts",
      "supabase/migrations/20270107070000_history_encryption.sql",
      "supabase/migrations/20270107720000_project_content_encryption.sql",
      "supabase/migrations/20270109200067_stats_distinct_year.sql",
      "lib/settings-sections.ts",
      "components/app-sidebar.tsx",
      "app/(app)/statistics/page.tsx",
      "components/stats/stats-hero.tsx"
    ]
  },
  "review": {
    "revision": 14,
    "fact": "agent:claude-code (December UI refinements: figure personal-statistics-workflow recaptured: statistics cards are gray without a border, and its caption follows the demo account's current count of created issues; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of personal-statistics-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the activity grid description to state that its rows follow the First day of the week preference, and added a pointer to project statistics in project settings; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1023: estimated effort durations in the time-by-effort paragraph, source audit against lib/stats-derive.ts, lib/server/stats.ts and components/stats/effort-durations.tsx; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it translation of the MIN-1023 passage with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "personal-cycle",
    "objectives",
    "ai-settings-and-usage"
  ],
  "aliases": [],
  "tags": [
    "Leggere le statistiche personali di lavoro"
  ],
  "figures": [
    {
      "id": "personal-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/it/personal-statistics-workflow.webp",
      "alt": "Statistiche del profilo con la striscia di cifre, la griglia di attività di 12 mesi, le ripartizioni per progetto e categoria e il ritmo di lavoro.",
      "caption": "Storico reale dell’account dimostrativo: sei ticket completati in due progetti, quarantacinque ticket creati, nessuna attività del taccuino spuntata.",
      "revision": 14,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        976
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "personal-statistics-steps"
  ]
}
---

## Aprire e leggere le statistiche {#personal-statistics}

Le tue statistiche si trovano nella scheda **Profilo** delle impostazioni dell’account. Scegli il tuo nome in cima al menu dell’account per aprirla direttamente. **Impostazioni account** si apre su **Preferenze**; da lì, seleziona **Profilo**, la prima scheda. Le statistiche compaiono sotto l’avatar, il nome e l’email. Il vecchio indirizzo `/statistics` apre ora questa scheda.

Per prima viene una fascia di sei valori: **Completati**, **Attività spuntate**, **Creati**, **Progetti**, **Serie più lunga** e **Serie attuale**. Sostituisce la vecchia sezione dei totali complessivi. Sotto trovi il numero dei 12 mesi e la griglia delle attività, poi **Dove è andato il tuo lavoro**, con le suddivisioni per progetto, categoria e obiettivo, e **Ritmo di lavoro**, con **Carico attuale**, **Ticket per ciclo**, **Scarto dalla scadenza** (lo scarto dalla scadenza) e **Ripartizione per impegno**. **Ticket per ciclo**, **Scarto dalla scadenza** e **Ripartizione per impegno** compaiono solo quando hanno dati. La scheda mostra i periodi configurati; non offre un filtro delle date per scegliere un altro intervallo. Riepiloga il tuo lavoro senza creare una classifica del rendimento degli altri membri. Le statistiche di un intero progetto, visibili ai suoi membri, si trovano nelle sue impostazioni: vedi [Configurare un progetto](/docs/projects#project-settings).

Usa il numero di ticket completati, il ritmo, i giorni attivi, le serie e le misurazioni del tempo per esaminare la tua attività. La griglia delle attività conta gli eventi di completamento dei ticket e delle attività del taccuino, raggruppati per giorni di calendario nel tuo fuso orario. Le sue righe iniziano dal giorno scelto in **Primo giorno della settimana**, in **Preferenze**. La griglia non scorre mai: mostra le settimane più recenti che entrano nello schermo, quindi un telefono mostra meno mesi di un computer. Un giorno attivo ha almeno uno di questi eventi; la serie attuale tollera che oggi sia ancora vuoto, ma termina al successivo giorno vuoto. Il valore **Completati** conta una sola volta ciascun identificativo: spostare due volte lo stesso ticket a Completato conta una volta sola, quindi il numero di eventi e il totale di ticket distinti rispondono a domande diverse. Il numero sopra la griglia somma i ticket e le attività del taccuino che hai completato negli ultimi 12 mesi; passa sul numero per vederne la suddivisione in ticket, attività e giorni attivi. Anche questo numero conta ogni ticket una sola volta in quei 12 mesi: un ticket completato di nuovo segna ciascuno dei suoi giorni nella griglia, ma aggiunge un solo ticket al numero.

Il tempo per impegno è la mediana del tempo trascorso dal primo passaggio registrato di un ticket a In corso fino al completamento. Si considerano ticket idonei nello stato Completato, assegnati a te, con un impegno ed entrambi i timestamp. Comprende il tempo di attesa; non è un cronometro delle ore lavorate. La vista **Numero di ticket** mostra la dimensione del campione utilizzato. Appena un impegno ha una mediana, ogni impegno senza misurazioni idonee mostra una stima, segnalata da un'icona informativa e da una barra più chiara: le mediane misurate vengono riportate al peso relativo di ciascun impegno (XS 1, S 2, M 3, L 5, XL 8, XXL 13), e un impegno misurato su più ticket conta di più. Una mediana misurata sostituisce la stima non appena un ticket di quell'impegno è idoneo. La vista **Numero di ticket** elenca solo gli impegni misurati.

Prima di confrontare i valori, leggi l'unità e il periodo indicati in ogni sezione.

## Interpretare dati scarsi o cambiamenti {#statistics-limits}

Un account che non ha ancora creato né completato un ticket, né spuntato un’attività del taccuino, vede **Non c'è ancora niente da misurare** al posto dei valori, con un pulsante **Nuovo ticket**, oppure **Crea il primo progetto** se non ha alcun progetto in cui creare un ticket. Un periodo vuoto può indicare che non c'è lavoro completato corrispondente oppure che l'attività è insufficiente. Non dimostra che l'account non abbia ticket. Cambiamenti nelle etichette di impegno, nell'ambito o nel tipo di lavoro possono modificare il confronto senza dimostrare che sei diventato più veloce o più lento.

Numo può leggere le tue statistiche con strumenti di sola lettura e spiegare gli stessi numeri. Anche l'accesso all'utilizzo del piano e alle esecuzioni recenti è di sola lettura: riferire il tuo budget non lo modifica. Per un problema di costi dell'IA, apri le schermate di utilizzo e le impostazioni dell'account invece di cambiare l'impegno di un ticket per nascondere la misurazione.


![Statistiche del profilo con la striscia di cifre, la griglia di attività di 12 mesi, le ripartizioni per progetto e categoria e il ritmo di lavoro.](/documentation/it/personal-statistics-workflow.webp)
