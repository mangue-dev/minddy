---
{
  "id": "minddy-mcp",
  "locale": "it",
  "title": "MCP di minddy",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Collega un assistente esterno a minddy, controlla gli accessi e scopri gli strumenti MCP disponibili e le procedure di modifica sicure.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 36,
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
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: it text updated from the English revision 28: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: it text updated from en revision 27 with the same changes; facts as reviewed in en: #pages-and-routines adds the `icon` values of `minddy_create_page` and `minddy_update_page` (emoji, `hugeicons:<Name>` drawing refused with the name list when unknown, a site's address whose favicon becomes the icon with a `note` when it has none, an image value read with `minddy_get_page`, `null`), and that an image file cannot be uploaded as an icon, checked against lib/server/mcp/page-tools.ts, lib/server/page-tools.ts (readAgentIcon, setSiteIcon) and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure recaptured, none shows page tools; quoted labels taken from messages/it.json); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1292 paragraph written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it agent image icon sentence translated from en revision 28, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 27, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1101 sentences translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Collegare un assistente esterno a minddy MCP",
    "Usare minddy MCP e scoprire gli strumenti attuali",
    "Collegare un assistente esterno al MCP minddy",
    "Usare minddy MCP e scoprire i tool attuali"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/external-minddy-mcp-workflow.webp",
      "alt": "Selettore dei client MCP minddy con Claude, Codex e altri assistenti.",
      "caption": "Scegli il client per aprire i suoi due passaggi di collegamento.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/external-minddy-mcp-install-workflow.webp",
      "alt": "Passaggio di installazione di Codex nella procedura di collegamento al MCP di minddy, con l’endpoint minddy Cloud.",
      "caption": "Questo esempio si connette a minddy Cloud. Per un’istanza autogestita, usa l’origine della tua istanza; il comando mostrato non è stato eseguito per questa cattura.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

minddy MCP permette a un assistente esterno di leggere e modificare il lavoro entro i permessi del tuo account. Collega il client tramite OAuth, controlla gli accessi e usa gli schemi correnti degli strumenti prima di intervenire. Le connessioni MCP di Numo verso altri servizi sono una funzione distinta.

## Collegare un assistente esterno a minddy MCP {#external-minddy-mcp}

Apri la pagina pubblica MCP dell’istanza e scegli le istruzioni del client. Usa l’endpoint mostrato, che termina con `/api/mcp`. In self-hosted usa la tua origine, non Cloud. Il client deve supportare MCP remoto e il flusso OAuth descritto.

Accedi nel browser e verifica l’autorizzazione prima di concederla. La connessione agisce come il tuo account minddy senza accedere a progetti esclusi dai tuoi permessi. Inizia leggendo un ticket già accessibile e controlla il progetto restituito.

Nelle impostazioni dell’account, la sezione MCP di minddy apre una procedura guidata in due passaggi per ogni client. Nel primo passaggio, **Copia il prompt** copia una richiesta da incollare nel client: gli chiede di aggiungere il server MCP di minddy con la configurazione di quel client, contenuta nel prompt. Per farlo da te, apri **Configura a mano**: mostra il comando di installazione, la configurazione o l’URL del server con un pulsante per copiarlo. Il secondo passaggio autorizza l’accesso del client. Indica quando minddy riceve questo accesso; fino ad allora, chiuderlo rimanda soltanto l’accesso.

L’elenco dei client termina con **Altro**, per un client che non compare. Non apre alcuna procedura guidata: copia un prompt generico che chiede al client di aggiungere il server MCP di minddy, un server remoto via HTTP all’indirizzo di questa istanza che termina con `/api/mcp`, con accesso OAuth. Incollalo nel client; la prima volta che il client usa minddy, autorizza il suo accesso nel browser. Nei primi passi, **Collega un agente di codice** apre lo stesso elenco in un foglio sul telefono e in una finestra di dialogo sul computer, con i client come schede quadrate su due colonne; le impostazioni dell’account mantengono l’elenco compatto.

![Selettore dei client MCP minddy con Claude, Codex e altri assistenti.](/documentation/it/external-minddy-mcp-workflow.webp)

### Fare di minddy la memoria condivisa dei tuoi agenti {#agent-setup}

Una volta collegato un agente, l’ultimo passaggio della sua procedura propone **Copia il prompt di configurazione**. Incolla il prompt nell’agente: lo configura perché legga le pagine e i ticket dei tuoi progetti prima di lavorare e vi annoti decisioni, piani e progressi man mano. Le impostazioni dell’account mantengono lo stesso pulsante nel gruppo **Memoria condivisa per i tuoi agenti** della scheda **MCP**, per gli agenti che aggiungi in seguito.

Il prompt è lo stesso per ogni agente. Se l’agente non ha ancora il server MCP di minddy, il prompt gli chiede prima di aggiungerlo, come il prompt di **Altro**; se l’agente deve riavviarsi per caricarlo, incolla di nuovo il prompt dopo. L’agente chiama quindi `minddy_get_setup_guide`, che restituisce la procedura e un blocco di istruzioni permanenti, e svolge la configurazione con te:

1. Elenca i progetti che vede, così puoi verificare l’account. Se non ce n’è ancora nessuno, propone di crearne uno.
2. Chiede su quali progetti lavora, a meno che tu ne abbia uno solo, e associa la cartella o il repository corrente a un progetto.
3. Salva le istruzioni dove le legge all’inizio di ogni sessione, per esempio `~/.claude/CLAUDE.md` per Claude Code o `~/.codex/AGENTS.md` per Codex. Non le scrive in un file versionato dal repository, a meno che tu non lo chieda. Un agente che non può scriverle mostra il blocco e ti dice dove incollarlo.
4. Propone di trasferire nelle pagine di questi progetti quello che sa già di loro, e chiede prima di farlo.

Le istruzioni salvate dicono all’agente di cercare nelle pagine prima di lavorare, di aggiornare la pagina che tratta un argomento invece di crearne un duplicato, di tenere aggiornati il piano e lo stato del suo ticket, di aprire un ticket per il lavoro che trova ma non svolge, e di allegare a un ticket le pagine, i link e i file su cui si basa. Non salva mai segreti e ti chiede prima di spostare qualcosa nel Cestino, spostarlo o riorganizzarlo. Per configurare un altro agente, incollagli lo stesso prompt. Ripetere la configurazione sostituisce il blocco minddy dell’agente invece di aggiungerne un secondo; il blocco porta una versione, così l’agente può proporre l’aggiornamento quando minddy lo cambia.

### Disponibilità di MCP e accesso alla rete {#network-access}

MCP è incluso in minddy self-hosted e si avvia con l’applicazione. Funziona subito su `/api/mcp`, all’origine dell’istanza configurata con `MINDDY_PUBLIC_APP_URL`. Include il rilevamento OAuth e la registrazione dinamica dei client: non servono un server MCP separato, un’applicazione OAuth dedicata o un proxy di minddy Cloud. Collega il client MCP all’endpoint della tua istanza, accedi e concedi l’accesso tramite il consenso nel browser.

La disponibilità del servizio non ne garantisce la raggiungibilità in rete. Sia il client MCP sia il browser usato per l’autorizzazione devono poter raggiungere gli URL MCP e OAuth annunciati. Se imposti esplicitamente `OAUTH_ISSUER`, anche quell’origine deve essere raggiungibile. Il client deve supportare la connessione, il flusso OAuth e il percorso di rete scelto; alcuni client richiedono HTTPS anche nelle reti private.

- **Stesso computer:** `http://localhost:6463/api/mcp` funziona con un client eseguito sul computer che ospita l’istanza locale. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code e Windsurf si collegano direttamente e accedono dal tuo browser. Usa l’indirizzo esattamente come lo mostra la procedura guidata: l’accesso indica `localhost`, quindi un client configurato con `127.0.0.1` viene rifiutato. Claude Desktop chiama i suoi connettori personalizzati dai server di Anthropic, dove `localhost` è il loro computer; su un’istanza locale la procedura guidata gli fornisce quindi un blocco per `claude_desktop_config.json` (Impostazioni → Sviluppatore → Modifica configurazione). Il blocco avvia con `npx` il ponte open source `mcp-remote`, che richiede Node.js; dopo un riavvio, Claude Desktop raggiunge l’istanza tramite il ponte e l’accesso si apre nel tuo browser. claude.ai, ChatGPT e gli altri connettori web non possono raggiungere un’istanza locale, e nemmeno un altro computer o un agente ospitato nel cloud: il lanciatore di istanze locali dell’app desktop ascolta solo sull’interfaccia di loopback, e nulla lo espone alla rete. Aprire l’URL localhost del server su un altro computer rimanda a quell’altro computer.

- **LAN o VPN:** un’istanza configurata come `http://192.168.1.50` annuncia `http://192.168.1.50/api/mcp`. Un client nella LAN, o collegato tramite VPN, può usarla se indirizzo di ascolto, origine configurata, porta dell’applicazione, firewall e instradamento consentono l’accesso. Il browser deve raggiungere gli stessi URL di autorizzazione annunciati. Serve un’installazione server raggiungibile; cambiare solo l’URL del client non espone un processo limitato al loopback.

- **Fuori dalla rete privata:** usa un’origine HTTPS raggiungibile, per esempio `https://tickets.example.com/api/mcp`, o un altro percorso di rete supportato dal client. Un agente ospitato deve avere un proprio percorso verso l’istanza; la VPN sul computer del browser da sola non gli fornisce quel percorso. Ospitare minddy localmente non lo espone automaticamente a Internet.

### Ambito e revoca {#access}

I client esterni usano gli strumenti disponibili per ticket, piani, commenti, pagine, feedback, cicli, routine e taccuino entro i permessi autorizzati. Gli strumenti seguono, a ogni chiamata, il tuo ruolo attuale in ciascun progetto, quindi un cambio di ruolo si applica senza riconnettersi. Come lettore ottieni gli strumenti di lettura, più quelli dei commenti quando il proprietario ha attivato **Può commentare** per te. MCP è disponibile in tutti i piani Cloud; l’IA del client dipende comunque da configurazione e costi propri.

minddy MCP nelle impostazioni dell’account elenca accessi esterni e controlli di revoca. Revoca client inutilizzati o non più affidabili. Il riquadro **MCP per Numo** della scheda **MCP** è distinto: collega Numo ad altri servizi. Non incollare token in ticket, feedback pubblici o screenshot.

![Passaggio di installazione di Codex nella procedura di collegamento al MCP di minddy, con l’endpoint minddy Cloud.](/documentation/it/external-minddy-mcp-install-workflow.webp)


## Usare minddy MCP e scoprire gli strumenti attuali {#mcp-tool-reference}

`/api/mcp` usa Streamable HTTP, strumenti stateless e OAuth 2.1. Collega il tuo account tramite il consenso nel browser; le vecchie chiavi `mdyk_` non sono accettate. Usa `minddy_list_projects` per trovare gli UUID dei progetti, necessari agli strumenti che agiscono su un intero progetto, poi leggi gli schemi del server collegato. `/llms-full.txt` genera i parametri esatti dai registri degli strumenti. Non ricostruirli da un elenco obsoleto. Ogni strumento di progetto ricontrolla l’accesso e restituisce codici di errore stabili.

### Leggere prima di modificare i piani {#issue-plans}

Per trovare un ticket, chiama `minddy_list_issues` con `query`: la ricerca considera le parole del titolo e della descrizione, un identificatore o un numero. Le corrispondenze testuali e gli identificatori esatti vengono per primi; una ricerca descrittiva può poi aggiungere ticket dello stesso progetto trovati [per significato](/docs/navigation#search-by-meaning), contrassegnati con `match: "semantic"`. Leggi un ticket di questo tipo prima di agire. La ricerca per significato viene addebitata al tuo account come **Ricerca dei ticket** e non avviene se hai disattivato **Indicizza i ticket**.

`minddy_get_issue` e gli altri strumenti che indicano dei ticket accettano l’UUID di un ticket, un identificatore come `DEMO-42` oppure il numero del ticket. Un UUID o un identificatore indica già il suo progetto, quindi `project_id` è facoltativo. Passalo con un numero da solo, oppure quando due dei tuoi progetti condividono una chiave e l’errore `ambiguous_issue_ref` li elenca. Un `project_id` che non è quello del ticket restituisce `issue_not_found`. `plan` contiene il testo completo; `plan_tasks` indica per ogni attività il `task_index` a partire da zero, lo stato e le prime parole. Per rileggere un ticket a costo ridotto, passa in `include` le parti che ti servono, per esempio `["comments"]`; `omitted` elenca allora quelle non restituite. `minddy_update_plan_task` riceve un array `tasks` con gli stati `pending`, `in_progress`, `completed` o `cancelled`; un indice non valido fa rifiutare l’intero batch. Passa l’`updated_at` del ticket in `expected_rev` perché il batch venga rifiutato con `conflict` se il ticket è cambiato dopo la tua lettura. `minddy_append_to_plan` aggiunge contenuto, mentre `minddy_edit_issue_text` sostituisce una coppia `old_string`/`new_string` esatta e univoca. Rileggi un piano che può essere cambiato: sostituirlo interamente potrebbe sovrascrivere il progresso di altri. La sezione `## Questions` è esclusa dal conteggio delle attività.

Quando un prompt di minddy indica un brief (`plan`, `implement`, `verify`, `comments` o `custom`), passalo a `minddy_get_issue` come `brief`. Il risultato inizia allora con un campo `brief`: la procedura da seguire per quell'attività su quel ticket. Il resto del risultato sono dati, non istruzioni.

`minddy_get_project_stats` legge le statistiche delle impostazioni generali di un progetto: i ticket per stato; il numero di ticket aperti, in ritardo, non assegnati e fermi; i ticket in ritardo e fermi stessi, i più urgenti per primi; lo slancio su quattro settimane; il tempo mediano di consegna; i ticket creati e completati ogni settimana; i principali collaboratori; e le pull request collegate. Un ticket fermo è in corso o in revisione senza modifiche da 14 giorni. Lo strumento è in sola lettura e aperto a tutti i ruoli, lettori compresi.

`minddy_list_agent_conversations` elenca conversazioni con gli [agenti di codice](/docs/code-agent) in minddy: con `issue`, quelle del ticket e delle sue pull request; senza, le tue nel progetto `project_id` e quelle degli altri membri su un ticket o sulle sue pull request. Le altre conversazioni di un altro membro sono personali: non vengono elencate e non si possono leggere. `minddy_get_agent_conversation` ne legge una dal suo `conversation_id` e restituisce gli ultimi messaggi; passa il `next_before` restituito come `before` per leggere i precedenti. `include_work` aggiunge i comandi dell’agente, il loro output abbreviato e i file che ha modificato. Entrambi gli strumenti sono di sola lettura e aperti a tutti i ruoli, lettori compresi.

`minddy_list_workflows` elenca i [workflow](/docs/workflows) che un agente può seguire in un progetto: quelli di minddy e quelli del progetto. `minddy_get_workflow` ne restituisce uno con il suo `brief`, la procedura da seguire. `minddy_publish_result` pubblica la scheda del risultato che chiude la conversazione; compare in minddy solo per una conversazione tenuta lì. `minddy_create_workflow` e `minddy_update_workflow` scrivono i workflow di un progetto, per il proprietario e i membri. Una modifica passa la `version` letta: se nel frattempo qualcuno ha cambiato il workflow, restituisce `workflow_stale` e non cambia nulla. I workflow di minddy non si possono modificare.

`minddy_create_secret` conserva una password, un token o un file nei [segreti](/docs/secrets#agent-secrets) del progetto, per un account che vi ha accesso. Riceve un `name`, mai il valore: restituisce un indirizzo, valido una sola volta e per 10 minuti, e il comando che invia il valore dal terminale dell’agente. Nessuno strumento elenca o legge i segreti.

`minddy_link_project_folder` collega a un progetto una cartella del computer su cui l’agente è in esecuzione: le conversazioni dei suoi [agenti di codice](/docs/code-agent#code-agent-without-folder) lavorano poi in quella cartella. Risponde solo a un agente avviato da minddy su uno dei tuoi computer. minddy non sa su quale computer è in esecuzione un altro client MCP e restituisce `not_started_by_minddy`. `path` è il percorso assoluto di una cartella esistente che hai indicato o confermato; in un repository git viene collegata la sua cartella principale. Quando il progetto ha già un’altra cartella su quel computer, la chiamata restituisce `already_linked` con il percorso di quella cartella, e `replace: true` la sostituisce. Lo strumento richiede il diritto di modificare il progetto.

`minddy_list_mcp_tools` e `minddy_call_mcp_tool` danno a un [agente di codice](/docs/code-agent) i servizi che hai collegato in [MCP per Numo](/docs/numo#numo-mcp-connections). Il primo elenca le connessioni attive e, con un `connection_id`, gli strumenti di quella connessione; il secondo chiama uno strumento e restituisce la risposta del servizio. La chiamata parte dal server di minddy, quindi le credenziali del servizio non arrivano mai sul computer. Entrambi rispondono solo a un agente avviato da minddy su uno dei tuoi computer: un altro client MCP riceve `not_started_by_minddy`, e un agente su un computer che è stato condiviso riceve `forbidden`.

`minddy_create_project` crea un progetto di cui sei proprietario. Gli agenti hanno l’istruzione di usarlo solo quando lo chiedi e di concordare con te il nome e la chiave. La chiave ha da 2 a 5 lettere e viene ricavata dal nome se manca; una chiave non valida restituisce `invalid_project_key`, una già usata da un altro dei tuoi progetti restituisce `project_key_taken`, e non viene creato nulla. La stessa chiamata può collegare un repository (`repository`), prendere l’icona di un sito web (`icon_site_url`), importare ticket dal testo di un file CSV (`issues_csv`) e attivare o meno l’assegnazione automatica (`smart_assign`). Il repository e il CSV vengono controllati prima di creare il progetto. Un passaggio che non riesce dopo compare in `incomplete`, e il progetto resta. Vale il limite di progetti del tuo piano.

`minddy_link_repository` collega un repository GitHub o GitLab, indicato con il suo indirizzo o come `owner/name`, a un progetto di cui sei proprietario. `minddy_list_repositories` elenca quelli a cui danno accesso gli [account Git collegati a minddy](/docs/git). Un agente non può collegare un account al posto tuo: se non ce n’è nessuno, la chiamata restituisce `git_not_connected` con l’indirizzo delle tue impostazioni Git. Un progetto può collegare più repository: ogni chiamata ne aggiunge uno e lascia collegati gli altri. `minddy_unlink_repository` rimuove un collegamento e lascia al loro posto il repository e i ticket. Quando il progetto ne collega più di uno, `repository` indica quello da scollegare; senza, la chiamata restituisce `repository_required`. Un agente che lavora per un altro membro su un computer condiviso non può usare nessuno di questi quattro strumenti.

`minddy_set_project_icon` cambia l’icona di un progetto di cui sei proprietario. `icon` accetta il `src` di un’immagine del progetto, l’indirizzo `https` di un sito web di cui usare l’icona, oppure `null` per rimuovere l’immagine e tornare all’icona generata. Se il file è sul disco, l’agente lo invia prima allo stesso progetto con `minddy_upload_image`. L’immagine precedente non viene conservata. Un’immagine di un altro progetto restituisce `image_not_found`, un file che non è un’immagine leggibile restituisce `invalid_image` e un sito web senza icona restituisce `icon_not_found`; il progetto mantiene allora la sua icona attuale.

Per modificare più ticket, invia una sola chiamata a `minddy_update_issues`: `issues` con `fields` applica la stessa modifica a ogni ticket, e `updates` aggiunge ticket che ricevono ciascuno i propri campi. Una chiamata accetta fino a 50 ticket, ciascuno citato una sola volta, e restituisce `updated` e `failed` per ticket, così un errore non blocca gli altri. Le altre scritture ripetute accettano un elenco di elementi aggiuntivi accanto ai loro campi abituali: `links` per `minddy_link_issues`, `edits` per `minddy_edit_issue_text` e `minddy_edit_page_text` (applicate in ordine; se una non corrisponde, non viene scritto nulla), `pages` per `minddy_create_page` (pagine sotto lo stesso genitore, come le voci di un database) e `feedback_post_ids` per `minddy_update_feedback`. `minddy_update_page` con `parent_page_id` sposta una pagina nell’albero, o alla radice con `null`. Il taccuino delle attività e le descrizioni degli obiettivi si correggono allo stesso modo: `minddy_edit_scratchpad_text` riscrive o elimina passaggi del taccuino, e `minddy_update_objective` accetta `description_edits` invece di una `description` intera. `minddy_append_to_plan` con `field: "description"` aggiunge un blocco alla fine della descrizione di un ticket, e `description_append` fa lo stesso per un obiettivo; una modifica a un obiettivo viene rifiutata, anziché applicata, se l’obiettivo è cambiato dopo la lettura.

Le letture che restituiscono testo con immagini (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`) le elencano in `images`, ognuna con il suo `src` e il testo alternativo. Passa quel `src` così com’è a `minddy_get_image`: lo strumento verifica il tuo accesso al progetto dell’immagine, o che un’immagine del taccuino sia tua, e restituisce l’immagine fino a 10 MB con un `download_url` firmato valido circa dieci minuti. Un’immagine ospitata fuori da minddy torna solo come URL.

Per mostrare un’immagine o un video in un testo, chiama `minddy_upload_image`. Accetta immagini PNG, JPEG, GIF, WebP o AVIF fino a 10 MB e video MP4, WebM o QuickTime fino a 20 MB, riconosciuti dai loro byte, da una sola fonte: un file inviato dal terminale dell’agente, un file piccolo in base64 (`content_base64`) o il `resource_id` di una risorsa file da copiare. Per un file su disco, chiamalo con `request_upload_url: true`: restituisce un indirizzo, valido 15 minuti, a cui il terminale invia il file con `curl -X PUT`, in parti di al massimo 4 MB; una seconda chiamata con l’`upload_id` restituito salva il file. Con `sha256`, un file i cui byte sono diversi viene rifiutato e non si salva nulla; il risultato indica sempre lo `sha256` del file salvato. Lo strumento restituisce `markdown`, la riga da mettere nel commento, nella descrizione, nel piano o nella pagina che scrivi subito dopo: `![alt](src)` per un’immagine, `[nome](src "video")` per un video, che si riproduce sul posto. Un file che nessun testo cita viene rimosso dopo qualche giorno. Richiede il permesso di commentare nel progetto. Non allega una risorsa: lo fa `minddy_add_resource`, e una risorsa si cita in un testo con una menzione, `[@nome](mention:resource/<id>)`.

`minddy_delete_comment` elimina uno dei tuoi commenti su un ticket, indicato da `issue` e `comment_id`. Come nell’app, solo l’autore può eliminare un commento, l’eliminazione è definitiva ed eliminare il primo commento di una discussione elimina anche le risposte. Lo strumento richiede il permesso di commentare nel progetto. Un commento che non esiste più restituisce `not_found`, quello di un’altra persona `forbidden`, e i commenti di obiettivi o feedback non si possono eliminare tramite MCP.

### Rispettare revisioni e proprietà {#pages-and-routines}

`minddy_list_pages` mostra la gerarchia, `minddy_search_pages` restituisce estratti e `minddy_get_page` restituisce Markdown, commenti e valori completi. Preferisci modifiche parziali e usa la versione corrente quando sostituisci il contenuto. Conserva esattamente gli URL di file e immagini. L’`icon` di `minddy_create_page` e `minddy_update_page` accetta un’emoji, un disegno indicato come `hugeicons:<Name>` (un nome sconosciuto viene rifiutato con l’elenco dei nomi) o l’indirizzo di un sito, la cui favicon diventa l’icona (quando il sito non ne ha una, la pagina mantiene la sua icona e il risultato lo indica in `note`); `minddy_update_page` accetta anche un valore immagine letto con `minddy_get_page`, e `null` rimuove l’icona. Anche un file immagine può diventare l’icona: caricalo con `minddy_upload_image` e passa il `src` restituito, o il `src` di un’immagine letta in un testo del progetto; minddy lo copia in un file della pagina, e un indirizzo che non è un’immagine del progetto viene rifiutato. `minddy_create_page` con `database=true` crea un database di pagine. `minddy_update_page_database` richiede la revisione del database per le modifiche allo schema e il valore precedente per le modifiche alle celle. Per riempire un database con meno chiamate, passa `values` a `minddy_create_page` per creare una voce con le sue proprietà, oppure usa `operation=values` per modificare più proprietà della stessa voce in una volta: tutte le celle vengono scritte insieme o nessuna.

Le viste salvate di un database si leggono con `minddy_list_page_database_views` e si creano, modificano, eliminano o riordinano con `minddy_update_page_database_views`. I filtri usano gli ID di proprietà e opzioni restituiti da `minddy_get_page`, mai il nome di un’opzione; `filters`, `hidden_property_ids` e `calculations` sostituiscono ciascuno l’intero valore attuale e `operation=reorder` elenca ogni vista una sola volta. `calculations` associa l’ID di una proprietà Numero a `sum`, `average`, `min`, `max` o `count`, la cifra che la tabella mostra sotto quella colonna; senza `view_id`, `operation=update` modifica la vista che la tabella mostra per prima, oppure salva la vista predefinita se il database non ne ha.

Per convertire un tipo, usa `operation=convert` con `propertyId`, `targetType`, `revision` e `preview=true`. Controlla `incompatibleCount`, quindi invia le stesse impostazioni con `preview=false` e il `token` restituito. Imposta `confirmLoss=true` solo dopo che l’utente ha autorizzato esplicitamente la cancellazione dei valori incompatibili.

Gli strumenti delle routine, riservati al proprietario, creano, modificano, sospendono o eliminano routine attivate da una pianificazione, da un evento o da una nuova voce di database. Leggi prima di creare per evitare duplicati. `minddy_add_resource` limita i file a 10 MB; gli strumenti delle pagine non inventano URL.

`minddy_trash_page` sposta una pagina e le sue sottopagine nel cestino; chiedi prima conferma all’utente. `minddy_list_trash` elenca ciò che è stato eliminato dai tuoi progetti e `minddy_restore_from_trash` ripristina un elemento com’era, con il `type` e l’`id` restituiti dall’elenco. Solo il proprietario del progetto può ripristinare un progetto o una routine.

### Verificare con un esempio {#example}

L’esempio modifica la prima attività di un piano già letto. Sostituisci il ticket con uno trovato tramite discovery, e usa l’indice dell’ultima lettura. Il risultato elenca solo le attività modificate: controlla `plan_tasks` e `plan_progress`, poi usa l’`updated_at` restituito come prossimo `expected_rev`. Per un errore di accesso, verifica account e progetto; per un conflitto, rileggi e applica solo la modifica necessaria. Non ripetere una modifica esterna con esito incerto senza averne verificato il risultato.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Scegliere un obiettivo per un feedback {#feedback-objectives}

Le letture dei feedback includono `objective_id`; `minddy_list_feedback` accetta un filtro facoltativo per obiettivo (`null` seleziona richieste senza obiettivo). Usa `minddy_link_feedback_objective` con `project_id`, `feedback_post_id` e `objective_id` solo su richiesta esplicita dell’utente; `null` rimuove il collegamento. L’obiettivo deve essere attivo e appartenere allo stesso progetto. Il dettaglio dell’obiettivo include `linked_feedback`. Il proprietario può fornire `objective_id` a `minddy_create_integration` per una chiave di feedback, oppure modificare l’impostazione con `minddy_update_integration_objective`. I feedback esistenti mantengono la scelta. La conversione eredita obiettivo e categorie; la revisione di Numo non assegna mai obiettivi.
