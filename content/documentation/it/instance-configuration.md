---
{
  "id": "instance-configuration",
  "locale": "it",
  "title": "Configurazione dell’istanza",
  "summary": "Configura origini, segreti e provider opzionali, esponi gli endpoint di rete previsti e mantieni in esecuzione i processi pianificati.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H05",
    "H09",
    "H08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 19,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-12",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      ".env.example",
      "docs/self-hosting.md",
      "lib/capabilities.ts",
      "docs/editions.md",
      "content/knowledge/self-hosting.md",
      "docs/self-hosting-distribution.md",
      "vercel.json",
      "deploy/self-hosted/Caddyfile.full",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/scheduler.mjs",
      "app/api/cron/issue-index/route.ts",
      "app/api/cron/smart-fill-reevaluation/route.ts",
      "app/api/cron/ai-instruction-proposals/route.ts",
      "app/api/cron/default-branch-commits/route.ts",
      "lib/scheduled-jobs.ts",
      "app/api/cron/schedule/route.ts"
    ]
  },
  "review": {
    "revision": 19,
    "fact": "agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (it changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-12"
  },
  "related": [
    "workspace-encryption",
    "authentication-and-email",
    "architecture-and-data-flows",
    "update-an-instance",
    "numo"
  ],
  "aliases": [
    "optional-providers",
    "proxy-network-and-jobs"
  ],
  "tags": [
    "Configurare origini, segreti e funzionalità dell’istanza",
    "Abilitare esplicitamente i provider opzionali",
    "Esporre origini e gestire i job pianificati"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/it/optional-providers-flow.svg",
      "alt": "Schema: Operatore sceglie capacità opzionale. Credenziali complete e condizioni. Destinazione dati esterna esplicita. Verificare comportamento e costi.",
      "caption": "Prima di attivare un’integrazione, verifica le credenziali, le condizioni e la destinazione dei dati.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Operatore sceglie capacità opzionale"
          },
          {
            "title": "Credenziali complete e condizioni"
          },
          {
            "title": "Destinazione dati esterna esplicita"
          },
          {
            "title": "Verificare comportamento e costi"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/it/proxy-network-and-jobs-flow.svg",
      "alt": "Schema: Proxy HTTPS pubblico. Origini app e Supabase pubbliche. Database e porte interne private. Job autenticati; fermi in manutenzione.",
      "caption": "Il proxy espone le origini pubbliche e mantiene privati i servizi interni; durante la manutenzione ferma anche i job.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Proxy HTTPS pubblico"
          },
          {
            "title": "Origini app e Supabase pubbliche"
          },
          {
            "title": "Database e porte interne private"
          },
          {
            "title": "Job autenticati; fermi in manutenzione"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "optional-providers-flow",
    "proxy-network-and-jobs-flow"
  ]
}
---

La configurazione dell’istanza definisce origini, segreti, provider opzionali e job pianificati. Questa guida è rivolta all’operatore: conserva i segreti fuori da Git, esponi soltanto gli endpoint previsti e verifica separatamente ogni servizio attivato. Le procedure di manutenzione richiedono di fermare anche job e ingressi che possono scrivere dati.

## Configurare origini, segreti e funzionalità dell’istanza {#instance-configuration}

`MINDDY_PUBLIC_APP_URL` è un’unica origine assoluta senza percorso o slash finale. In pubblico serve HTTPS; `localhost` e IPv4 privata affidabile possono usare HTTP. `MINDDY_PUBLIC_SUPABASE_URL` e `MINDDY_PUBLIC_SUPABASE_ANON_KEY` devono appartenere allo stesso stack; arrivano al browser. `SUPABASE_SERVICE_ROLE_KEY` resta solo server ed è obbligatoria in produzione, mai in variabili pubbliche o bundle client. URL database serve agli strumenti, non sostituisce configurazione API.

### Conservare i segreti {#secrets}

L’installer integra `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY`, e `CRON_SECRET` mancanti. La radice ha esattamente 64 caratteri esadecimali. Mantienila fuori PostgreSQL con copia di recupero protetta. Tutto l’ambiente resta `0600` e fuori Git. Non eseguirlo come shell e non stamparlo. Ripetere installazione non ruota segreti; perderli può rendere dati illeggibili. La rotazione deliberata richiede procedura corretta.

