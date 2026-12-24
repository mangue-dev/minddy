---
{
  "id": "choose-an-instance",
  "locale": "it",
  "title": "Istanze Cloud e self-hosted",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "self-hosted",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Confronta minddy Cloud e minddy self-hosted: chi gestisce il servizio, dove vanno i tuoi dati, quanto costa ogni opzione e quali fornitori opzionali configuri.",
  "topic": "Primi passi",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Scegliere Cloud o una propria istanza"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Scegliere un modello di gestione {#choose-an-instance}

minddy Cloud e minddy ospitato autonomamente eseguono lo stesso nucleo pubblico. Scegli Cloud se vuoi che minddy gestisca applicazione, database, Storage e pianificazione. Scegli l’hosting autonomo se devi controllare la sede dell’infrastruttura, i fornitori o il calendario degli aggiornamenti e puoi gestire questi servizi.

Un account Cloud appartiene a Cloud. Per un’istanza autonoma, crea un account su quell’istanza; non serve un account minddy Cloud. Un’istanza locale installata dall’app desktop crea questo account per te. Controlla l’indirizzo prima di accedere o invitare qualcuno. Due istanze minddy non condividono automaticamente account o credenziali.


## Responsabilità e costi {#responsibilities}

| Responsabilità | Cloud | Hosting autonomo |
| --- | --- | --- |
| Infrastruttura, aggiornamenti e incidenti | minddy gestisce il servizio. | Mantieni host, TLS, monitoraggio e aggiornamenti delle versioni. |
| Backup e ripristino | minddy gestisce il servizio Cloud. | Conservi dati del database, file di Storage, configurazione e chiavi di cifratura, e provi i ripristini. |
| Account dei fornitori | minddy possiede gli account dei servizi che gestisce. | Scegli e paghi infrastruttura e fornitori opzionali. |
| Assistenza | Si applicano le condizioni di assistenza Cloud. | Gli strumenti di release e l’aiuto della comunità, secondo disponibilità, coprono difetti riproducibili del nucleo; non è incluso un SLA per gestire la tua infrastruttura. |

Per esempio, un gruppo senza capacità di gestione dei database può usare Cloud. Un operatore con requisiti sulla residenza dei dati può scegliere l’hosting autonomo e controllare le destinazioni di ogni fornitore attivato. Ospitare l’applicazione non rende locale un fornitore esterno di IA, posta elettronica o Git.

## Servizi necessari e opzionali {#services}

Un’installazione supportata richiede l’applicazione e Supabase con PostgreSQL, Auth, Storage e Realtime. PostgreSQL da solo non basta. Usa una release con tag e la relativa matrice di compatibilità. Le varianti derivate di Supabase senza versione fissata e gli adattatori autogestiti per GitHub Enterprise o GitLab non rientrano nel contratto supportato.

IA, posta elettronica, Git, notifiche push e analisi d’uso dipendono dalla configurazione. L’hosting autonomo non richiede Stripe, PostHog, una chiave IA gestita da minddy o un account Cloud. La configurazione opzionale mancante viene segnalata, senza sostituirla silenziosamente con un fornitore. Su un’istanza self-hosted, ogni persona aggiunge la propria chiave di un fornitore IA, fatturata da quel fornitore, a meno che l’amministratore non condivida una chiave OpenRouter con tutti gli account come [IA dell’istanza](/docs/instance-configuration#instance-ai). minddy Cloud include l’IA nei suoi piani.

Controlla permessi e condizioni sui dati prima di attivare un’integrazione. Le connessioni Git possono usare il relay gestito per le forge quando avvii esplicitamente l’integrazione; sono disponibili anche applicazioni del fornitore di proprietà dell’operatore e la disattivazione del relay. L’hosting autonomo non è una versione ridotta delle funzioni del nucleo.

## Fonte e prossimo passo {#next-step}

Il repository di riferimento è [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy), esclusivamente sotto GNU AGPL v3.0. Rispetta licenza e regole sui nomi per distribuzioni modificate o ospitate. Per eseguire minddy sul tuo computer, usa l’app desktop: **Ospita minddy in autonomia** › **Installa su questo computer** installa e avvia per te un’[istanza locale](/it/documentazione/install-locally#install-locally). Per un server, inizia dall’[assistente di hosting autonomo passo dopo passo](/it/hosting-autonomo/installa). Consulta il [riferimento per l’installazione](/it/documentazione/installation) per i dettagli tecnici e le verifiche aggiuntive. Prima di trasferire il lavoro esistente, consulta la guida al trasferimento tra istanze: credenziali e abbonamenti non vengono trasferiti con i dati dell’account.
