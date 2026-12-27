---
{
  "id": "api-and-webhooks",
  "locale": "it",
  "title": "API, webhook e SSO del feedback",
  "shareHighlights": [
    {
      "text": "API",
      "tone": "sky",
      "icon": "api"
    },
    {
      "text": "feedback",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Crea ticket o feedback tramite l’API di integrazione, verifica i webhook firmati e autentica i visitatori del feedback con SSO.",
  "topic": "Concetti tecnici",
  "type": "guide",
  "audiences": [
    "integrator"
  ],
  "workflows": [
    "T07",
    "F06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 12,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/feedback/integration-contract.ts",
      "lib/server/integration-auth.ts",
      "lib/server/integrations.ts",
      "app/api/v1/issues/route.ts",
      "app/api/v1/feedback/route.ts",
      "app/api/v1/feedback/[id]/vote/route.ts",
      "lib/feedback/sso-jwt.ts",
      "app/f/[token]/sso/route.ts",
      "lib/server/feedback/posts.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "lib/capabilities.ts",
      "components/integrations/create-integration-wizard.tsx"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1238: regenerating an integration key, in #integration-api-and-webhooks; checked against lib/server/integrations.ts, lib/server/webhooks.ts, lib/server/mcp/tools.ts and components/project-integrations.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: integrations on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, lib/feedback/integration-contract.ts (usage.reachability), lib/server/integration-prompt.ts, lib/server/mcp/tools.ts and components/integrations/create-integration-wizard.tsx; covered by lib/feedback/integration-contract.test.ts and lib/server/integration-prompt.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1238 passage written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "integration-troubleshooting",
    "minddy-mcp"
  ],
  "aliases": [
    "integration-api-and-webhooks",
    "feedback-ingestion-and-sso"
  ],
  "tags": [
    "Creare ticket o feedback e ricevere webhook firmati",
    "Collegare la raccolta di feedback e il SSO",
    "Collegare acquisizione feedback e SSO"
  ],
  "figures": [
    {
      "id": "integration-api-and-webhooks-flow",
      "kind": "diagram",
      "src": "/documentation/it/integration-api-and-webhooks-flow.svg",
      "alt": "Schema: Server conserva chiave integrazione. POST ticket o feedback con tipo corretto. Proprietario sceglie destinazione webhook. Ricevente verifica HMAC grezzo e UUID.",
      "caption": "Segui le fasi in questo ordine. Server conserva chiave integrazione. `POST` ticket o feedback con tipo corretto. Proprietario sceglie destinazione webhook. Ricevente verifica HMAC grezzo e UUID.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Server conserva chiave integrazione"
          },
          {
            "title": "`POST` ticket o feedback con tipo corretto"
          },
          {
            "title": "Proprietario sceglie destinazione webhook"
          },
          {
            "title": "Ricevente verifica HMAC grezzo e UUID"
          }
        ]
      }
    },
    {
      "id": "feedback-ingestion-and-sso-workflow",
      "kind": "diagram",
      "src": "/documentation/it/feedback-ingestion-and-sso-workflow.svg",
      "alt": "Sequenze distinte di acquisizione backend e SSO browser con segreti diversi.",
      "caption": "La chiave di acquisizione autentica le chiamate server. Il segreto SSO della bacheca firma un token visitatore breve e monouso.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        760
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "columns",
        "title": "Due flussi di feedback separati",
        "columns": [
          {
            "title": "Acquisizione dal server",
            "items": [
              "Il backend conserva la chiave feedback",
              "`POST /api/v1/feedback` con chiave Bearer e identità stabile",
              "HTTP 201: post salvato nella casella team; la bacheca può essere disattivata"
            ]
          },
          {
            "title": "SSO del visitatore nel browser",
            "items": [
              "Il backend conserva il segreto SSO separato della bacheca",
              "Firmare JWT `HS256`: `sub`, `exp`, `jti` unico; validità ≤ 600 s",
              "Reindirizzare il browser a `/f/<board-token>?sso=<jwt>`",
              "Token monouso crea sessione; aprire Il mio feedback"
            ]
          }
        ],
        "note": "Mai inviare chiave di acquisizione o segreto SSO al browser. Tolleranza orologio: 60 s."
      }
    }
  ],
  "requiredFigures": [
    "integration-api-and-webhooks-flow",
    "feedback-ingestion-and-sso-workflow"
  ]
}
---

L’API di integrazione riceve ticket e feedback tramite chiavi di progetto; i webhook notificano gli eventi con una firma da verificare. Il proprietario configura chiavi e destinazioni. Il SSO identifica i visitatori della bacheca di feedback tramite il tuo backend, senza esporre segreti al browser.

## Creare ticket o feedback e ricevere webhook firmati {#integration-api-and-webhooks}