### Applicare e controllare una modifica {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` e `MINDDY_PUBLIC_CONTACT_EMAIL` identificano l’istanza. `ADMIN_EMAILS` elenca amministratori separati da virgole, con MFA obbligatoria. `MINDDY_PUBLISH_MODEL_CONFIG=1` pubblica la configurazione dei modelli IA dell’istanza su `/api/recommended-models` (vedi [la configurazione dei modelli consigliata](/docs/recommended-models)); lasciala vuota a meno che altre istanze la importino. `MINDDY_CONFIG_OVERRIDES=1` permette agli amministratori di modificare alcune variabili dalla dashboard di amministrazione, i cui valori sostituiscono allora quelli di questo file ([modificare le variabili dell’istanza](/docs/instance-administration#instance-variables)); solo il file può impostarla. `OAUTH_ISSUER` normalmente resta vuoto salvo OAuth pubblicato intenzionalmente su altra origine stabile. Disattiva IA/fatturazione gestite in self-hosted. Servizi opzionali richiedono configurazione completa. Riavvia o ricrea app dopo modifica valori pubblici runtime, senza rebuild OCI. doctor distingue capacità incomplete da errori del nucleo. Prova link account e callback sull’origine prevista.

### Configurare feedback e segnalazioni sulla documentazione {#product-feedback}

Imposta `MINDDY_FEEDBACK_KEY` su una chiave di integrazione feedback per attivare l’invio di feedback nell’app. Per le segnalazioni sulla documentazione, crea un’integrazione feedback separata nel progetto destinatario, scegli Documentation come obiettivo predefinito e salva la chiave in `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Entrambe le chiavi restano sul server. Gli invii usano `/api/v1/feedback` sull’origine definita da `MINDDY_PUBLIC_APP_URL`. Riavvia l’applicazione dopo aver modificato questi valori.

Per segnalare un errore da un articolo è necessario aver effettuato l’accesso. Dopo l’accesso, il lettore torna allo stesso articolo con il dialogo di feedback aperto. Il titolo e la descrizione sono inizialmente vuoti. Dopo l’invio, il server aggiunge l’identificativo dell’articolo, la lingua, la revisione e l’URL pubblico; questi dati non sono campi modificabili del modulo. L’integrazione della documentazione collega automaticamente il feedback all’obiettivo selezionato. Senza `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, il pulsante per segnalare errori è disabilitato e mostra una spiegazione.

## Abilitare esplicitamente i provider opzionali {#optional-providers}

Il nucleo non richiede Stripe, PostHog, un account Cloud o una chiave IA minddy. I servizi esterni aggiungono costi, permessi e destinazioni dei dati: leggi le loro condizioni prima di attivarli. La diagnostica segnala valori mancanti senza scegliere un fallback. Un’istanza self-hosted può usare chiavi personali o endpoint IA locali raggiungibili. Lascia `MINDDY_MANAGED_AI` e `MINDDY_MANAGED_BILLING` disattivati; una sola chiave OpenRouter non seleziona l’edizione Cloud.

![Schema: Operatore sceglie capacità opzionale. Credenziali complete e condizioni. Destinazione dati esterna esplicita. Verificare comportamento e costi.](/documentation/it/optional-providers-flow.svg)

### Configurare i provider completi {#configure}

L’email dell’applicazione richiede `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` e `INVITATION_EMAIL_FROM`. `console` non è consentito in produzione; SMTP Auth si configura separatamente. Web Push richiede la coppia VAPID e `VAPID_SUBJECT`; gli abbonamenti dipendono da quella coppia. Analytics richiede chiave e host PostHog; il tracciamento degli errori richiede `MINDDY_PUBLIC_ERROR_TRACKING=1`. L’installer propone `application-email` e `web-push`, ma le credenziali esterne devono essere fornite dall’operatore. Non usare mittenti minddy o credenziali delle release native su altre istanze.

### Collegare Git ed esecuzione del codice {#git-and-code}

Sono supportati GitHub.com e GitLab.com, non GitHub Enterprise Server o GitLab autogestito. Le connessioni degli utenti possono usare il relay gestito; puoi escluderlo con `--no-forge-relay` o `MINDDY_FORGE_RELAY=0` e configurare app proprie. Le connessioni esistenti mantengono il proprio canale fino alla riconnessione. Numo non esegue codice, quindi il server di riferimento non richiede alcun runner di codice né sandbox, e nessun servizio riceve il socket Docker. Le impostazioni lasciate da una release precedente, come `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` e le credenziali di Vercel Sandbox, vengono ignorate; rimuovile dall’ambiente protetto.

