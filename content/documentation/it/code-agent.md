---
{
  "id": "code-agent",
  "locale": "it",
  "title": "Agente di codice",
  "summary": "Esegui Claude Code, Codex o OpenCode dall’app desktop di minddy: avvia una conversazione su un ticket, una pull request o un progetto, segui il lavoro dell’agente e rispondi alle sue richieste.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "desktop",
      "web",
      "mobile"
    ],
    "evidence": [
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (it translated from en revision 1, labels taken from messages/it.json; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Eseguire un agente di codice dall’app desktop",
    "Seguire o proseguire una conversazione di codice"
  ],
  "figures": [],
  "requiredFigures": []
}
---

L’app desktop di minddy può eseguire l’agente di codice installato sul tuo computer, Claude Code, Codex o OpenCode, e mostrarne il lavoro come una conversazione. L’agente funziona come in un terminale, con il tuo account, le tue impostazioni e il tuo abbonamento; minddy mostra che cosa fa, gli passa i tuoi messaggi e le tue risposte e conserva la conversazione insieme al ticket o alla pull request di cui si occupa. Per affidare invece il lavoro a un agente fuori da minddy, consulta [Lavoro sul codice e pull request](/docs/code-work#external-coding-agents).

## Configurare l’agente sul tuo computer {#code-agent-setup}

Ti servono l’app desktop di minddy e almeno uno tra Claude Code, Codex e OpenCode installato sullo stesso computer.

1. Apri **Impostazioni account → Codice**. In **Agenti di codice**, ogni CLI mostra la sua versione e se hai effettuato l’accesso. Fai clic su **Accedi** accanto a quella senza accesso: il suo login si apre in un terminale. Completalo lì, poi fai clic su **Verifica di nuovo**. minddy non vede mai le tue credenziali. Per OpenCode, **Aggiungi un fornitore** apre il terminale per aggiungere un fornitore di modelli; i suoi modelli compaiono poi nel selettore dei modelli.
2. Apri **Impostazioni del progetto → Generale** del progetto. In **Questo computer**, fai clic su **Scegli cartella** accanto a **Cartella del repository** e scegli la cartella in cui è clonato il repository del progetto. La cartella deve trovarsi in un repository git. Il suo percorso resta su questo computer e non viene mai inviato a minddy; ogni membro sceglie la propria. **Dimentica** la scollega.

Ogni conversazione riceve gli strumenti MCP di minddy senza alcuna configurazione, così l’agente può leggere e aggiornare il ticket. Compaiono in **Impostazioni account → MCP → App connesse**, uno per computer e per CLI, dove puoi revocarli. Se l’agente non riesce a raggiungere minddy, la conversazione lo segnala e l’agente lavora senza quegli strumenti.

## Avviare una conversazione {#start-code-conversation}

- **Su un ticket**: fai clic su **Agente** in alto a destra del pannello del ticket, scegli **Avvia l'agente**, poi il tipo di lavoro. L’assistente si apre in modalità **Code**, con il prompt nel campo del messaggio: controllalo, poi invialo. Se il tuo agente sta già lavorando su quel ticket, si apre invece la sua conversazione.
- **Su una pull request**: fai clic su **Avvia un agente** in alto in una pull request aperta. Il primo messaggio chiede all’agente di leggere la pull request e di riferire prima di modificare qualsiasi cosa. Una pull request proveniente da un fork non può essere estratta e mostra un messaggio.
- **Dall’assistente**: apri l’assistente, seleziona **Code**, poi scrivi un messaggio. Il progetto compare a sinistra sotto il campo del messaggio, l’agente a destra.

Sotto il campo del messaggio, il pulsante dell’agente apre le sue opzioni: **Modello e ragionamento**, l’**Harness** (Claude Code, Codex o OpenCode) e i **Permessi**. **Chiedi prima** chiede conferma per qualsiasi azione oltre la lettura, **Auto** esegue le azioni di routine e chiede per quelle rischiose, **Accesso completo** esegue tutto senza chiedere. Finché non ne scegli uno, l’agente usa le tue impostazioni. **Modalità rapida** compare per i modelli che la offrono. Puoi cambiare modello, ragionamento e permessi durante una conversazione; si applicano dal messaggio successivo. L’harness resta fisso una volta avviata la conversazione. Le tue scelte vengono mantenute per la conversazione successiva, su questo computer e sugli altri in cui accedi.

### Dove lavora l’agente {#code-agent-worktrees}

Prima del primo messaggio, minddy prepara un worktree git nella cartella del repository, in `.minddy/worktrees/`, che git ignora. Un ticket riceve un worktree su un branch che porta il suo nome, come `min-42-login`, condiviso da tutte le sue conversazioni e da quelle delle sue pull request. Una pull request senza ticket ne riceve uno sul suo branch di origine, e una conversazione avviata dall’assistente ha un proprio branch. Da lì in poi è l’agente a decidere che cosa fare con git; minddy non esegue commit né push.

## Seguire e guidare l’agente {#follow-code-turn}

La conversazione mostra il testo dell’agente e una riga per ogni azione, come un comando **eseguito**, un file **modificato** o uno strumento **chiamato** su un server, con l’output del comando raccolto sotto. Un sottoagente compare come un blocco con le proprie azioni. Quando l’agente tiene un elenco di attività, **Attività dell'agente** resta sopra il campo del messaggio con il suo avanzamento. Una percentuale sotto il campo del messaggio indica quanto è pieno il contesto dell’agente; quando l’agente riassume la conversazione per liberare contesto, una riga lo segnala. Dopo un turno, i file che ha creato, modificato o eliminato compaiono sotto la sua risposta; fai clic su uno per vederne il diff.

Usa **Interrompi** per fermare un turno. Mentre l’agente lavora puoi continuare a scrivere: **Invia quando l'agente ha finito** mette il messaggio in coda (**In coda**, con **Rimuovi dalla coda**), e il pulsante di invio lo aggiunge al turno in corso (**Invia ora**) oppure, se l’agente non lo accetta, prima lo ferma (**Ferma l'agente e invia**). Digita `/` per vedere i comandi propri dell’agente. Puoi allegare file a un messaggio; l’agente li riceve insieme al messaggio.

