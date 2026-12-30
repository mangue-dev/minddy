---
{
  "id": "git",
  "locale": "it",
  "title": "Repository Git e sincronizzazione dei ticket",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "ticket",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Collega un account Git personale a minddy, lascia che il proprietario del progetto associ un repository e sincronizza i suoi ticket con il provider Git.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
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
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1337 passages written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1091 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Collegare Git e un repository al progetto",
    "Sincronizzare ticket della piattaforma Git"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/it/git-connection-flow.svg",
      "alt": "Il collegamento dell’account personale e quello del repository al progetto sono due passaggi distinti.",
      "caption": "Autorizza prima l’account, poi collega un repository come proprietario del progetto.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Collegare un account, poi un repository",
        "items": [
          {
            "title": "Account Git personale",
            "detail": "Autorizza GitHub o GitLab per i repository di cui hai bisogno."
          },
          {
            "title": "Proprietario del progetto",
            "detail": "Scegli un repository disponibile nelle impostazioni Git del progetto."
          },
          {
            "title": "Repository collegato",
            "detail": "Aurora → aurora/web. La sincronizzazione dei ticket è una scelta separata."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/it/forge-issue-sync-mapping.svg",
      "alt": "Flusso di sincronizzazione GitHub con configurazione, controllo eventi, importazione e stati.",
      "caption": "Gli eventi GitHub preservano le modifiche recenti ed evitano consegne duplicate. Le corrispondenze GitLab richiedono una verifica separata.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Sincronizzazione dei ticket GitHub",
        "items": [
          {
            "title": "Configurazione del proprietario",
            "detail": "Collegare il repository, concedere lettura/scrittura Issues e attivare la sincronizzazione."
          },
          {
            "title": "Eventi in ingresso",
            "detail": "Deduplicare gli ID di consegna; i dati più vecchi non sovrascrivono modifiche locali più recenti."
          },
          {
            "title": "Importazione e corrispondenze",
            "detail": "I ticket importati entrano nel triage. Titolo/corpo diventano titolo/descrizione; le etichette forniscono categorie, priorità e impegno riconosciuti."
          },
          {
            "title": "Stato sincronizzato",
            "detail": "Gli stati aperto/chiuso si riflettono in entrambe le direzioni. Confrontare gli orari in caso di modifiche concorrenti."
          }
        ],
        "note": "I commenti conservano l’identità remota senza duplicati. Le corrispondenze GitLab possono differire."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/forge-issue-sync-workflow.webp",
      "alt": "Repository dimostrativo GitHub collegato, con la sincronizzazione delle issue disattivata e la ricerca di rischi di sicurezza nelle pull request attivata.",
      "caption": "Il repository dimostrativo è collegato a GitHub. La sincronizzazione delle issue è ancora disattivata: controlla l’ambito e il backlog esistente prima di attivarla. Questa schermata non dimostra un’importazione sincronizzata.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

La connessione Git personale autorizza l’accesso al provider; il collegamento dei repository e la sincronizzazione dei ticket sono impostazioni del progetto. Il proprietario le configura per GitHub.com o GitLab.com. Controlla separatamente accesso, direzione della sincronizzazione e conflitti.

## Collegare Git e un repository al progetto {#git-accounts-and-repositories}

Collega GitHub o GitLab nelle impostazioni Git dell’account e completa l’autorizzazione nel browser. Concedi solo i repository necessari. Su desktop torna all’app dopo il browser. La connessione è riutilizzabile tra progetti, senza collegare automaticamente ogni repository.

Il proprietario apre Git nelle impostazioni del progetto e seleziona **Collega un repository**: scegli GitHub o GitLab, poi un repository disponibile, e conferma con **Collega repository**. Controlla fornitore, nome completo e account che agirà. Solo il proprietario può collegare o scollegare un repository. Il collegamento abilita il contesto del repository, il monitoraggio delle pull request e le skill del repository; la sincronizzazione dei ticket ha un interruttore separato. Da quel momento le pull request vengono anche [analizzate alla ricerca di rischi di sicurezza](/docs/code-work#security-scan); **Cerca rischi di sicurezza nelle pull request**, nella stessa scheda, disattiva questa analisi per tutti i repository del progetto.

Un progetto può collegare più repository, di GitHub e GitLab insieme. Seleziona di nuovo **Collega un repository** per aggiungerne un altro: l’elenco segnala con **Collegato** quelli già collegati. Ogni repository mantiene la propria sincronizzazione dei ticket e il proprio pulsante **Scollega**, e scollegarne uno lascia gli altri al loro posto. **Revisione del codice** riunisce le pull request di tutti, e Numo legge le skill di tutti.

Il proprietario può collegare un repository anche da **Revisione del codice**: finché lì non è aperta nessuna pull request, **Collega un repository** apre gli stessi passaggi, a partire dalla scelta di uno dei suoi progetti. Scegli il progetto, il fornitore, poi il repository. Una prima connessione a GitHub o GitLab passa comunque dall’autorizzazione del fornitore e torna alle impostazioni Git del progetto.

Una volta collegato un account, puoi anche chiedere a Numo, o a un agente collegato al [MCP di minddy](/docs/minddy-mcp), di collegare o scollegare i repository di un progetto di cui sei proprietario. Scelgono tra i repository a cui danno accesso i tuoi account collegati e non possono collegare un account al posto tuo.

![Il collegamento dell’account personale e quello del repository al progetto sono due passaggi distinti.](/documentation/it/git-connection-flow.svg)

### Repository assente o accesso scaduto {#recovery}

Se l’elenco è vuoto, controlla permessi e autorizzazione di organizzazione o repository. Ricollega un account scaduto invece di incollare token nei ticket. Scollegare richiede il proprietario; leggi la conferma. Per collegare un’installazione dell’app GitHub al tuo account devi amministrare almeno uno dei suoi repository; altrimenti chiedi a chi l’ha installata di collegarla.

Self-hosted può usare un relay gestito configurato o app proprie dell’operatore. Il collegamento al relay è esplicito e non rende locale la piattaforma Git. La disponibilità dipende dalla configurazione. Verifica la politica dell’operatore prima di autorizzare.


## Sincronizzare ticket della piattaforma Git {#forge-issue-sync}

Come proprietario, apri Git dopo aver collegato il repository. Se il progetto collega più repository, ognuno ha il proprio interruttore. Attiva la sincronizzazione con i diritti di scrittura necessari. I ticket importati arrivano al triage. Verifica il recupero iniziale indicato e titolo, descrizione e stato di un ticket remoto noto.

Aperto e chiuso si riflettono in entrambe le direzioni. In GitHub titolo e corpo diventano titolo e descrizione; le etichette forniscono categorie, priorità e impegno riconosciuti; viene usato il primo assegnatario collegato e la scadenza della milestone. I commenti mantengono autore, identità, URL e date remoti. I blocchi richiedono entrambi i ticket nello stesso progetto importato. Restano gli URL degli allegati; byte caricati e campi GitHub Projects non hanno equivalente nativo.

### Permessi, conflitti e disattivazione {#forge-issue-sync-recovery}

La GitHub App richiede lettura/scrittura di Issues e iscrizioni Issues, Issue comments e Issue dependencies. Le installazioni esistenti devono accettare nuovi permessi. Queste corrispondenze non garantiscono tutti i campi GitLab.

Eventi GitHub datati più vecchi non sovrascrivono modifiche locali recenti. Identità di consegna e commenti evitano duplicati. Confronta date e consulta eventi del fornitore e log operatore se manca il recupero iniziale. Disattiva nello stesso controllo del proprietario; esamina separatamente il lavoro già importato.

![Flusso di sincronizzazione GitHub con configurazione, controllo eventi, importazione e stati.](/documentation/it/forge-issue-sync-mapping.svg)

![Repository dimostrativo GitHub collegato, con la sincronizzazione delle issue disattivata e la ricerca di rischi di sicurezza nelle pull request attivata.](/documentation/it/forge-issue-sync-workflow.webp)