## Esporre origini e gestire i job pianificati {#proxy-network-and-jobs}

Un servizio pubblico richiede un proxy TLS e il redirect da HTTP a HTTPS. Le origini minddy e Supabase, i redirect Auth, i callback OAuth e gli header devono concordare. Non esporre PostgreSQL, Studio o porte interne. Nel profilo full il proxy inoltra solo le API di Supabase (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) e risponde 404 altrove; apri Studio con un tunnel SSH verso `127.0.0.1:8001` sul server. Nel profilo full il server usa `http://api-gw:8000` internamente, mentre browser e link mantengono l’origine pubblica di Supabase. HTTP privato richiede `localhost` o una rete IPv4 privata affidabile, senza inoltro delle porte del router.

![Schema: Proxy HTTPS pubblico. Origini app e Supabase pubbliche. Database e porte interne private. Job autenticati; fermi in manutenzione.](/documentation/it/proxy-network-and-jobs-flow.svg)

### Fornire pianificazione autenticata {#schedules}

I profili Compose di riferimento avviano lo scheduler e l’installer genera `CRON_SECRET`. Un deployment personalizzato dai sorgenti deve fornire uno scheduler HTTP equivalente. Ogni richiesta invia `Authorization: Bearer <CRON_SECRET>`; un valore vuoto o errato restituisce 401. Non registrare questo header. Gli orari elencati sotto sono in UTC e appartengono a questa release. Usa le route della release installata, perché possono cambiare.

Lo scheduler di riferimento non ha una lista propria. Ogni minuto chiede a `/api/cron/schedule` quali attività sono dovute, chiama ciascuna e comunica l’esecuzione all’app. Un’attività è dovuta quando il suo ultimo orario previsto è successivo alla sua ultima esecuzione registrata: un passaggio perso mentre il server o lo scheduler erano fermi viene eseguito una volta al riavvio, mai una volta per ogni occorrenza persa. Un’esecuzione non riuscita viene ritentata 15 minuti dopo, poi a intervalli crescenti, finché non riesce o non arriva l’orario previsto successivo. Uno scheduler personalizzato che chiama la tabella qui sotto ogni minuto funziona ancora, ma non recupera nulla e lascia vuota **Attività pianificate** nella console di amministrazione. Per avere entrambe le cose, avvia `deploy/self-hosted/scheduler.mjs` della release con `CRON_SECRET` e `MINDDY_SCHEDULER_URL`.


Rispetto allo scheduler di v0.11.0, questa release aggiunge `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` e `smart-fill-reevaluation` e non chiama più `/api/cron/agent-drain` né `/api/cron/automations`, rimossi insieme al lavoro sul codice di Numo e alle automazioni di progetto. Uno scheduler personalizzato copiato da v0.11.0 va aggiornato secondo questa tabella.

| Endpoint | Orario (UTC) |
| --- | --- |
| `/api/cron/feedback-analysis` | `0 * * * *` |
| `/api/cron/numo-turns` | `* * * * *` |
| `/api/cron/forge-relay-deliveries` | `* * * * *` |
| `/api/cron/forge-relay-maintenance` | `35 * * * *` |
| `/api/cron/page-materialization` | `* * * * *` |
| `/api/cron/smart-assign` | `*/5 * * * *` |
| `/api/cron/smart-fill-reevaluation` | `* * * * *` |
| `/api/cron/issue-index` | `25 * * * *` |
| `/api/cron/default-branch-commits` | `*/15 * * * *` |
| `/api/cron/routines` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |

### Fermare i job in manutenzione {#maintenance}

Prima di un backup o di una migrazione, ferma scheduler, applicazione, worker e API pubblica. Fermare soltanto il server web lascia possibili scritture dirette. Verifica in manutenzione con ingressi e job chiusi, poi riapri solo dopo i controlli su database, Auth, Storage e applicazione. Se un job non parte, verifica in privato scheduler, origine e segreto. Le routine e i promemoria di Numo richiedono il server, non un desktop aperto.
