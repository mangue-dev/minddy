---
{
  "id": "instance-configuration",
  "locale": "it",
  "title": "Configurazione dell’istanza",
  "shareHighlights": [
    {
      "text": "Configurazione",
      "tone": "sky",
      "icon": "settings"
    }
  ],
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
  "revision": 29,
  "sourceRevision": 29,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "app/api/cron/schedule/route.ts",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/instance-variables.ts",
      "lib/forge-relay.ts",
      "lib/server/forge-relay/provisioning.ts",
      "lib/server/forge-relay/status.ts",
      "lib/instance-ai-providers.ts",
      "lib/server/instance-ai-key-check.ts",
      "lib/server/model-config.ts",
      "lib/capability-availability.ts",
      "components/capability-notice.tsx",
      "lib/server/capabilities.ts",
      "lib/web-push-config.ts",
      "lib/server/push/instance-vapid.ts",
      "lib/server/instance-storage-policy.ts",
      "lib/self-hosted-public-routes.ts",
      "lib/server/recommended-models-remote.ts",
      "lib/product-email-config.ts",
      "lib/server/product-email/config.ts",
      "app/api/cron/product-emails/route.ts",
      "deploy/self-hosted/Caddyfile",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/cron/instance-alerts/route.ts"
    ]
  },
  "review": {
    "revision": 29,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: translated from English revision 28; see the English fact for sources); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: translated from English revision 26; see the English fact for sources); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-654 CDN paragraph, in the locale's informal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (it changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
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
      "revision": 29,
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
      "revision": 29,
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