Quando la finestra non è in primo piano, una notifica di sistema ti avvisa che l’agente ha finito, si è fermato per un errore o aspetta una tua risposta.

### Rispondere a domande e richieste di permesso {#code-agent-approvals}

Quando l’agente fa una domanda o ha bisogno del permesso per usare uno strumento, una scheda prende il posto del campo del messaggio. Rispondi alla domanda, oppure scegli **Consenti** o **Nega**. Una richiesta che l’agente ha smesso di attendere, dopo un’interruzione, compare come scaduta.

## Pull request {#code-agent-pull-requests}

Quando sei pronto, chiedi all’agente di eseguire il commit, il push e di aprire una pull request; minddy non lo fa al suo posto. Appena la forge segnala la pull request, minddy la trova dal branch della conversazione, la mostra nella conversazione e la collega al ticket, come per qualsiasi branch che porta il nome di un ticket. Rivedila e uniscila come descritto in [Revisionare una pull request collegata](/docs/code-work#review-pull-requests).

## Leggere o proseguire da un altro dispositivo {#code-agent-other-devices}

Ogni membro del progetto può leggere una conversazione in tempo reale, con chi l’ha avviata e l’agente, il modello e i permessi che usa. Le conversazioni di un ticket, e quelle delle sue pull request, si trovano nella scheda **Code** del pannello del ticket. Su una board, una scheda mostra l’avatar di ogni membro il cui agente ci sta lavorando, e il suo tooltip indica se quell’agente sta lavorando o aspetta una risposta. Solo chi ha avviato una conversazione può scriverci; gli altri vedono una riga che lo indica.

Una conversazione viene eseguita sul computer che l’ha avviata. Finché l’app desktop è aperta su quel computer, puoi proseguirla dal web o dal telefono: inviare messaggi, interrompere un turno e rispondere alle richieste. Quando quel computer è offline, altrove la conversazione è di sola lettura. Le nuove conversazioni si avviano solo nell’app desktop.

## Pulire i worktree {#code-agent-worktree-cleanup}

minddy rimuove da solo un worktree quando le sue pull request sono unite o chiuse, quando il suo ticket è chiuso, oppure dopo 30 giorni di inutilizzo. Conserva i worktree con modifiche non salvate in un commit o in cui un agente sta lavorando, e il branch resta sempre. **Impostazioni account → Codice → Worktree** li elenca con lo spazio che occupano su disco: **Pulisci ora** avvia subito la pulizia, e il pulsante di rimozione ne elimina uno dopo una conferma. Il messaggio successivo nella sua conversazione ricrea il worktree.

**Utilizzo e fatturazione** mostra, in **Agenti di codice**, l’utilizzo del piano riportato da ogni agente con cui hai effettuato l’accesso, quando fai clic su **Mostra l’utilizzo degli agenti di codice**. Il lavoro dell’agente viene conteggiato nel suo piano, non nella quota di IA di minddy.

## Quando l’agente non si avvia {#code-agent-troubleshooting}

- L’agente non è installato o non hai effettuato l’accesso su questo computer: apri **Impostazioni account → Codice**, installalo o accedi, poi fai clic su **Verifica di nuovo**.
- **Nessuna cartella del repository per questo progetto su questo computer**: scegli la cartella in **Impostazioni del progetto → Generale → Questo computer**.
- **Impossibile preparare il worktree.**: segue il messaggio di git. Controlla la cartella del repository, poi invia di nuovo il messaggio.
- Non è stato possibile riprendere la sessione precedente: la sessione precedente dell’agente non esiste più, quindi la conversazione prosegue in una nuova, senza il contesto precedente.
- L’agente non offre più il modello della conversazione: scegline un altro.