Il proprietario crea un’integrazione con **Nuova integrazione** sulla riga del titolo di **Impostazioni del progetto** → **Integrazioni**. Un’integrazione `issues` invia lavoro al triage; un’integrazione `feedback` raccoglie esigenze con voti e stato pubblico. La chiave `mdy_` viene mostrata una sola volta. Conservala solo sul server in `MINDDY_API_KEY` o `MINDDY_FEEDBACK_KEY`, mai nel browser, in Git o nei log. Ogni integrazione è elencata con nome, prefisso della chiave, data di creazione, ultimo utilizzo e un badge **Ticket** o **Feedback**. Per sostituire una chiave persa o trapelata, il proprietario sceglie **Rigenera chiave** nel menu ⋯ dell’integrazione e conferma. La nuova chiave viene mostrata una sola volta e la vecchia smette subito di funzionare. L’integrazione mantiene il nome, i ticket, l’obiettivo predefinito e il webhook, le cui firme da quel momento sono calcolate con la nuova chiave: aggiorna il tuo server per entrambi. Un’integrazione revocata non può ricevere una nuova chiave. Il proprietario può anche chiederlo a un agente connesso tramite MCP, che usa `minddy_regenerate_integration_key` e riceve la nuova chiave. Per revocarne una, il proprietario sceglie **Revoca** nel suo menu ⋯ e conferma; l’integrazione porta allora il badge **Revocata** e passa in fondo all’elenco, attenuata. La revoca è permanente; una chiave sconosciuta o revocata restituisce 401 `invalid_api_key`. Ogni chiave appartiene a un progetto e a un tipo: usarla sull’endpoint sbagliato restituisce 403 `wrong_key_kind`. Un’integrazione non è una persona: non ha un ruolo nel progetto e mantiene i permessi fissi del suo tipo quando cambiano i ruoli dei membri. I lettori non vedono le integrazioni.

Le integrazioni chiamano l'istanza al suo indirizzo configurato. Su un'istanza self-hosted raggiungibile solo da questo computer, come un'[istanza locale](/docs/install-locally#inbound-reachability), solo il codice in esecuzione sullo stesso computer può chiamare l'API; con un indirizzo di rete privata o VPN, solo i dispositivi connessi. La procedura **Nuova integrazione** lo dice fin dal primo passaggio. Una chiave creata tramite MCP o Numo restituisce un oggetto `reachability` nel suo `usage`, e il prompt generato lo dice al tuo agente di programmazione. I webhook in uscita non sono interessati: minddy continua a consegnare a un indirizzo esposto dalla tua app.

![Schema: Server conserva chiave integrazione. POST ticket o feedback con tipo corretto. Proprietario sceglie destinazione webhook. Ricevente verifica HMAC grezzo e UUID.](/documentation/it/integration-api-and-webhooks-flow.svg)

### Inviare i campi corretti {#send}

`GET /api/v1/issues/options` restituisce categorie, priorità ed effort disponibili. `POST /api/v1/issues` richiede un titolo non vuoto e accetta descrizione Markdown, priorità, effort e categorie opzionali.

| Campo | Limite |
| --- | --- |
| Titolo | 500 caratteri |
| Descrizione | 65.536 caratteri |
| Categorie | 50 identificatori |

