---
{
  "id": "scheduled-routines",
  "locale": "it",
  "title": "Routine",
  "shareHighlights": [
    {
      "text": "Routine",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Avvia Numo con una pianificazione, un evento di ticket, un feedback o una nuova voce di database: crea una routine, aggiungi condizioni e controlla le esecuzioni.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 26,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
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
      "content/knowledge/productivity.md",
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 26,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-983 passages, UI labels checked against messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Pianificare e controllare una routine Numo"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/scheduled-routines-workflow.webp",
      "alt": "Modalità Programmato ed Evento, un gruppo di condizioni, icone dell’app e pulsanti informativi discreti.",
      "caption": "Dimostrazione locale dell’editor effettivo degli attivatori. Nessuna routine è stata salvata o eseguita.",
      "revision": 26,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Creare una routine {#scheduled-routines}

Solo il proprietario del progetto può creare, modificare o attivare una routine. Le routine appartengono a un progetto: apri il progetto, poi **Routine** nella sua barra laterale. Senza alcuna routine selezionata, la pagina mostra il campo di testo di Numo e alcune routine di esempio; il **+** in cima all’elenco porta anche lì. Descrivi la routine nel campo di testo, cosa deve fare Numo e quando, e inviala: la conversazione con Numo occupa la pagina, Numo chiede ciò che manca e configura la routine in quel progetto. Un esempio in **In evidenza**, **Triage**, **Solleciti**, **Resoconti** o **Pianificazione** riempie il campo con le sue istruzioni, che puoi modificare prima di inviare. Gli esempi che lavorano sul codice, in **Code** e in parte in **In evidenza**, e quelli in **Workflows** [avviano invece un agente di codice](#code-agent-routines). Per configurarla da te, scegli **Parti da zero** e scrivi le istruzioni per Numo. Menziona ticket, pagine o obiettivi pertinenti. Senza un fornitore di IA, la pagina non ha il campo di testo e un esempio apre **Parti da zero** con le sue istruzioni. Ogni esecuzione ha una conversazione Numo privata, una cronologia e gli strumenti minddy. Le routine organizzano e seguono il lavoro, ad esempio un triage settimanale, una revisione dei ticket fermi o un riepilogo settimanale. Numo non modifica il codice del repository: per farlo, [avvia un agente di codice](#code-agent-routines).

In **Parti da zero**, lascia **Chat** per una routine eseguita da Numo, poi scegli **Programmato** o **Evento**. Gli arrivi in un database sono un’opzione dell’elenco degli eventi.

- **Programmato:** frequenza giornaliera, settimanale o mensile, ora e il tuo fuso orario. Controlla l’anteprima della prima esecuzione.
- **Evento:** creazione di ticket, ingresso in uno stato specifico, una colonna della bacheca che si svuota, assegnazione, commento su un ticket seguito, ricezione di feedback o una nuova voce di database. Seleziona stato, persona o ticket quando richiesto. L’attivatore di stato comprende i ticket creati direttamente in quello stato. L’assegnazione richiede un cambio effettivo della persona assegnata. Un commento scritto da un lettore non avvia una routine sui commenti.

Per agire quando una colonna resta senza ticket, scegli **Una colonna si svuota**, poi la **Colonna** da tenere d’occhio: per esempio Da fare, con un’istruzione che sposta lì cinque ticket dal backlog. La routine si avvia quando l’ultimo ticket del progetto lascia quello stato, anche se va nel cestino. Conta tutti i ticket del progetto, qualunque siano i filtri della tua bacheca. Spostare fuori più ticket insieme la avvia una sola volta. Creare o riaprire un ticket nella colonna, o modificare un ticket di un’altra colonna, non la avvia; nemmeno una colonna già vuota quando crei la routine. Le condizioni si applicano all’ultimo ticket uscito. Se un ticket entra nella colonna durante il ritardo o mentre le condizioni sono in attesa, l’attesa viene annullata.

Per un arrivo in un database, scegli **Nuova voce nel database** nell’elenco degli eventi, poi un database di pagine del progetto. Creazione, duplicazione, importazione di database o spostamento nel database contano come arrivo. Ripristinare una voce non crea un nuovo arrivo.

Le **Condizioni** sono facoltative: senza filtri, ogni evento corrispondente può avviare la routine. Imposta il ritardo separatamente in **Momento di avvio**. I piccoli pulsanti informativi spiegano l’attesa e il ritardo. I selettori usano gli stessi indicatori di stato, priorità, categoria e persona di minddy. Usa le frecce e Invio; gli elenchi lunghi includono la ricerca.

Se necessario, imposta un’attesa dopo l’evento da 0 a 120 minuti. Conserva il fuso orario nel contesto di Numo. Le routine di evento e database attendono arrivi futuri senza una prossima data pianificata. L’elaborazione automatica richiede lo scheduler dell’istanza; l’avvio manuale resta disponibile. Senza scheduler, il progetto non offre **Nuova routine** e una routine in pausa non si può riprendere.

## Costruire condizioni che possono attendere {#conditions}

Usa **Aggiungi condizione** per creare un solo gruppo di massimo 16 condizioni. Scegli **Tutte le condizioni** (E) o **Qualsiasi condizione** (O) per l’intero gruppo. Seleziona stato, persona assegnata, categoria, priorità o impegno; per un database, la sua proprietà tipizzata. Scegli un operatore compatibile e un valore. Persone, categorie e database devono appartenere al progetto. Non è possibile aggiungere gruppi annidati. Le regole annidate salvate mantengono la propria logica; se non possono essere mostrate come un singolo gruppo equivalente, **Sostituisci condizioni** le elimina per creare un gruppo nuovo.

Esempio: ingresso in Triage, con tutte le condizioni che richiedono la categoria Backend e la priorità Alta. Un ticket che arriva senza categoria resta in attesa. Aggiungere Backend in seguito può avviare l’esecuzione. Un’attesa già consumata non può avviare una seconda esecuzione. Uscire dallo stato specificato la annulla; rientrarvi ne crea una nuova. Anche una riassegnazione sostituisce l’attesa precedente.

Una voce senza la proprietà richiesta attende una modifica che soddisfi il filtro. Eliminare una proprietà referenziata o cambiarne il tipo mostra un errore di filtro: correggi le condizioni prima di proseguire. L’attesa si applica anche quando il filtro diventa vero più tardi. La ricezione di feedback include contenuti privati e in revisione; Numo non li pubblica e non aggira la moderazione.

![Modalità Programmato ed Evento, un gruppo di condizioni, icone dell’app e pulsanti informativi discreti.](/documentation/it/scheduled-routines-workflow.webp)

## Avviare un agente di codice secondo un programma {#code-agent-routines}

Una routine può avviare [Claude Code, Codex, Antigravity o un altro agente di codice](/docs/code-agent) su uno dei tuoi computer al posto di Numo, per lavorare sul codice stesso: per esempio aggiornare le dipendenze ogni lunedì, o correggere i test falliti durante la settimana. In **Parti da zero**, scegli **Code** e scrivi le istruzioni. Poi scegli il computer, la cartella, l’agente, il suo [account](/docs/code-agent#code-agent-accounts) se ne ha più di uno, il suo modello e il suo ragionamento. **Worktree** è attivo all’inizio, quindi un’esecuzione non tocca ciò a cui stai lavorando nella cartella del progetto. In una routine esistente, il proprietario passa da **Chat** a **Code** accanto a **Cosa esegue questa routine** e modifica queste scelte in **Agente e computer**.

Per partire da un esempio, scegli **Code** nella pagina **Routine** del progetto: una scheda apre **Parti da zero** con le istruzioni, il giorno e l’ora già compilati, e puoi cambiare tutto. **Workflows** mostra i workflow che vale la pena ripetere, quelli del progetto e quelli di minddy. Aprine uno per leggerne i passaggi, poi scegli **Trasforma in routine**.

- **Attivazione:** un agente di codice viene eseguito solo secondo un programma. Se scegli **Code** in una routine avviata da un evento, il suo programma sostituisce quell’attivazione.
- **Computer:** uno dei tuoi, con minddy o il suo runner in versione 0.60.3 o successiva. Un computer che un membro condivide con te non può eseguire le tue routine.
- **Workflow seguito:** facoltativo. L’agente segue allora [uno dei tuoi workflow](/docs/workflows#workflow-routine) a ogni esecuzione, e le istruzioni possono restare vuote.
- **Utilizzo:** ogni esecuzione usa il tuo abbonamento all’agente, non l’IA di minddy, quindi non c’è un **Limite di spesa**.
- **Configurazione:** la fai tu. Numo e le connessioni MCP non possono creare una routine di questo tipo, né cambiarne le istruzioni o l’attivazione.

L’agente ha accesso completo al computer e non c’è nessuno a rispondergli. Non aspetta mai un’autorizzazione o una risposta: sceglie l’opzione più ragionevole e lo dice alla fine. Programma solo istruzioni che lasceresti eseguire senza sorveglianza, in un repository di cui ti fidi. Vedi [Limitare ciò che l’agente può raggiungere](/docs/code-runner#runner-limit-access).

Un’esecuzione parte solo se il computer è acceso, con l’app desktop aperta o il runner attivo. Altrimenti mostra **In attesa del computer** e parte quando il computer torna disponibile. Se ne sono state perse diverse, viene eseguita solo l’ultima. Dopo 7 giorni, o subito se **Recupera un’esecuzione persa** è disattivato, mostra **Persa: il computer era spento**. **Esegui ora** richiede che il computer sia online.

Apri un’esecuzione nella cronologia della routine per leggere la sua conversazione e continuarla. Solo tu puoi aprirla, e non compare nella pagina **Agenti** né nell’assistente. Gli altri membri vedono quando la routine è stata eseguita e com’è finita. Ricevi un avviso solo se un’esecuzione non riesce: per sapere delle altre, chiedi all’agente di aprire una pull request o di commentare un ticket.

## Gestire e verificare le esecuzioni {#runs}

Apri la routine per esaminare le attese, modificare istruzioni o attivatore, metterla in pausa o leggere le esecuzioni. Nella sua pagina, il proprietario scrive l'istruzione direttamente (viene salvata mentre scrivi e resta uguale nelle tue schede e nei tuoi dispositivi aperti, anche quando Numo la riscrive), apre **Attivazione** per modificarla, sceglie il **Limite di spesa** e passa tra **Attiva** e **In pausa** dal badge di stato in alto. Pausa, eliminazione e cambi di configurazione invalidano le attese. La riattivazione ascolta eventi futuri senza riprodurre vecchi arrivi. L’avvio manuale funziona con ogni attivatore senza attendere il suo evento e consuma budget.

Fai clic con il tasto destro su una routine dell’elenco per aprire la sua ultima esecuzione senza selezionarla prima; **Apri l’ultima esecuzione** resta non disponibile se la routine non è mai stata eseguita. Dallo stesso menu il proprietario del progetto può anche scegliere **Esegui ora**, **Metti in pausa** o **Riattiva**, **Modifica** o **Sposta nel cestino**. **Riattiva** non è disponibile quando l’istanza non può pianificare routine. Gli altri membri vedono solo le voci che non modificano la routine. Per creare una routine, fai clic con il tasto destro su **Routine** nella barra laterale del progetto e scegli **Nuova routine**: la pagina si apre sul campo di testo.

Tieni premuto Maiusc e fai clic sulle routine dell’elenco per selezionarne più di una; un clic nello spazio vuoto dell’elenco annulla la selezione. **Azioni** nella barra mobile, o Command+K su macOS o Ctrl+K sugli altri sistemi, esegue ora le routine selezionate di cui sei proprietario, le mette in pausa o le riattiva, o le sposta nel cestino dopo una conferma; le routine dei progetti che non ti appartengono restano invariate, e ogni esecuzione consuma utilizzo. **Chiedi a Numo** apre Numo con tutte le routine selezionate nel suo contesto.

Ogni esecuzione usa il budget IA del proprietario con un limite predefinito del 15 % del budget mensile, comprendendo ogni chiamata a Numo di quell’esecuzione. Apri la conversazione per leggere origine e risultato. Un’esecuzione funziona senza di te e non fa mai domande: quando una scelta non spetta a Numo, come spostare nel cestino o fare il merge, te la lascia in un messaggio. Scrivi istruzioni che non aspettano la tua risposta. Un’esecuzione pianificata o avviata con **Esegui ora** può chiamare le tue [connessioni MCP](/docs/numo#numo-mcp-connections); una avviata da un evento o da una nuova voce di database no, perché qualsiasi azione nel progetto può attivarla. Quando un passaggio non si può fare, per esempio perché una connessione dà errore, l’esecuzione indica i controlli che non ha fatto e ti lascia un messaggio. Esamina i risultati salvati prima di cambiare il limite o riprovare. Quando la proprietà viene [trasferita](/docs/projects#transfer-ownership), le routine dell’ex proprietario nel progetto vengono sospese e non possono avviare nuovo lavoro; il nuovo proprietario crea le routine che devono proseguire.

Un’esecuzione che termina normalmente non ti invia notifiche. Quando trova qualcosa su cui devi intervenire, Numo ti lascia un [messaggio](/docs/notifications-and-inbox#notifications-and-inbox) che apre l’elemento interessato. Ogni esecuzione legge cosa hanno trovato le ultime cinque esecuzioni della routine e i messaggi che ti hanno lasciato: la stessa scoperta ti arriva una volta sola, e di nuovo solo se cambia. Ricevi una notifica automatica quando un’esecuzione non riesce, viene interrotta o esaurisce il budget, e quando un’esecuzione pianificata o avviata da un evento non può partire. L’interruttore **Routine** nelle [impostazioni delle notifiche](/docs/notifications-and-inbox#notification-preferences) controlla queste notifiche, e **Messaggi di Numo** controlla i messaggi.

Un’occorrenza programmata parte solo mentre lo scheduler dell’istanza è in esecuzione. Se l’istanza era ferma all’orario previsto, o il computer di un’istanza locale era in sospensione, l’occorrenza viene eseguita una volta al ritorno dell’istanza, e la sua esecuzione indica **Eseguita in ritardo: l’istanza non era in esecuzione all’orario previsto**. Più occorrenze perse danno una sola esecuzione in ritardo, non una ciascuna. Su un’istanza che gira sul tuo computer, i campi della cadenza di una routine lo ricordano.

Le automazioni di progetto delle versioni precedenti non vengono più eseguite e non sono convertite in routine. Leggi la [guida alla transizione](/docs/automation-settings) per ricreare un workflow come routine.

Il limite si applica quando è disponibile un budget mensile incluso; una modalità illimitata con chiave personale non riceve un budget mensile artificiale. Un’istanza self-hosted non ha un budget incluso, quindi le sue routine non mostrano il **Limite di spesa**.
