---
{
  "id": "secrets",
  "locale": "it",
  "title": "Segreti",
  "summary": "Conserva le password, i token e i file che servono a un progetto, scegli chi può aprirli e fanne conservare uno da un agente.",
  "topic": "Progetti e ticket",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "W20"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "components/settings/project-secrets-section.tsx",
      "components/settings/secret-dialogs.tsx",
      "lib/project-secrets.ts",
      "lib/server/project-secrets.ts",
      "lib/server/project-secret-content.ts",
      "lib/server/secret-uploads.ts",
      "lib/server/mcp/secret-tools.ts",
      "lib/server/mention-access.ts",
      "lib/server/code-sessions/secret-redaction.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1277: new article, checked against the listed evidence and walked through on a local build against the preview database: adding, showing, copying and downloading a secret, history, access given and removed, a mention with and without access, creation by an agent through minddy_create_secret; replacing, deleting, the ownership transfer and what other members read of an agent conversation covered by tests; figure captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (it MIN-1277 article translated from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Condividere password e file .env"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/it/project-secrets.webp",
      "alt": "Scheda Segreti del progetto Aurora: un file, una chiave e un token ancora senza valore, poi l’elenco delle persone, con il proprietario e un interruttore per ciascuna delle altre due.",
      "caption": "La scheda Segreti come la vede il proprietario, con dati di esempio.",
      "revision": 1,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        496
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-secrets"
  ]
}
---

I segreti di un progetto sono le password, i token e i piccoli file, come `.env`, che servono al suo lavoro. minddy li conserva cifrati nelle impostazioni del progetto, per il proprietario e le persone che sceglie. Non li inserisce nei siti web e non li scrive sui tuoi computer: li copi o li scarichi quando ti servono.

## Aggiungere un segreto {#secrets}

Apri il progetto, poi le sue impostazioni, poi **Segreti**. Scegli **Nuovo segreto**, dagli un nome, quindi incolla il suo valore o seleziona **Scegli un file**. La nota è facoltativa: usala per dire dove serve il segreto o come rinnovarlo. Tutte le persone con accesso leggono il nome e la nota, quindi non scriverci mai il valore.

Un segreto contiene al massimo 256 KB, e un progetto 100 segreti.

Se la scheda dice che l’istanza non può conservare segreti, il suo amministratore deve prima impostare `MINDDY_DATA_ROOT_KEY`. Consulta [Crittografia dello spazio di lavoro](/docs/workspace-encryption).

## Aprire un segreto {#open-secret}

Il pulsante sulla riga di un segreto copia il suo valore, o lo scarica se è un file. Il menu accanto offre **Mostra** per un testo, **Modifica** per il nome e la nota, e **Cronologia**.

**Cronologia** indica chi ha aggiunto il segreto, sostituito il suo valore e aperto quest’ultimo, con le date. Mostrare, copiare e scaricare contano tutti come apertura.

## Scegliere chi ha accesso {#secret-access}

In **Chi ha accesso**, il proprietario attiva o rimuove l’accesso di ogni persona del progetto. Riguarda tutti i segreti del progetto, compresi quelli aggiunti in seguito o da qualcun altro. Un singolo segreto non si può condividere.

![Scheda Segreti del progetto Aurora: un file, una chiave e un token ancora senza valore, poi l’elenco delle persone, con il proprietario e un interruttore per ciascuna delle altre due.](/documentation/it/project-secrets.webp)

| Persona | Cosa può fare |
| --- | --- |
| Proprietario | Aprire, aggiungere, modificare, sostituire ed eliminare i segreti, e scegliere chi ha accesso |
| Membro con accesso | Aprire, aggiungere, modificare, sostituire ed eliminare i segreti |
| Lettore con accesso | Aprire i segreti e leggere la loro cronologia |
| Chiunque altro nel progetto | Vedere a chi chiedere l’accesso, ma non i nomi né il numero dei segreti |

L’accesso finisce quando la persona lascia il progetto o ne viene rimossa, e non torna se vi entra di nuovo. Dopo un [trasferimento di proprietà](/docs/projects#transfer-ownership), il nuovo proprietario ha accesso e può ridarlo al precedente se serve.

Rimuovere l’accesso di una persona non recupera ciò che ha già copiato o scaricato. Cambia le password e i token importanti presso il servizio che li ha emessi, poi sostituisci il loro valore in minddy.

## Far conservare un segreto da un agente {#agent-secrets}

Un agente collegato all’[MCP di minddy](/docs/minddy-mcp) può conservare un segreto quando glielo chiedi, per esempio «Metti il `.env` di questo progetto nei suoi segreti minddy». Ti servono l’accesso ai segreti e un ruolo diverso da Lettore.

L’agente chiama `minddy_create_secret`, che crea il segreto senza il suo valore e restituisce un indirizzo. Il suo terminale invia poi il file a quell’indirizzo, valido una sola volta e per 10 minuti. Il valore quindi non è né nella chiamata allo strumento né nella sua risposta. Se però l’agente apre o stampa il file, il suo fornitore di IA ne riceve il contenuto: chiedigli di inviarlo senza leggerlo.

In una conversazione collegata a un ticket, gli altri membri del progetto non vedono né il nome né l’indirizzo nelle chiamate dell’agente. Leggono però ciò che tu e l’agente vi scrivete.

Finché il valore non arriva, il segreto mostra **Ancora senza valore**. Se l’agente non l’ha inviato, scegli **Aggiungi il valore** o chiedigli un nuovo indirizzo.

Un agente non può elencare, leggere, sostituire o eliminare i segreti. Quello che gira su [un computer condiviso con un progetto](/docs/code-agent#code-agent-share) non può aggiungerne. Numo non ha accesso ai segreti.

## Menzionare un segreto {#mention-secret}

In un ticket, un commento o una pagina del progetto, digita `@` e scegli il segreto. La menzione apre la scheda **Segreti**. Non contiene il valore e non dà accesso a nessuno.

Le persone con accesso vedono il nome del segreto. Le altre vedono **Non disponibile**. Agenti, esportazioni e notifiche leggono la parola «Secret» al posto del nome.

## Sostituire o eliminare un segreto {#replace-secret}

**Sostituisci il valore** elimina il valore attuale e mantiene il nome, la cronologia e le menzioni del segreto. **Elimina** rimuove il segreto, il suo valore e la sua cronologia. minddy non conserva alcun valore precedente, e un segreto eliminato non passa dal cestino: nessuna delle due azioni si può annullare.

## Cosa protegge la cifratura {#secret-protection}

Il nome, la nota, il nome del file e il valore vengono cifrati con la chiave del progetto prima di raggiungere il database, anche su un’istanza in cui la cifratura dei contenuti è disattivata. Una copia del solo database non ne rivela nessuno. La dimensione di un valore, le date e chi ha accesso restano leggibili.

Il server decifra un segreto per le persone con accesso. La cifratura non protegge da chi controlla il server e la sua chiave radice, né da chi usa una sessione che hai lasciato aperta.

I segreti non sono inclusi nell’esportazione dell’account né in un [trasferimento tra istanze](/docs/transfer-between-instances): copiali tu prima di lasciare un’istanza. Su un’istanza self-hosted non si possono leggere senza la chiave radice: conservala insieme ai tuoi backup.
