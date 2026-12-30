---
{
  "id": "workflows",
  "locale": "it",
  "title": "Workflows",
  "summary": "Fai seguire un metodo al tuo agente di codice fino a un risultato: scegli un workflow, leggi la scheda del risultato, scrivi i tuoi, condividili, importali o programmali.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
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
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (it MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1284 article written with the locale glossary and register, UI labels taken from messages/it.json; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Seguire un metodo con l’agente di codice"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/it/workflows-collection.webp",
      "alt": "Raccolta dei workflow del progetto Aurora: prima il suo, poi i dieci forniti da minddy.",
      "caption": "La raccolta, con dati di esempio.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        937
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/it/workflows-result.webp",
      "alt": "Scheda del risultato di un workflow: un parere, due argomenti a favore, uno contro, una proposta e i pulsanti per creare un ticket o salvare una pagina.",
      "caption": "Una scheda del risultato, con dati di esempio.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

Un workflow è un metodo che l’[agente di codice](/docs/code-agent) segue con te, passo dopo passo, fino a un risultato: un parere su un’idea, un rapporto sulla sicurezza, una pull request. minddy ne fornisce dieci, e ogni progetto può avere i propri. L’agente viene eseguito come in qualsiasi altra conversazione, sul tuo computer e con il tuo abbonamento.

## Usare un workflow {#workflows}

Nella pagina **Agenti**, apri **Workflows** in cima alla barra laterale, sopra le tue conversazioni. Prima ci sono i workflow del progetto, poi quelli forniti da minddy. Puoi filtrarli per **Riflettere**, **Verificare**, **Migliorare** e **Capire**.

Una scheda apre la finestra del workflow: i suoi passaggi, cosa ottieni e se modifica il codice. Scegli **Usa** per allegarlo al messaggio, scrivi cosa deve guardare l’agente e invia. Il messaggio può restare vuoto se il workflow basta. In una conversazione già iniziata, digita `/` e scegli il workflow.

minddy fornisce questi workflow:

| Workflow | Cosa fa l’agente | Modifica il codice |
| --- | --- | --- |
| **Mettere alla prova un’idea** | Legge il progetto, fa fino a tre domande, sostiene la tesi opposta e conclude: procedere, ridurre o rinunciare. | No |
| **Revisione della sicurezza** | Cerca le falle, prova a smentire ciascuna e corregge quelle la cui correzione è sicura. | Sì |
| **Revisione dell’interfaccia** | Trova ciò che ostacola in una schermata, poi lo corregge. | Sì |
| **Provare a romperlo** | Prova i casi che nessuno ha previsto e segnala i bug che è riuscito a riprodurre. | No |
| **Esplorare un rifacimento** | Confronta più approcci prima di toccare il codice. | No |
| **Spiegare il progetto** | Racconta a chi è appena arrivato com’è organizzato il codice. | No |
| **Trovare i rallentamenti** | Prima misura, poi corregge ciò che costa di più e misura di nuovo. | Sì |
| **Testare ciò che conta** | Aggiunge i test delle parti più rischiose e verifica che ognuno rilevi un errore. | Sì |
| **Rivedere i testi** | Rende i testi dell’interfaccia più chiari e più brevi, in tutte le lingue del progetto. | Sì |
| **Convertire le skill** | Trasforma in workflow le skill dei tuoi repository che scegli. | No |

Un workflow che modifica il codice consegna il lavoro in una pull request.

![Raccolta dei workflow del progetto Aurora: prima il suo, poi i dieci forniti da minddy.](/documentation/it/workflows-collection.webp)

## Leggere il risultato {#workflow-result}

La conversazione termina con una scheda del risultato: una frase con la conclusione, poi ciò che la sostiene, come argomenti, riscontri, opzioni da confrontare o misure. I ticket, le pagine e le pull request che l’agente ha creato o modificato vi compaiono con il loro stato attuale.

I pulsanti sotto la scheda dipendono da ciò che resta da fare. **Crea il ticket** e **Salva come pagina** conservano il risultato nel progetto, **Rivedi la pull request** apre le modifiche proposte e **Ripeti ogni mese** trasforma in routine un workflow che vale la pena ripetere. Dopo la scheda puoi continuare a scrivere all’agente.

![Scheda del risultato di un workflow: un parere, due argomenti a favore, uno contro, una proposta e i pulsanti per creare un ticket o salvare una pagina.](/documentation/it/workflows-result.webp)

## Creare o modificare un workflow {#create-workflow}

Il proprietario e i membri del progetto possono scriverne i workflow; i lettori possono solo usarli. Scegli **Nuovo workflow** nella raccolta e descrivi il metodo con parole tue. L’agente guarda il progetto, chiede ciò che manca, poi salva il workflow. Non c’è nessun modulo da compilare. Puoi anche chiedere un workflow in qualsiasi conversazione con un agente collegato al [server MCP di minddy](/docs/minddy-mcp), senza aprire la raccolta.

Per modificarne uno, apri la sua finestra, scegli **Modifica** nel menu **…** e di’ cosa deve cambiare. La scheda del risultato elenca ciò che l’agente ha aggiunto, cambiato o tolto. **Annulla le modifiche** ripristina la versione precedente, purché nessuno abbia modificato il workflow nel frattempo. **Provalo** avvia una conversazione con il workflow. I workflow forniti da minddy non si possono modificare.

Un workflow può citare i file e i comandi del progetto. Non metterci segreti: ogni membro può leggerlo, e può essere condiviso.

## Convertire le skill dei tuoi repository {#convert-skills}

Se i tuoi repository contengono già delle [skill](/docs/repository-skills), usa **Convertire le skill**. L’agente chiede quali progetti includere, legge le loro skill e consiglia quelle che vale la pena convertire. Dopo la tua scelta, riscrive ognuna come workflow nel progetto del suo repository. Per questo devi essere proprietario o membro di quel progetto.

Le regole che un agente deve applicare durante un altro lavoro, come le convenzioni di codice, stanno meglio in una skill. Le skill restano invariate nel repository, e le loro modifiche successive non arrivano al workflow. Usa di nuovo **Convertire le skill** per aggiornarlo.

## Condividere e importare un workflow {#share-workflow}

Nella finestra di un workflow del progetto, scegli **Condividi**, poi **Crea un link**. Chiunque abbia il link può leggere l’intero metodo e il tuo nome, senza un account minddy, e aggiungerne una copia al proprio progetto. Le tue conversazioni, i tuoi risultati e il nome del progetto non vengono mostrati. **Disattiva il link** chiude la pagina per sempre; le copie già fatte restano dove sono. **Scarica il file** ti dà lo stesso metodo in un `SKILL.md`, il formato delle [skill del repository](/docs/repository-skills).

Per importarne uno, scegli **Importa** nella raccolta, poi incolla un link minddy o l’indirizzo di un `SKILL.md` in un repository GitHub pubblico, oppure trascina il file. Scegli il progetto, poi **Vedi il workflow**. minddy mostra il testo completo sotto **Le istruzioni che l’agente seguirà** e le skill che cita e che il repository del progetto non ha. Non viene aggiunto nulla finché non confermi.

Un workflow importato dà istruzioni a un agente che agisce sul tuo computer, con i permessi che gli concedi. Leggi il testo completo prima di aggiungerlo, e importa solo da persone di cui ti fidi. La copia appartiene al tuo progetto: le modifiche successive dell’originale non la raggiungono.

## Seguire un workflow in una routine {#workflow-routine}

Il proprietario di un progetto può far seguire un workflow a orari fissi: apri il menu accanto a **Usa**, poi **Trasforma in routine**. Il resto si configura come qualsiasi [routine che esegue un agente di codice](/docs/scheduled-routines#code-agent-routines). I workflow che vale la pena ripetere sono proposti anche nella pagina **Routine** del progetto, in **Workflows**.

Durante un’esecuzione non c’è nessuno a rispondere, quindi l’agente non fa mai domande: sceglie l’opzione più prudente e annota nella scheda ciò che resta da decidere a te.

Una routine conserva la propria copia di un workflow del progetto. Quando qualcuno modifica il workflow, la pagina della routine mostra **Una nuova versione attende la tua approvazione**, e le esecuzioni continuano con la copia finché il proprietario non sceglie **Rivedi**, poi **Usa questa versione**. I workflow forniti da minddy vengono sempre seguiti nella versione attuale.

## Eliminare un workflow {#delete-workflow}

Nella finestra di un workflow del progetto, apri il menu **…** e scegli **Elimina**. Il workflow va nel [cestino](/docs/trash-and-recovery) e il suo link smette di funzionare. Le routine che lo seguono continuano con la loro copia.
