---
{
  "id": "views",
  "locale": "it",
  "title": "Viste e filtri",
  "shareHighlights": [
    {
      "text": "filtri",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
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
  "revision": 16,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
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
      "content/knowledge/productivity.md",
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 16,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/it.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1089 share path and revocation sentences, translated from the English revision 15 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (it MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: it changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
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
      "src": "/documentation/it/work-view-filters.webp",
      "alt": "Menu Filtri con il campo di ricerca, Crea con Numo, i sottomenu delle proprietà e Ordina.",
      "caption": "Cerca un valore di filtro, apri il sottomenu di una proprietà o scegli un ordine. Con Crea con Numo descrivi invece i filtri che vuoi.",
      "revision": 16,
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
      "src": "/documentation/it/work-share-view.webp",
      "alt": "Primo passaggio della condivisione di una vista: la scelta tra Password e Chiunque abbia il link.",
      "caption": "La condivisione di una vista inizia dalla scelta di chi può aprire il link. Le viste condivise sono sempre in sola lettura.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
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

Una vista salva filtri e ordinamento del lavoro a cui hai accesso, senza creare una copia dei ticket. Condividerla è un’azione separata, e il tabellone **I miei ticket** non è condivisibile. Per una vista idonea del progetto, verifica il contenuto visibile al visitatore prima di distribuire il link.

## Salvare una vista del proprio lavoro {#views-and-filters}

Parti dal tabellone di un progetto. Usa filtri, ordinamento e controlli di visualizzazione per scegliere il lavoro necessario. Controlla l’ambito prima di salvare: una vista personale e una vista di progetto non hanno lo stesso confine di accesso. **I miei ticket**, il tabellone che riunisce i tuoi ticket di tutti i progetti, ha una sola vista: modificane lì i filtri e scegli **Salva** per mantenerli. Le viste che crei appartengono al tabellone di un progetto.

Filtra per proprietà supportate, come stato, assegnatario, priorità, categorie o obiettivo. Ordina il risultato per rendere chiara la prossima azione. Nel kanban, i ticket restano raggruppati per stato; cambiare una vista non ne modifica stato o assegnazione. Senza un proprio filtro di stato, un tabellone mostra solo **Backlog**, **Da fare**, **In corso** e **In revisione**. Seleziona **Completato** o **Annullato** nel filtro **Stato** per mostrare queste colonne; una vista conserva il filtro di stato salvato con essa.

Con l’ordinamento **Manuale**, trascina una scheda nella sua colonna per cambiarne la posizione. Da tastiera, porta il focus sulla scheda e premi Maiusc+F10, oppure fai clic destro: **Riordina** offre **Sposta su**, **Sposta giù** e **Sposta in cima**. **I miei ticket** offre la stessa voce, tranne nella scheda **Ciclo**, il cui ordine è calcolato per te.

Nel menu **Filtri**, ogni proprietà apre un sottomenu. Scrivi nel campo di ricerca del menu per trovare un valore in qualsiasi proprietà; ogni risultato indica la proprietà a cui appartiene, ad esempio **Priorità › Alta**. Su un tabellone in cui Numo è disponibile, **Crea con Numo** compare per primo nel menu e passa in fondo all’elenco appena scrivi: sceglilo per inviare a Numo ciò che hai scritto, e Numo aggiorna i filtri della vista corrente. Se lo scegli senza aver scritto nulla, apre il campo di scrittura di Numo.

Salva la vista con un nome che ne descriva lo scopo, selezionala di nuovo nella barra delle viste in cima al tabellone (un menu su uno schermo stretto) e verifica i filtri. Modifica o rimuovi la vista salvata quando cambia il suo scopo. **Elimina vista** chiede una conferma, e un tabellone conserva sempre almeno una vista propria. Condividere una vista è un’operazione di pubblicazione separata con proprie regole di permessi e revoca.

![Menu Filtri con il campo di ricerca, Crea con Numo, i sottomenu delle proprietà e Ordina.](/documentation/it/work-view-filters.webp)

### Risolvere risultati vuoti o inattesi {#view-recovery}

Controlla tutti i filtri, il progetto attivo e la tua appartenenza quando mancano ticket previsti. Rimuovi i filtri restrittivi prima di supporre che i dati siano stati eliminati. Dopo una modifica, un ticket può legittimamente uscire da una vista filtrata. Cerca il suo identificativo, oppure seleziona **Completato** e **Annullato** nel filtro **Stato** di un tabellone di progetto senza altri filtri, per controllare i valori salvati.

Una vista salvata non è una copia dei ticket. Eliminare la vista rimuove quella configurazione, mentre eliminare i ticket selezionati cambia il lavoro del progetto sottostante.

## Condividere e revocare una vista in sola lettura {#share-a-view}

Per condividere la vista sullo schermo, scegli **Condividi** nell’intestazione di un tabellone di progetto idoneo, apri la scheda che porta il nome della vista e scegli **Condividi vista**; [il pannello di condivisione del progetto](/docs/projects#share-panel) descrive quel pannello. Puoi anche fare clic con il tasto destro sulla scheda di qualsiasi vista nella barra delle viste e scegliere **Condividi vista**. Devi essere il proprietario o un Membro; i lettori mantengono le proprie viste personali ma non possono condividere viste. Una vista personale all’interno del progetto può essere condivisa solo dal proprio utente. Il tabellone **I miei ticket** non può essere condiviso. Controlla filtri e contenuti visibili prima di pubblicare. Scegli un link pubblico segreto oppure la protezione con password, quando disponibili; la password deve avere almeno otto caratteri. Copia il link generato solo dopo che la modifica è stata salvata correttamente. Quando il link esiste già, Condividi vista ne apre le impostazioni: chi può aprirlo, il link stesso e le visite degli ultimi 30 giorni.

Apri il link in una sessione del browser separata, senza il tuo account. Controlla il sottoinsieme di ticket, i campi e i contenuti collegati che un visitatore può vedere. Il link pubblico concede accesso in sola lettura alla vista, non appartenenza o permessi di modifica nel progetto.

Chi visita il link ottiene il tabellone del progetto in sola lettura, limitato ai ticket che i filtri della vista conservano. I ticket in **Triage** non compaiono mai. Può aprire un ticket e leggerne la descrizione insieme alle proprietà della scheda: categorie, nomi degli obiettivi, scadenze, ricorrenza ed eventuali link a piattaforme Git remote. Vede anche chi ha creato un ticket, a chi è assegnato e la sua attività: chi ha cambiato stato, priorità, impegno, assegnatario, categorie, scadenza o ricorrenza, e quando. Una modifica del titolo o della descrizione è elencata senza il testo. Piani di implementazione, commenti, risorse, pull request e indirizzi email dei membri restano nel progetto. Un link aperto segue il tabellone: ricarica i ticket, le colonne e l’ordine della vista ogni 15 secondi. Un ticket padre o una relazione compare solo se entrambi i ticket sono nella vista. Leggi le descrizioni dei ticket conservati dalla vista prima di condividerla; nascondere una proprietà della scheda non toglie quel contenuto dal link.

![Primo passaggio della condivisione di una vista: la scelta tra Password e Chiunque abbia il link.](/documentation/it/work-share-view.webp)

### Revocare e verificare {#revoke-view}

Quando la bacheca di collaborazione del progetto è attiva, **Includi nella bacheca di collaborazione** dà al link una scheda sulla bacheca. L’interruttore si trova nell’ultimo passaggio della procedura e nelle impostazioni del link. [Aggiungere pagine, database e viste alla bacheca di collaborazione](/docs/feedback#feedback-pages-and-views) descrive ciò che vedono i visitatori.

Apri di nuovo **Condividi vista**, dal pannello **Condividi** o con un clic destro sulla scheda della vista, seleziona **Interrompi condivisione** e conferma. Nelle Impostazioni del progetto, la scheda **Condivisione** elenca tutti i link del progetto; il menu di una vista apre lì le stesse impostazioni del link con **Modifica** e permette di disattivare il link. Condividendo di nuovo si crea un nuovo link. Apri di nuovo il vecchio link senza autenticarti e controlla che l’accesso sia negato. La revoca non recupera copie o screenshot già salvati dal visitatore.

I link segreti delle viste usano il percorso di pubblicazione dei link privati e mantengono `noindex`. Questa regola limita la ricerca tramite motori di ricerca, ma non è una password. Mantieni privato il link se contiene informazioni sensibili e usa la protezione con password quando opportuno. Non confondere una vista condivisa dell’utente con la documentazione ufficiale indicizzata.

Se il risultato anonimo differisce dalle aspettative, controlla la vista salvata e la configurazione prima di inoltrare il link. Verifica nuovamente l’ambito dopo aver cambiato filtri o contenuti collegati.
