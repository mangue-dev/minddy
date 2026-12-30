---
{
  "id": "code-work",
  "locale": "it",
  "title": "Lavoro sul codice e pull request",
  "shareHighlights": [
    {
      "text": "pull request",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Affida un ticket al tuo agente di codice con il pulsante Agente e minddy MCP, poi rivedi e unisci la pull request collegata.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: it text updated from en revision 33 with the same changes; facts as reviewed in en: #external-coding-agents step 3 now says **Launch the agent on** a computer online sends the prompt at once, keeps it in the message field when that computer cannot start the agent (CLI signed out, no repository folder), and opens the issue's running conversation with the prompt in its field instead, checked against lib/code-agent/code-draft.ts, lib/use-my-code-sessions.ts (openDraft), components/code-agent/code-new-session.tsx and components/code-agent/code-sessions-pane.tsx; #link-work points to the Agent menus of notebook and page tasks and sections; rest of the article unchanged; no figure recaptured, the existing figure shows a pull request diff; quoted labels taken from messages/it.json); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/it.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/it.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/it.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1227 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 33, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it Agent button sentences translated from en, labels taken from messages/it.json; agent review, not human acceptance); agent:claude-code (it pull request header button sentences of #review-pull-requests translated from en, labels taken from messages/it.json; agent review, not human acceptance); agent:claude-code (it MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it card menu Merge clause, translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1069 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1037 section translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1133 sentence translated from English; self-reviewed; agent review, not human acceptance); agent:claude-code (it sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Affidare un ticket a un agente di codice esterno",
    "Revisionare una pull request collegata"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/review-pull-requests-workflow.webp",
      "alt": "Scheda Modifiche della PR dimostrativa aperta, con la riga Sicurezza che indica Nessuna segnalazione, il diff di greeting e l’avviso di autorizzazione GitHub non disponibile.",
      "caption": "PR dimostrativa che rimane aperta, non unita. Il diff rimuove gli spazi intorno al nome e usa World quando il valore è vuoto. Questa istanza non può richiedere l’autorizzazione dell’utente su GitHub: lo stato di disponibilità non concede il permesso di unione né dimostra che la CI del fornitore sia riuscita.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

minddy tiene traccia del lavoro; il tuo agente di codice, come Claude Code, Codex o Cursor, modifica il codice. Affida il ticket con il suo pulsante **Agente**, lascia che l’agente legga e aggiorni il ticket tramite minddy MCP, poi rivedi in minddy la pull request collegata prima dell’unione. Numo non scrive codice, non apre branch e non esegue test.

## Affidare un ticket a un agente di codice esterno {#external-coding-agents}

Collega prima il tuo agente a minddy MCP, così potrà leggere il piano e aggiornarne le attività; consulta [Collegare un assistente esterno a minddy MCP](/docs/minddy-mcp#external-minddy-mcp). L’agente viene eseguito sul tuo computer o nel suo servizio, con il suo abbonamento o i suoi costi API. minddy non gli fornisce l’accesso al repository.

1. Apri il ticket e descrivi comportamento atteso, vincoli e verifiche di accettazione. Quando il lavoro comprende più passaggi, scrivi o rivedi il piano nella scheda Piano.
2. Fai clic sul pulsante **Agente** in alto a destra del pannello del ticket. Apre un menu delle destinazioni a cui può andare il prompt, ciascuna con le stesse scelte: **Genera un piano** (o **Rivedi il piano** se esiste già) per definire il lavoro senza scrivere codice, **Implementa il ticket** per avviare la modifica, **Verifica l'implementazione** per far controllare all’agente il lavoro concluso rispetto al piano e ai commenti, oppure **Personalizzato…** per scrivere un’istruzione tua. Le stesse destinazioni compaiono nel menu del clic destro della scheda del ticket.
3. Scegli la destinazione. **Avvia un agente** apre una finestra che chiede il computer, l’agente e il suo modello, poi una conversazione con l’[agente di codice](/docs/code-agent#start-code-conversation) di minddy nella modalità Code dell’assistente, e invia subito il prompt. Se il tuo agente sta già lavorando sul ticket, si apre invece la sua conversazione, con il prompt nel campo del messaggio. **Apri in Claude Code**, con il nome di ogni app di agente collegata a minddy MCP, apre il prompt in quell’app; consulta [Prompt brevi e apertura nell'app del tuo agente](#short-prompts-and-sending). **Copia come prompt** lo copia, da incollare nel tuo agente, nella copia di lavoro del repository. Affidare un prompt non esegue alcun modello di IA di minddy e non consuma la quota di IA.
4. Segui l’avanzamento del piano nel ticket mentre l’agente ne aggiorna le attività tramite MCP. Rispondi alle sue domande nell’agente, oppure aggiungi le decisioni al ticket perché il prompt successivo le includa.

Quando il tuo agente ha commentato il ticket tramite MCP e dopo arrivano altri commenti, compresi quelli importati da una pull request collegata, sopra il campo del commento compare il pulsante **Gestisci N nuovi commenti**. Apre le stesse destinazioni del pulsante **Agente**. Il prompt chiede all’agente di leggere quei commenti tramite MCP e di gestirli uno per uno; non li copia. Una risposta sotto un commento dell’agente resta in attesa finché l’agente non risponde in quel thread, anche se nel frattempo commenta altrove nel ticket; il prompt indica quei thread e chiede all’agente di rispondere al loro interno. Su una board, la scheda del ticket mostra quanti commenti sono in attesa, un clic su quel numero affida lo stesso prompt alla prima destinazione e ogni destinazione del menu del clic destro della scheda offre **Gestisci i nuovi commenti**.

Il contenuto del prompt, il nome di branch suggerito e le regole di lingua sono descritti in [Affidare un ticket al tuo agente di codice](/docs/issues#copy-issue-prompt).

### Prompt brevi e apertura nell'app del tuo agente {#short-prompts-and-sending}

Non appena un agente è collegato all'MCP di minddy nel tuo account, i prompt dei ticket diventano brevi: indicano il ticket e chiedono all'agente di leggerlo con `minddy_get_issue`, passando il brief dell'attività. Il risultato inizia con quel brief, cioè la procedura che altrimenti porta il prompt completo: lo stato del piano, il branch da proseguire, che cosa salvare e riferire. Senza un agente collegato, minddy copia il prompt completo. Un prompt per **Avvia un agente** è sempre breve, perché quell’agente lavora tramite l'MCP di minddy. I prompt delle pull request, delle attività del taccuino e delle procedure guidate di configurazione restano completi.

Quando Claude Code, Codex o Cursor è collegato all'MCP di minddy, il menu **Agente** offre **Apri in Claude Code**, **Apri in Codex** o **Apri in Cursor** per ciascuno di essi. Non c'è nulla da attivare. Il prompt si apre nell'app desktop dell'agente come bozza che controlli e invii tu. Viene anche copiato, nel caso l'app non si apra, e un prompt troppo lungo per l'app viene solo copiato. Nel layout mobile, minddy non offre alcuna app e copia il prompt. Nell'app desktop di minddy, l'apertura in un'app richiede una versione che la supporti; una versione precedente offre solo la copia.

### Mantenere il lavoro collegato al ticket {#link-work}

Quando il repository è collegato al progetto, inserisci l’identificatore del ticket nel nome del branch, nel titolo della pull request o in una riga `Fixes MIN-42`. minddy collega allora la pull request al ticket, e i prompt successivi chiedono all’agente di proseguire la pull request aperta sul suo branch. Per collegare un ticket a mano, usa **Collega un ticket** sulla pull request: la palette dei comandi si apre sui ticket del progetto e quello scelto viene collegato dopo la conferma. La sua ricerca accetta un identificatore o parole del titolo, e una descrizione mostra anche ticket del progetto trovati [per significato](/docs/navigation#search-by-meaning) sotto **Correlati per significato**.

Da una board, fai clic con il tasto destro su un ticket e scegli **Collega a una pull request** per selezionare nella palette dei comandi una delle pull request aperte del suo progetto, bozze comprese. La voce compare solo quando quel progetto ne ha almeno una a cui il ticket non è ancora collegato. Con più ticket selezionati, **Azioni** offre la stessa scelta per l’intera selezione, e **Collega gli altri ticket a #N** quando alcuni hanno già la pull request N; anche il clic destro su uno dei ticket selezionati offre **Collega gli altri ticket a #N**. **Collega a una pull request** collega i ticket selezionati che non hanno ancora quella pull request; **Scollega N ticket dalle loro pull request** rimuove tutti i collegamenti della selezione, dopo la tua conferma. I collegamenti compaiono subito sulle schede, e ogni scheda passa subito allo stato che le sue pull request implicano, per esempio **In revisione** finché una è aperta; un collegamento rifiutato scompare quando la board si aggiorna. Una scheda con una pull request aperta mostra il suo numero, colorato in base allo stato, e il suo stato di unione, lo stesso indicatore di **Revisione del codice**; quando l’unione automatica è attiva, il suo tooltip aggiunge **Unione automatica** dopo lo stato. Passa il puntatore sul numero, o sull’etichetta della pull request in cima al pannello del ticket, per vedere repository, stato e titolo della pull request e, finché è aperta o in bozza, lo stato dei suoi controlli. Fai clic sulla scheda per aprire la pull request.

Quando un ticket ha una pull request collegata, il suo menu del clic destro raccoglie le azioni di quella pull request in un sottomenu **Pull request**. **Visualizza pull request** apre la pull request in un [pannello laterale](#review-pull-requests) sopra il tabellone. **Unisci** compare quando la pull request è aperta e pronta per l’unione e il tuo account del fornitore può scrivere nel repository; apre la consueta conferma di unione della pull request sopra la pagina in cui ti trovi, dove scegli il metodo e il messaggio di commit, oppure usi **Unisci con Numo**. **Abilita unione automatica** compare finché la pull request non può ancora essere unita e il repository consente l’unione automatica; **Disabilita unione automatica** la sostituisce quando l’unione automatica è attiva. **Collega a una pull request** collega il ticket a un’altra pull request aperta del progetto. **Scollega dalla pull request**, separata e in rosso in fondo al sottomenu, rimuove il collegamento dopo la tua conferma.

In **Impostazioni account → Ticket → Avviare un ticket**, **Avvia il ticket o l'attività quando ne copio il prompt** porta in corso un ticket o un’attività del taccuino non ancora avviati quando ne affidi il prompt di implementazione, qualunque sia la destinazione. Lascia l’opzione disattivata se copi i prompt solo per leggerli. Le attività e le sezioni del taccuino delle attività e delle pagine offrono le stesse destinazioni dai loro menu **Agente**; consulta le guide del [taccuino delle attività](/docs/task-notebook#task-notebook) e delle [Pagine](/docs/pages#page-editor).

### Ticket con più pull request {#several-pull-requests}

Un ticket può avere più pull request, in qualsiasi stato. Il pannello del ticket le elenca tutte sotto **Pull request**, prima quelle aperte e le bozze. Fai clic su una pull request per aprirla. L’icona del link in quella riga collega un’altra pull request aperta del progetto, e **Scollega la pull request #N**, accanto a ciascuna, rimuove il suo collegamento dopo la tua conferma, senza cambiare lo stato del ticket. La scheda, la parte superiore del pannello e il sottomenu **Pull request** ne mostrano una sola: quella aperta o in bozza aggiornata più di recente, oppure l’ultima aggiornata quando sono tutte concluse.

Lo stato del ticket tiene conto di tutte. Finché una è aperta, il ticket è **In revisione**; quando restano solo bozze, è **In corso**. Un’unione lo porta a **Completato** quando nessuna delle altre è aperta o in bozza, e non riapre un ticket che hai già impostato su **Completato**. Quando l’ultima viene chiusa senza unione, il ticket passa a **Completato** se nel frattempo un’altra è stata unita. Una pull request aperta in seguito riporta il ticket in revisione.

### Lavoro inviato senza pull request {#commits-without-pull-request}

minddy segue anche il lavoro inviato direttamente al repository collegato, con la stessa convenzione dell’identificatore:

- Un commit il cui messaggio cita `MIN-42`, su qualsiasi branch, viene collegato al ticket e lo porta a **In corso** se non era ancora iniziato. Uno stesso commit può citare più ticket.
- Un commit che arriva sul branch predefinito con una parola di chiusura davanti all’identificatore, come `Fixes MIN-42`, `Closes MIN-42` o `Resolves MIN-42`, porta il ticket a **Completato**. Una semplice menzione sul branch predefinito non lo completa.
- Un branch inviato il cui nome contiene l’identificatore, come `min-42-keyboard-navigation`, porta il ticket a **In corso**.

Il pannello del ticket elenca questi commit sotto **Commit**, con titolo, autori, data e SHA breve, e questi branch sotto **Branch**; ogni riga porta alla forge. Un autore che fa parte del progetto e ha collegato quell’account della forge compare con il suo nome e avatar minddy; chiunque altro compare con il suo account della forge. Un commit firmato da più persone mostra tutti i suoi autori. L’attività del ticket registra ogni push in una riga, per esempio «ha inviato 3 commit». Per dare a un branch il nome di un ticket, apri il menu delle azioni del ticket e scegli **Copia il nome del branch**.

Una pull request ha la priorità. I commit inviati sul branch di una pull request aperta o in bozza, e il commit prodotto dalla sua unione, appartengono a quella pull request: sono elencati lì, e lo stato del ticket segue la pull request. Un commit di chiusura inviato al di fuori di essa completa il ticket non appena nessuna delle sue pull request è aperta o in bozza. Questo vale per i ticket collegati alla pull request: un commit di quel branch che nomina un altro ticket resta lavoro proprio di quel ticket. Un commit non fa mai arretrare un ticket, non lo fa uscire da **Annullato** o **Duplicato** e non sostituisce uno stato più avanzato. Una pull request chiusa non riporta a **Da fare** un ticket che un commit ha completato mentre la pull request era aperta.

Quando il messaggio di un commit non cita il ticket, collega il commit a mano: apri il menu delle azioni del ticket, scegli **Collega un commit** e incolla lo SHA del commit o il suo URL sulla forge. Seleziona **Questo commit completa il ticket** per contarlo come commit di chiusura. Il collegamento cambia lo stato come un commit inviato, e l’attività lo registra, per esempio «ha collegato il commit 8963588». Il lavoro passato da una pull request si collega con quella pull request: un commit di una pull request collegata al ticket viene rifiutato, e il messaggio indica la pull request. Per scollegare un commit, seleziona **Scollega commit** sulla sua riga sotto **Commit** e conferma; il ticket mantiene il suo stato. Numo collega e scollega un commit quando glielo chiedi, e un agente connesso tramite l’MCP di minddy usa `minddy_link_commit` e `minddy_unlink_commit`.

minddy vede un commit dopo che è stato inviato; il lavoro che esiste solo sul tuo computer non viene seguito. Se un push è passato inosservato, minddy rilegge il branch predefinito ogni 15 minuti, e anche quando l’apertura di **Revisione del codice** aggiorna le pull request del repository. I commit riscritti da un rebase o da un push forzato restano in elenco. Su GitHub, l’installazione di minddy deve accettare l’evento Push; finché non lo fa, le impostazioni **Git** del progetto mostrano un link per accettare su GitHub i permessi aggiornati di minddy, e i push su un branch non vengono visti; su GitLab, minddy attiva gli eventi di push sull’hook di progetto che gestisce. Un agente collegato tramite l’MCP di minddy legge i commit e i branch che citano un ticket, compresi quelli delle sue pull request, nel campo `code_work` di `minddy_get_issue`; cambiare lo stato a mano li lascia collegati. Quando un commit di chiusura o una pull request unita ha completato il ticket, un agente che scrive un altro stato con `minddy_update_issues` lo lascia completato, a meno che passi `reopen: true` perché hai chiesto di riaprire il lavoro.

## Revisionare una pull request collegata {#review-pull-requests}

Apri la pull request collegata a un ticket, oppure cercala nell’elenco delle pull request. Se un progetto collega più repository, ogni riga dell’elenco indica il suo. Serve comunque accesso al repository: essere membri del progetto non concede permessi sulla piattaforma Git.

Fuori da **Revisione del codice**, una pull request si apre in un pannello laterale sopra la pagina in cui ti trovi: da un ticket, una menzione, un link, una conversazione, la Home, la **Posta in arrivo** o la palette dei comandi. Lì puoi fare tutto ciò che offre la sua pagina intera, poi chiudere il pannello e riprendere da dove eri. Il pannello è stretto come quello del ticket, quindi lo stato della pull request e la sua unione si trovano nel menu **Azioni della pull request** (`…`). **Espandi** apre la pagina intera in **Revisione del codice**. Un commento iniziato resta quando espandi o chiudi il pannello, finché non ricarichi minddy. Per aprire invece la pagina intera in una nuova scheda, tieni premuto ⌘ o Ctrl mentre fai clic su una pull request in un ticket.

Quando apri un link a una pull request da un commento, una pagina o una risposta di Numo, la pull request si apre in minddy se il suo repository è collegato a uno dei tuoi progetti. Il link mostra l’icona del suo stato; passaci sopra il puntatore per vedere il titolo e la CI. Per aprirla sulla piattaforma Git da un commento o una risposta, tieni premuto ⌘ o Ctrl mentre fai clic.

Leggi descrizione e attività, quindi file modificati e blocchi del diff. Apri le conversazioni irrisolte e rispondi nel relativo thread anziché creare un commento scollegato. Per restituire al tuo agente i commenti ancora da risolvere, apri **Visualizza conversazioni** e usa **Correggi tutto**, oppure **Correggi** sotto una conversazione. Come il pulsante **Agente**, ciascuno apre un menu con **Avvia un agente**, ogni app collegata e **Copia come prompt**. Il pulsante in alto in una pull request aperta affida l’intera pull request: in ogni destinazione del suo menu, **Rivedi la pull request** chiede al tuo agente di segnalare i problemi senza modificare nulla, e **Personalizzato…** accoglie le tue istruzioni. In **Avvia un agente**, le scrivi nella finestra di avvio. Quando un controllo non riesce, una conversazione resta irrisolta o il branch è in conflitto o non aggiornato, il pulsante diventa **Correggi la pull request** e ogni destinazione offre per prima questa correzione: chiede al tuo agente di correggere tutto. Altrimenti il pulsante mostra **Avvia un agente** nell’app desktop di minddy e **Agente** altrove. I contrassegni dei file letti registrano l’avanzamento della lettura, ma non costituiscono un’approvazione del fornitore. Controlla commit, risultati CI e ticket collegati per confermare che la modifica proposta copra il lavoro richiesto.

Quando l’agente di codice ha lavorato sulla pull request, la pagina elenca quelle conversazioni in **Conversazioni di agenti**, sotto i check e le revisioni; fai clic su una per aprirla. Quella in cui la [**Correzione automatica**](/docs/code-agent#code-agent-auto-fix) è attiva per questa pull request viene per prima e indica **Monitora questa pull request**, finché la correzione automatica si ferma oppure la pull request viene unita o chiusa. L’elenco contiene le tue conversazioni e quelle che il progetto può leggere: la conversazione personale di un altro membro non compare.

In una descrizione, in un commento o nel diff di un’immagine, fai clic su un’immagine per aprirla a tutta finestra; il diff di un’immagine apre separatamente i lati **Prima** e **Dopo**. Usa **Chiudi** o Esc per tornare alla pull request.

Menziona `@numo` in un commento della pull request per chiedere a Numo una revisione in sola lettura in una conversazione. Numo legge la pull request e risponde; non esegue push di commit. Una menzione scritta sulla piattaforma Git conta solo se il suo autore è collegato al proprietario o a un Membro (non a un lettore) di un progetto che collega il repository, e il relativo consumo viene addebitato al proprietario di quel progetto.

Ciò che viene scritto su una pull request o merge request collegata compare anche nei commenti di ogni ticket a cui è collegata: i commenti della conversazione, il messaggio di una revisione inviata e i commenti sul codice con il file, la riga e, su GitHub, l’estratto a cui si riferiscono, con le risposte raggruppate sotto. I commenti dei bot restano sulla pull request, tranne quelli sul codice. Una modifica aggiorna la copia, e un commento eliminato su GitHub appare come eliminato; GitLab non segnala le eliminazioni. Ogni volta che una pull request viene collegata a un ticket, a mano o perché il suo branch, il titolo o la descrizione nomina il ticket, i commenti che ha già vengono importati con la data in cui sono stati scritti, anche se precedente alla creazione del ticket. Rispondi sotto uno di questi commenti per rispondere sulla pull request con il tuo account Git, come nella vista della pull request; una conversazione sul codice mostra anche **Risolta** o **Obsoleto** e propone **Risolvi** o **Riapri**. Le copie in sé non si possono modificare in minddy.

![Scheda Modifiche della PR dimostrativa aperta, con la riga Sicurezza che indica Nessuna segnalazione, il diff di greeting e l’avviso di autorizzazione GitHub non disponibile.](/documentation/it/review-pull-requests-workflow.webp)

### Analisi di sicurezza {#security-scan}

Quando si apre una pull request in un repository collegato a un progetto, un piccolo modello di IA legge il codice modificato e cerca rischi di sicurezza, come un’injection, un controllo di accesso mancante, un segreto esposto o una crittografia debole. A ogni nuovo commit, minddy rilegge solo i file con modifiche nuove e conserva il risultato per gli altri. Analizza una bozza quando è pronta per la revisione. Il risultato è la riga **Sicurezza**, la prima delle proprietà della pull request. Resta in minddy: nulla viene pubblicato su GitHub o GitLab, e l’analisi non blocca mai l’unione.

La riga mostra **Analisi in corso**, poi **Nessuna segnalazione** o quanti file verificare. Fai clic per leggere, per ogni file segnalato, il tipo di rischio e una breve spiegazione, e fai clic sul percorso di un file per aprirlo in **Modifiche**. Usa **Ignora** per una segnalazione che hai verificato: resta ignorata finché quelle righe non cambiano. Per affidare le segnalazioni a un agente, apri nello stesso punto il menu **Agente** e scegli **Avvia un agente**, un’app collegata o **Copia come prompt**. Finché resta un file da verificare, il menu del pulsante in cima alla pull request offre la stessa cosa: **Correggi i rischi di sicurezza**. Il prompt dice che provengono da un piccolo modello che a volte sbaglia: l’agente verifica prima ognuna e non modifica nulla in caso di falso allarme. In una conversazione in cui la [**Correzione automatica**](/docs/code-agent#code-agent-auto-fix) è attiva per la pull request, minddy le invia da solo.

**Nessuna segnalazione** non significa che il codice sia sicuro. Il modello può segnalare codice corretto e non vedere problemi reali, quindi continua a revisionare la pull request come al solito. Legge solo i file di codice, senza test, documenti, immagini, lockfile, traduzioni e file generati. Una pull request grande viene letta in più parti, e ciò che non è rientrato in un’analisi viene letto al commit successivo. I file che l’analisi non ha potuto leggere sono contati sotto il risultato, e la riga mostra allora **Nessuna segnalazione, analisi parziale** se nel resto non è emerso nulla.

L’analisi usa l’IA dell’autore della pull request quando il suo account GitHub o GitLab è collegato all’account minddy di un membro del progetto, lettori esclusi. Altrimenti, o quando l’IA dell’autore non può eseguirla, usa quella del proprietario del progetto. Serve un **Modello di decisione** in [**Decisioni**](/docs/ai-settings-and-usage#ai-keys-and-models), nelle impostazioni IA di quella persona. L’IA di chi ha [nascosto il progetto](/docs/projects#hide-project) non viene mai usata. Quando nessuna delle due può eseguirla, la riga mostra **Non analizzata** e il motivo. minddy analizza una pull request al massimo 20 volte al giorno.

Per disattivare l’analisi, il proprietario del progetto apre la scheda **Git** delle impostazioni del progetto e disattiva **Cerca rischi di sicurezza nelle pull request**. La riga scompare allora dalle pull request del progetto.

### Revisione e unione {#decision}

Usa **Richiedi una revisione** per scegliere un reviewer quando serve un secondo controllo. Controlla stato di bozza o pronto per revisione, discussioni aperte, revisioni richieste e regole di unione del fornitore.

Esegui l’unione solo dopo i controlli e le revisioni richiesti, con un account del fornitore autorizzato. **Unisci con Numo** lascia a Numo la stesura del titolo e della descrizione del commit di unione a partire dalla pull request, poi esegue l’unione non appena sono pronti. Il messaggio rientra nel tuo utilizzo dell’IA e compare nella cronologia di utilizzo come **Messaggio di unione di una pull request**. Quando hai esaurito l’utilizzo dell’IA, Numo non scrive nulla e la pull request non viene unita: uniscila senza Numo. Mentre il fornitore esegue l’unione, lo stato di unione mostra **Unione in corso…**; la pull request risulta unita solo quando il fornitore lo conferma. Il fornitore può comunque rifiutare un’azione visibile. Se lo stato mostrato è obsoleto, aggiorna e controlla la piattaforma prima di ripetere un’azione. Un’anteprima collegata richiede un deployment reale del fornitore.

Fai clic con il tasto destro su una pull request dell’elenco per cambiarne lo stato, unirla o affidarla a un agente senza aprirla. Una pull request aperta offre **Converti in bozza** e **Chiudi pull request**, una bozza offre **Pronta per la revisione** e **Chiudi pull request**, e una chiusa offre **Riapri**; ogni cambio chiede una conferma. Una pull request unita non offre alcun cambio di stato. Le azioni di scrittura compaiono solo quando il tuo account del fornitore può scrivere nel repository e restano non disponibili finché il menu non ha riletto la pull request. **Unisci** compare quando la pull request è aperta, non è una bozza ed è pronta per l’unione; apre la pull request sulla sua consueta conferma di unione. Una pull request aperta elenca anche le destinazioni del pulsante in alto, ciascuna con **Rivedi la pull request**, **Personalizzato…** e, quando un controllo fallisce, una conversazione non è risolta, oppure il branch ha conflitti o non è aggiornato, **Correggi la pull request** per prima. In questi casi compare anche **Correggi con Numo**: invia un prompt a Numo con la pull request come contesto. Numo può leggere la pull request, rispondere a una conversazione di revisione che non richiede modifiche al codice e risolvere le conversazioni già gestite dal branch, ma non modifica il codice e non esegue push di commit; per le modifiche al codice, usa **Correggi la pull request**. Permessi e possibilità di unione vengono verificati di nuovo alla conferma.