Il ticket entra sempre nel triage; dall’esterno non puoi scegliere stato, assegnatario o `parent`. La risposta 201 contiene `id`, `number`, `identifier` e `status`. Per i campi del feedback, l’identità dell’autore e la moderazione, segui la [procedura di raccolta dei feedback](#feedback-ingestion-and-sso).

```bash
curl --fail-with-body --request POST "$MINDDY_ORIGIN/api/v1/issues" \
  --header "Authorization: Bearer $MINDDY_API_KEY" \
  --header 'Content-Type: application/json' \
  --data '{"title":"Segnalazione di esempio","description":"Riprodurre con dati dimostrativi","priority":"low","effort":"s"}'
```

### Verificare e deduplicare eventi {#receive}

Le integrazioni `issues` possono inviare `issue.created`, `issue.status_changed` e `issue.updated`. Una nuova destinazione webhook deve essere scelta dal proprietario con **Configura il webhook…** nel menu ⋯ dell’integrazione. Una volta impostata la destinazione, la riga **Webhook** sotto l’integrazione mostra l’ultima consegna, accettata o rifiutata con la data, oppure **Ancora nessun invio**. Gli agenti possono regolare eventi e ambito di una destinazione esistente o disattivarla; non possono aprire un nuovo canale di uscita. L’ambito `integration` include solo i ticket creati con quella chiave; `all` include l’intero progetto.

`X-minddy-Signature` contiene il prefisso `sha256=` e un HMAC-SHA256 calcolato sui byte originali. La chiave HMAC è il digest SHA-256 della chiave API, rappresentato come stringa esadecimale minuscola. Confronta la firma in tempo costante prima di fidarti del payload, senza analizzarlo e riserializzarlo. `X-minddy-Delivery` corrisponde a `delivery_id`: usa questo UUID per eliminare i duplicati.

### Gestire errori e limiti {#limits}

La consegna è best effort: il timeout è di cinque secondi, seguito da un solo nuovo tentativo immediato per errori di rete o risposte 5xx. Dopo il secondo fallimento l’evento viene scartato. Sono possibili duplicati e consegne fuori ordine. Salva il payload verificato, rispondi subito con 2xx e poi elaboralo. `issue.updated` raggruppa le modifiche; per description e plan riporta solo il nome del campo. Controlla quindi lo stato corrente. Per 429 rispetta `Retry-After`; gli errori di validazione restituiscono 422 e la quota definitiva restituisce 403 `issue_limit_reached`. Un timeout di creazione non prova un fallimento: verifica prima di riprovare. La votazione dei feedback ha un [endpoint e limiti propri](#errors).

## Collegare la raccolta di feedback e il SSO {#feedback-ingestion-and-sso}

Il proprietario crea una chiave di integrazione feedback nelle impostazioni del progetto. Conserva la chiave, mostrata una sola volta, come `MINDDY_FEEDBACK_KEY` nella configurazione segreta del backend. Non inserirla mai nel codice del browser. Imposta `MINDDY_ORIGIN` sull’origine dell’istanza di destinazione, senza barra finale.

```bash
curl -i "$MINDDY_ORIGIN/api/v1/feedback"   -H "Authorization: Bearer $MINDDY_FEEDBACK_KEY"   -H 'Content-Type: application/json'   --data '{"title":"Mostrare data di consegna","body":"Il supporto ha bisogno della data prevista.","user":{"external_id":"demo-user-1","name":"Lettore demo"}}'
```

Fornisci un titolo non vuoto di massimo 200 caratteri, un corpo facoltativo di massimo 10.000 e `user.external_id` e/o `user.email`. L’ID esterno ammette 255 caratteri, l’email 254 e il nome 200. Il backend garantisce l’identità; l’acquisizione anonima viene rifiutata. Il successo restituisce HTTP 201 con `id`, `status`, `review_state`, voti e pseudonimo. La bacheca non deve essere attiva per ricevere feedback. `user.name` è facoltativo. `analyze` è un booleano, `true` per impostazione predefinita; la stringa `"false"` viene rifiutata. `false` salta moderazione, categorizzazione e unione per quel feedback, pubblica il testo invariato e imposta lo stato di revisione `published` senza attesa. Controlla `review_state` e valida l’identità dell’autore sul server. Questo stato non attiva la bacheca e non supera le regole di visibilità o lo stato di spam. L’API crea feedback pubblici per impostazione predefinita e non accetta un parametro di visibilità privata.

### Voti, errori e webhook {#errors}

Invia `{"user":{"external_id":"demo-user-1"}}` tramite `POST` a `/api/v1/feedback/<id>/vote` con gli stessi header. Ogni identità dispone di un voto; ripeterlo è idempotente. Un feedback unito restituisce 409 `post_merged` con la destinazione canonica.

La creazione consente 20 chiamate al minuto per chiave; i voti, 60. Rispetta `Retry-After` in caso di 429. Controlla 401 `invalid_api_key`, 403 `wrong_key_kind`, 400 `invalid_json` e gli errori di campo 422 prima di riprovare. La creazione non è un aggiornamento idempotente: se perdi la risposta, controlla la casella feedback del team prima di ripetere. Le chiavi feedback non offrono webhook di ticket in uscita. Un’integrazione per i ticket configurata separatamente supporta quel canale con firma propria e consegna senza garanzia.

### Identificare i visitatori tramite SSO {#sso}

Come proprietario, attiva la bacheca e configura il suo segreto SSO distinto. Il backend firma un JWT `HS256` con `sub` stabile, `exp` obbligatorio ed email e nome facoltativi. Usa al massimo 600 secondi di validità e un `jti` univoco; la verifica tollera 60 secondi di scarto dell’orologio. Reindirizza subito a `/f/<board-token>?sso=<jwt>`. Ogni token viene consumato una sola volta per bacheca; un nuovo tentativo richiede un token appena firmato. Non riutilizzare la chiave di acquisizione come segreto SSO. Mantieni i token fuori da log e schermate condivise.

Verifica che il visitatore apra Il mio feedback con l’identità prevista. Un token scaduto richiede un nuovo reindirizzamento. Se il segreto è compromesso, rinnovalo tramite la conferma della bacheca e aggiorna contemporaneamente il backend. Il codice email resta l’alternativa quando il SSO non è disponibile.

![Sequenze distinte di acquisizione backend e SSO browser con segreti diversi.](/documentation/it/feedback-ingestion-and-sso-workflow.svg)


## Scegliere un obiettivo per un feedback {#feedback-objective-default}

Per un’integrazione `feedback`, il proprietario può scegliere l’obiettivo alla creazione, oppure più tardi nella riga **Obiettivo dei nuovi feedback** sotto l’integrazione esistente in **Impostazioni del progetto** → **Integrazioni**; quel selettore può anche creare un nuovo obiettivo. Sono accettati solo obiettivi attivi dello stesso progetto. Ogni nuovo invio `POST /api/v1/feedback` eredita l’impostazione, anche con `analyze: false`; non inviare `objective_id` nel payload API. La risposta 201 include l’`objective_id` assegnato o `null`. Cambiare o rimuovere l’impostazione riguarda solo gli invii futuri. Un obiettivo non disponibile restituisce 422 `objective_not_found`: scegline uno attivo o rimuovi l’impostazione prima di riprovare. La revisione di Numo non deduce obiettivi. La conversione eredita l’obiettivo e le categorie del feedback.
