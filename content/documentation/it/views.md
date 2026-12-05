---
{
  "id": "views",
  "locale": "it",
  "title": "Viste e filtri",
  "summary": "Salva una vista filtrata dei ticket a cui hai accesso in minddy, condividi una vista di progetto con un link pubblico in sola lettura e revocalo quando necessario.",
  "topic": "Pianificare e trovare lavoro",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 14,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.45.1 (MIN-1074 release review)",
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
      "content/knowledge/productivity.md",
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/public-board-projection.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/share-view-dialog.tsx",
      "components/filter-menu.tsx"
    ]
  },
  "review": {
    "revision": 14,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of views-and-filters-steps, share-a-view-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude (searchable filter menus: views-and-filters-steps recaptured on 2026-11-01 from the local candidate against the preview demo account (Aurora) with documentation-work, API writes blocked, image inspected for labels, margins and clipping; filter-menu paragraph checked against components/board-toolbar.tsx and components/filter-menu.tsx; no browser walkthrough of the procedures); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude (it figure alt text and caption with catalog UI labels; agent self-review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Salvare una vista del proprio lavoro",
    "Condividere e revocare una vista in sola lettura"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-view-filters.png",
      "alt": "Menu Filtri con il campo di ricerca, Crea con Numo, i sottomenu delle proprietà e Ordina.",
      "caption": "Cerca un valore di filtro, apri il sottomenu di una proprietà o scegli un ordine. Con Crea con Numo descrivi invece i filtri che vuoi.",
      "revision": 14,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        304,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-share-view.png",
      "alt": "Finestra di condivisione di una vista con accesso privato selezionato.",
      "caption": "Accesso privato, protetto da password e pubblico sono scelte distinte. In questa schermata la vista rimane privata.",
      "revision": 14,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        496,
        234
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

Una vista salva filtri e ordinamento del lavoro a cui hai accesso, senza creare una copia dei ticket. Condividerla è un’azione separata: le viste globali tra progetti non sono condivisibili. Per una vista idonea del progetto, verifica il contenuto visibile al visitatore prima di distribuire il link.

## Salvare una vista del proprio lavoro {#views-and-filters}

Parti dal tabellone di un progetto o da un elenco personale di ticket tra progetti. Usa filtri, ordinamento e controlli di visualizzazione per scegliere il lavoro necessario. Controlla l’ambito prima di salvare: una vista personale e una vista di progetto non hanno lo stesso confine di accesso.

Filtra per proprietà supportate, come stato, assegnatario, priorità, categorie o obiettivo. Ordina il risultato per rendere chiara la prossima azione. Nel kanban, i ticket restano raggruppati per stato; cambiare una vista non ne modifica stato o assegnazione. Senza un proprio filtro di stato, un tabellone mostra solo **Backlog**, **Da fare**, **In corso** e **In revisione**. Seleziona **Completato** o **Annullato** nel filtro **Stato** per mostrare queste colonne; una vista conserva il filtro di stato salvato con essa.

Con l’ordinamento **Manuale**, trascina una scheda nella sua colonna per cambiarne la posizione. Da tastiera, porta il focus sulla scheda e premi Maiusc+F10, oppure fai clic destro: **Riordina** offre **Sposta su**, **Sposta giù** e **Sposta in cima**. **Tutti i ticket** offre la stessa voce, tranne nella scheda **Ciclo**, il cui ordine è calcolato per te.

Nel menu **Filtri**, ogni proprietà apre un sottomenu. Scrivi nel campo di ricerca del menu per trovare un valore in qualsiasi proprietà; ogni risultato indica la proprietà a cui appartiene, ad esempio **Priorità › Alta**. Su un tabellone in cui Numo è disponibile, **Crea con Numo** compare per primo nel menu e passa in fondo all’elenco appena scrivi: sceglilo per inviare a Numo ciò che hai scritto, e Numo aggiorna i filtri della vista corrente. Se lo scegli senza aver scritto nulla, apre il campo di scrittura di Numo.

Salva la vista con un nome che ne descriva lo scopo, selezionala di nuovo nella barra delle viste in cima al tabellone (un menu su uno schermo stretto) e verifica i filtri. Modifica o rimuovi la vista salvata quando cambia il suo scopo. **Elimina vista** chiede una conferma, e un tabellone conserva sempre almeno una vista propria. Condividere una vista è un’operazione di pubblicazione separata con proprie regole di permessi e revoca.

![Menu Filtri con il campo di ricerca, Crea con Numo, i sottomenu delle proprietà e Ordina.](/documentation/it/work-view-filters.png)

### Risolvere risultati vuoti o inattesi {#view-recovery}

Controlla tutti i filtri, il progetto attivo e la tua appartenenza quando mancano ticket previsti. Rimuovi i filtri restrittivi prima di supporre che i dati siano stati eliminati. Dopo una modifica, un ticket può legittimamente uscire da una vista filtrata. Cerca il suo identificativo, oppure seleziona **Completato** e **Annullato** nel filtro **Stato** di un tabellone di progetto senza altri filtri, per controllare i valori salvati.

Una vista salvata non è una copia dei ticket. Eliminare la vista rimuove quella configurazione, mentre eliminare i ticket selezionati cambia il lavoro del progetto sottostante.

## Condividere e revocare una vista in sola lettura {#share-a-view}

Apri il menu di una vista idonea sul tabellone del progetto e scegli l’azione per condividerla. Devi essere il proprietario o un Membro; i lettori mantengono le proprie viste personali ma non possono condividere viste. Una vista personale all’interno del progetto può essere condivisa solo dal proprio utente. Le viste globali tra progetti non possono essere condivise. Controlla filtri e contenuti visibili prima di pubblicare. Scegli un link pubblico segreto oppure la protezione con password, quando disponibili; la password deve avere almeno otto caratteri. Copia il link generato solo dopo che la modifica è stata salvata correttamente.

Apri il link in una sessione del browser separata, senza il tuo account. Controlla il sottoinsieme di ticket, i campi e i contenuti collegati che un visitatore può vedere. Il link pubblico concede accesso in sola lettura alla vista, non appartenenza o permessi di modifica nel progetto.

Le schede condivise espongono titoli e proprietà visualizzate, compresi nomi degli assegnatari, categorie, nomi degli obiettivi, scadenze, ricorrenza ed eventuali link a piattaforme Git remote. La proiezione pubblica esclude le descrizioni dei ticket, i contenuti dei piani di implementazione e gli indirizzi email dei membri. Le etichette del padre e delle relazioni possono mostrare identificativi di ticket del progetto fuori dal filtro della vista. Controlla nomi e identificativi oltre alle colonne visibili; nascondere una proprietà della scheda non è uno strumento generale per oscurare contenuti riservati.

![Finestra di condivisione di una vista con accesso privato selezionato.](/documentation/it/work-share-view.png)

### Revocare e verificare {#revoke-view}

Torna ai controlli di condivisione e rendi la vista privata per revocarne la pubblicazione, poi conferma con **Interrompi condivisione**. Condividendo di nuovo si crea un nuovo link. Apri di nuovo il vecchio link senza autenticarti e controlla che l’accesso sia negato. La revoca non recupera copie o screenshot già salvati dal visitatore.

I link segreti delle viste usano il percorso di pubblicazione dei link privati e mantengono `noindex`. Questa regola limita la ricerca tramite motori di ricerca, ma non è una password. Mantieni privato il link se contiene informazioni sensibili e usa la protezione con password quando opportuno. Non confondere una vista condivisa dell’utente con la documentazione ufficiale indicizzata.

Se il risultato anonimo differisce dalle aspettative, controlla la vista salvata e la configurazione prima di inoltrare il link. Verifica nuovamente l’ambito dopo aver cambiato filtri o contenuti collegati.