`MINDDY_PUBLIC_SITE_NAME` e `MINDDY_PUBLIC_CONTACT_EMAIL` identificano l’istanza. `ADMIN_EMAILS` elenca amministratori separati da virgole, con MFA obbligatoria. `MINDDY_PUBLISH_MODEL_CONFIG=1` pubblica la configurazione dei modelli IA dell’istanza su `/api/recommended-models` (vedi [la configurazione dei modelli consigliata](/docs/recommended-models)); lasciala vuota a meno che altre istanze la importino o la seguano. `MINDDY_CONFIG_OVERRIDES=1` permette agli amministratori di modificare alcune variabili dalla dashboard di amministrazione, i cui valori sostituiscono allora quelli di questo file ([modificare le variabili dell’istanza](/docs/instance-administration#instance-variables)); solo il file può impostarla. `OAUTH_ISSUER` normalmente resta vuoto salvo OAuth pubblicato intenzionalmente su altra origine stabile. Disattiva IA/fatturazione gestite in self-hosted. Senza fatturazione gli account non hanno una quota di archiviazione: limitano i caricamenti solo i limiti per file e il disco del server. L’istanza non serve nessuna pagina del sito di minddy Cloud: il suo indirizzo apre l’accesso, i link a prezzi, termini o changelog aprono www.minddy.app, e la registrazione non chiede a nessuno di accettare i termini di minddy, quindi informa tu chi si registra. Servizi opzionali richiedono configurazione completa. Riavvia o ricrea app dopo modifica valori pubblici runtime, senza rebuild OCI. doctor distingue capacità incomplete da errori del nucleo. Prova link account e callback sull’origine prevista.

### Cosa si vede quando una funzione è disattivata {#capability-absence}

Quando una funzione opzionale è disattivata o incompleta, minddy toglie ciò che ne dipende invece di offrire un comando che fallisce. Senza GitHub né GitLab, la procedura di creazione del progetto salta il passaggio Git e non si può collegare nessun nuovo repository; i repository collegati prima mantengono la loro connessione. Senza scheduler non si possono creare routine né promemoria di Numo, e una routine in pausa non si può riprendere. Senza email dell’applicazione, gli inviti raggiungono gli account esistenti tramite la **Posta in arrivo** e tutti gli altri tramite il link di invito, e i visitatori di una bacheca di feedback non possono accedere con un codice via email.

La schermata in cui si troverebbe la funzione spiega perché. Nella pagina **Revisione del codice** senza GitHub né GitLab, un membro legge che la funzione non è disponibile su questa istanza e che un amministratore può attivarla; un amministratore riceve anche i link a **Dashboard amministratore** → **Istanza**, il cui gruppo **Funzionalità** indica cosa manca, e a questo articolo. L’API risponde `503` con il codice `capability_unavailable`, e gli strumenti di Numo e dell’MCP restituiscono lo stesso codice, così un client o un agente segnala la funzione come non disponibile invece di riprovare.

### Configurare feedback e segnalazioni sulla documentazione {#product-feedback}

Imposta `MINDDY_FEEDBACK_KEY` su una chiave di integrazione feedback per attivare l’invio di feedback nell’app. Per le segnalazioni sulla documentazione, crea un’integrazione feedback separata nel progetto destinatario, scegli Documentation come obiettivo predefinito e salva la chiave in `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Entrambe le chiavi restano sul server. Gli invii usano `/api/v1/feedback` sull’origine definita da `MINDDY_PUBLIC_APP_URL`. Riavvia l’applicazione dopo aver modificato questi valori.

Per segnalare un errore da un articolo è necessario aver effettuato l’accesso. Dopo l’accesso, il lettore torna allo stesso articolo con il dialogo di feedback aperto. Il titolo e la descrizione sono inizialmente vuoti. Dopo l’invio, il server aggiunge l’identificativo dell’articolo, la lingua, la revisione e l’URL pubblico; questi dati non sono campi modificabili del modulo. L’integrazione della documentazione collega automaticamente il feedback all’obiettivo selezionato. Senza `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, il pulsante per segnalare errori è disabilitato e mostra una spiegazione.

## Abilitare esplicitamente i provider opzionali {#optional-providers}

Il nucleo non richiede Stripe, PostHog, un account Cloud o una chiave IA minddy. I servizi esterni aggiungono costi, permessi e destinazioni dei dati: leggi le loro condizioni prima di attivarli. La diagnostica segnala valori mancanti senza scegliere un fallback. Lascia `MINDDY_MANAGED_AI` e `MINDDY_MANAGED_BILLING` disattivati: servono ai piani di minddy Cloud. Per l’IA, vedi [condividere un’IA dell’istanza](#instance-ai).

![Schema: Operatore sceglie capacità opzionale. Credenziali complete e condizioni. Destinazione dati esterna esplicita. Verificare comportamento e costi.](/documentation/it/optional-providers-flow.svg)

### Configurare i provider completi {#configure}

L’email dell’applicazione richiede `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` e `INVITATION_EMAIL_FROM`. Le email dei primi passi, gli avvisi di utilizzo e gli annunci di [Scegliere le email che ricevi](/docs/notifications-and-inbox#product-emails) richiedono anche `PRODUCT_EMAIL_FROM`; senza, l'istanza non ne invia nessuna e le impostazioni dell'account nascondono i loro interruttori. `console` non è consentito in produzione; SMTP Auth si configura separatamente. Web Push non richiede alcuna variabile su un'istanza self-hosted servita in HTTPS: senza `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`, l'istanza crea la propria coppia al primo avvio e la conserva nel suo database, e `VAPID_SUBJECT` usa per impostazione predefinita l'indirizzo dell'istanza. Una coppia impostata nel file ha la precedenza; imposta entrambe le metà o nessuna. Gli abbonamenti esistenti dipendono dalla coppia in uso. I browser ricevono quindi le notifiche direttamente dall'istanza, tramite il servizio push del loro produttore, che vede l'indirizzo dell'istanza e la dimensione di ogni messaggio, mai il contenuto; i dispositivi devono poter raggiungere quel servizio via internet. Le app per iOS, macOS e Windows non possono ricevere notifiche push da un'istanza self-hosted. Vedi [Controllare le notifiche push](/docs/instance-administration#push). Analytics richiede chiave e host PostHog; il tracciamento degli errori richiede `MINDDY_PUBLIC_ERROR_TRACKING=1`. L’installer propone `application-email` e `web-push`, ma le credenziali esterne devono essere fornite dall’operatore. Non usare mittenti minddy o credenziali delle release native su altre istanze.

### Condividere un’IA dell’istanza {#instance-ai}

Un’istanza self-hosted non ha un’IA condivisa per impostazione predefinita. Ogni persona aggiunge la propria chiave di un fornitore in **Impostazioni account** → **IA**, e un account senza chiave non ha funzioni IA. L’installazione non richiede alcuna chiave IA.

Per dare l’IA a tutti gli account, aggiungi uno o più fornitori nella scheda **IA** della dashboard di amministrazione, in **Fornitori** ([aggiungere i fornitori](/docs/instance-administration#ai-providers)). Offre gli stessi fornitori delle impostazioni IA dell’account: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen e qualsiasi endpoint compatibile con OpenAI. Il fornitore verifica ogni chiave prima del salvataggio, la chiave viene salvata cifrata e si applica entro un minuto, senza riavvio. Una chiave OpenRouter si può impostare anche in `OPENROUTER_API_KEY` nel file d’ambiente; dopo aver modificato il file, riavvia l’applicazione. Ogni account trova allora **IA dell’istanza** nelle sue [impostazioni IA](/docs/ai-settings-and-usage#ai-keys-and-models), e può comunque aggiungere le proprie chiavi e scegliere un fornitore per ogni utilizzo.

Le chiamate arrivano a ogni fornitore esattamente come con la chiave personale di un membro per quel fornitore. La stessa scheda sceglie un fornitore per i modelli linguistici, uno per gli embedding e uno per la trascrizione, poi i loro modelli ([scegliere i modelli](/docs/instance-administration#models)). Finché non scegli, ogni tipo passa da OpenRouter quando l’istanza lo ha, altrimenti dal primo fornitore che offre quel tipo di modello. Ad alcuni fornitori manca un tipo: Anthropic, per esempio, non ha modelli di embedding né di trascrizione. Con solo Anthropic, la dettatura, la ricerca per significato e **Indicizza i ticket** sono nascoste per gli account senza una propria chiave per quel tipo di modello. Il modello di decisione passa solo da OpenRouter: senza OpenRouter, le decisioni vanno al modello linguistico delle **Attività semplici**.

Un modello che non scegli segue la [configurazione consigliata](/docs/recommended-models) di minddy, che l’istanza legge da minddy Cloud al massimo ogni sei ore, con una richiesta anonima che non invia nulla sull’istanza. È l’unica richiesta che un’istanza self-hosted fa a minddy di sua iniziativa. Imposta `MINDDY_RECOMMENDED_MODELS_URL=off` per interromperla: si applicano allora i modelli integrati in minddy. Puntala al `/api/recommended-models` di un’altra istanza per seguire invece quell’istanza. Quando un fornitore viene rimosso, i tipi che passavano da lui passano a un altro fornitore con i suoi modelli predefiniti, e la scheda **IA** lo segnala per ogni tipo di modello.

Paghi a ogni fornitore ciò che usano tutti gli account. Per impostazione predefinita nessun account ha un limite: per fissarne uno, assegna agli account un piano in **Piani di utilizzo**, nella scheda **Costi** ([limitare gli account](/docs/instance-administration#usage-plans)). Segui la spesa nella stessa scheda e imposta un tetto di credito su ogni chiave presso il suo fornitore per limitare il totale. Solo OpenRouter restituisce il prezzo di ogni chiamata, quindi la scheda **Costi** calcola il prezzo delle chiamate degli altri fornitori dai loro token, e un modello che OpenRouter non elenca ha un prezzo sconosciuto. Le chiamate anonime (la demo di dettatura della landing page e le risposte delle FAQ) non usano mai queste chiavi. Rimuovere tutti i fornitori disattiva l’IA dell’istanza; gli account senza una propria chiave perdono allora le funzioni IA.

### Collegare Git ed esecuzione del codice {#git-and-code}

Sono supportati GitHub.com e GitLab.com, non GitHub Enterprise Server o GitLab autogestito.

Senza un'app tua, GitHub e GitLab si collegano tramite il relay di minddy, che usa la GitHub App e l'applicazione GitLab di minddy; non serve alcuna variabile. L'istanza si registra presso il relay al primo collegamento, oppure quando fai clic su **Registra ora** in **Git**, nella scheda **Istanza** della [dashboard amministratore](/docs/instance-administration#git), che indica anche perché una registrazione non è riuscita. Tramite il relay, minddy riceve l'ID e il nome host dell'istanza, emette token di accesso a breve durata, gestisce gli accessi a GitHub e GitLab (il token di rinnovo di GitLab ci passa), inoltra gli eventi dei repository collegati e conserva l'elenco dei repository collegati. Ticket, pagine, commenti e il resto dei contenuti dei progetti restano sull'istanza.

Per usare un'app tua, crea una GitHub App o un'applicazione OAuth di GitLab e imposta le sue variabili (`GITHUB_APP_*`, `GITLAB_OAUTH_*`): i nuovi collegamenti a quella forge non passano più dal relay. Per disattivare il relay, avvia il programma di installazione con `--no-forge-relay` o imposta `MINDDY_FORGE_RELAY=0`; con `MINDDY_CONFIG_OVERRIDES=1`, l'interruttore **Relay di minddy** in **Git** fa lo stesso. I collegamenti creati tramite il relay continuano a usarlo finché non vengono ricollegati, anche dopo che hai configurato la tua app. Disattivare il relay li ferma finché non li ricolleghi con la tua app. Il relay inoltra gli eventi solo a un indirizzo raggiungibile da internet: su un'istanza locale o su un indirizzo di rete privata, le pull request si aggiornano quando le apri e i commit del branch predefinito ogni 15 minuti, ma i ticket sincronizzati e le menzioni di Numo fatte sulla forge non arrivano.

Numo non esegue codice, quindi il server di riferimento non richiede alcun runner di codice né sandbox, e nessun servizio riceve il socket Docker. Le impostazioni lasciate da una release precedente, come `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` e le credenziali di Vercel Sandbox, vengono ignorate; rimuovile dall’ambiente protetto.

## Esporre origini e gestire i job pianificati {#proxy-network-and-jobs}

Un servizio pubblico richiede un proxy TLS e il redirect da HTTP a HTTPS. Le origini minddy e Supabase, i redirect Auth, i callback OAuth e gli header devono concordare. Non esporre PostgreSQL, Studio o porte interne. Nel profilo full il proxy inoltra solo le API di Supabase (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) e risponde 404 altrove; apri Studio con un tunnel SSH verso `127.0.0.1:8001` sul server. Nel profilo full il server usa `http://api-gw:8000` internamente, mentre browser e link mantengono l’origine pubblica di Supabase. HTTP privato richiede `localhost` o una rete IPv4 privata affidabile, senza inoltro delle porte del router.

Dietro una CDN o un altro reverse proxy, indica al Caddy del profilo di riferimento quali connessioni arrivano da lì: imposta `MINDDY_TRUSTED_PROXIES` con i suoi intervalli di indirizzi, separati da spazi, e `MINDDY_CLIENT_IP_HEADER` con l’header che porta l’indirizzo del visitatore. Per Cloudflare, usa gli intervalli che pubblica e `CF-Connecting-IP`. Caddy passa allora l’indirizzo del visitatore a minddy, che conta i suoi limiti di richieste per indirizzo, e a Supabase; su ogni altra connessione ignora quell’header. Senza queste variabili, tutti i visitatori dietro il proxy condividono il suo indirizzo e quindi gli stessi limiti.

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
| `/api/cron/instance-alerts` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |
| `/api/cron/product-emails` | `7,22,37,52 * * * *` |

### Fermare i job in manutenzione {#maintenance}

Prima di un backup o di una migrazione, ferma scheduler, applicazione, worker e API pubblica. Fermare soltanto il server web lascia possibili scritture dirette. Verifica in manutenzione con ingressi e job chiusi, poi riapri solo dopo i controlli su database, Auth, Storage e applicazione. Se un job non parte, verifica in privato scheduler, origine e segreto. Le routine e i promemoria di Numo richiedono il server, non un desktop aperto.
