---
{
  "id": "install-locally",
  "locale": "it",
  "title": "Istanze locali",
  "shareHighlights": [
    {
      "text": "locali",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Installa un’istanza locale privata che l’app desktop esegue in Docker, aggiorna e salva, oppure apri un clone preparato.",
  "topic": "Gestire un’istanza",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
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
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts",
      "lib/desktop/local-instance.ts",
      "lib/desktop/local-docker.ts",
      "desktop/src/local-runtime.ts",
      "desktop/src/local-backend.ts",
      "desktop/src/local-instance-store.ts",
      "scripts/desktop-self-host-kit.mjs",
      "scripts/local-instance.mjs",
      "lib/mcp-agents.ts",
      "components/settings/mcp-connect-panel.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "lib/managed-services.ts",
      "lib/instance-variables.ts",
      "app/api/account/mfa/route.ts",
      "components/settings/account-security-section.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/auth/desktop-local-sign-in.tsx",
      "lib/desktop/local-sign-out.ts",
      "app/api/auth/signup/route.ts",
      "components/desktop/install-progress.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/desktop/recovery-copy.ts",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: translated from English revision 36; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 35; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/it.json); agent:claude-code (MIN-1178 lot: translated from English revision 32; see the English fact for sources); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-858 second-instance passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1162 passages on the loopback ports and View log, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1174 loopback sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1166 invitations passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1164 two-factor sentence translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
  ],
  "aliases": [],
  "tags": [
    "Avviare un’istanza locale dall’app desktop"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/it/install-locally-flow.svg",
      "alt": "Schema: L’app installa e aggiorna minddy. Applicazione loopback: porta 6463. Supabase minimo e dati duraturi. Uscire ferma app e backend.",
      "caption": "L’app desktop installa, avvia, aggiorna e ferma l’istanza locale; i suoi dati restano in volumi Docker.",
      "revision": 39,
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
            "title": "L’app installa e aggiorna minddy"
          },
          {
            "title": "Applicazione loopback: porta 6463"
          },
          {
            "title": "Supabase minimo e dati duraturi"
          },
          {
            "title": "Uscire ferma app e backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/it/install-locally-wizard.webp",
      "alt": "Assistente pubblico di installazione con il profilo per questo computer selezionato.",
      "caption": "Scegli l’installazione personale quando l’applicazione desktop deve gestire i servizi locali.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        660
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## Installare minddy su questo computer {#install-locally}

Un’istanza locale esegue minddy in Docker su un solo computer, con un proprio database, per una valutazione o per uso personale. I suoi dati restano su quel computer. L’app desktop la installa, la avvia e la ferma, la aggiorna e ne fa il backup: non installi nessuno strumento a mano e non digiti nessun comando Docker. Servono Docker e Supabase CLI, che l’app installa o aggiorna se mancano o sono troppo vecchi. Prevedi almeno 4 GB di RAM libera, due core CPU e 10 GB liberi su SSD; sono consigliati 8 GB, quattro core e 20 GB. Installa prima l’app desktop firmata dalla pagina di download. Windows usa Microsoft Store; macOS e Linux usano i download della loro piattaforma.

1. Apri l’app desktop. Si avvia su minddy Cloud: al primo avvio si apre la sua schermata **Accedi o registrati**. Fai clic su **Ospita minddy in autonomia**, in fondo a questa schermata. Dopo l’accesso, apri la stessa schermata con **Connect to a Server…** nel menu nativo minddy (il menu nativo è in inglese; su Windows e Linux premi Alt per mostrare la barra dei menu) oppure da **Impostazioni account** → **Preferenze** → **App desktop** → **Server connesso** → **Cambia…**.
2. In **Ospita minddy in autonomia**, scegli **Installa su questo computer**.
3. In **Requisiti**, l’app verifica Supabase CLI e Docker. Uno strumento mancante mostra **Non trovato, verrà installato**. Una Supabase CLI diversa dalla versione 2.115.0 mostra **Trovata la versione …, verrà aggiornata**. Un Docker Engine precedente alla 27.0.0 mostra **Trovata la versione …, serve la 27.0.0 o successiva**, e la nota sotto l’elenco dice che l’aggiornamento riavvia Docker, il che ferma gli altri tuoi container finché non torna attivo; **Installa** poi lo aggiorna. Un Docker installato ma fermo mostra **Installato ma non avviato, verrà avviato**, e uno ancora in avvio mostra **Installato ma non risponde ancora, minddy lo aspetterà**. Un Docker già installato non viene mai reinstallato. Su Linux, un Docker che il tuo account non può ancora usare mostra **Il tuo account non può ancora usarlo, riceverà l’accesso**. Non devi installare nulla prima: **Installa** se ne occupa. **Verifica di nuovo** ripete il controllo. Quando Docker va installato o aggiornato, **Cosa ti chiederà il computer**, sotto l’elenco, annuncia le finestre che aspetteranno la tua risposta.
4. Fai clic su **Installa**. Non c’è nessuna cartella da scegliere né email da indicare: una nota spiega che minddy crea il tuo account su questo computer e ti fa accedere da solo.
5. Tieni aperta la finestra durante le quattro fasi. La fase in corso mostra i suoi passaggi. **Prepara Docker** scarica, installa, aggiorna o avvia Docker, secondo ciò che serve a questo computer, e mostra subito un segno di spunta quando Docker è pronto. **Scarica minddy**, seguito dal numero di versione, scarica l’immagine del server di minddy della versione con cui l’app è stata compilata. L’app conosce questa immagine dal suo digest, quindi Docker non ne accetta altre. **Prepara il database** installa Supabase CLI se manca, scarica il database, rende il tuo account locale amministratore dell’istanza, avvia Supabase in Docker e applica le migrazioni e la configurazione Storage della versione. **Apri minddy** avvia il server e il suo scheduler, attende che il server risponda e crea il tuo account sull’istanza. Un passaggio in corso mostra il tempo trascorso, un download quanto è già arrivato. Dopo un minuto senza novità, il passaggio indica che è ancora in corso. **Tocca a te** significa che una finestra di sistema aspetta la tua risposta; se non la vedi, cercala dietro le altre finestre. La prima installazione può richiedere alcuni minuti, mentre Docker scarica le immagini.
6. Quando minddy è in esecuzione, l’app lo apre con il tuo account locale già connesso.

L’istanza si trova nella cartella `instances/default` della cartella dei dati utente dell’app: le sue impostazioni (`.env.local`), la sua configurazione Supabase, i suoi log e i suoi backup. Il database e i file stanno in volumi Docker che prendono il nome dal progetto Supabase proprio dell’istanza (`minddy_desktop_` seguito da otto caratteri), quindi un progetto Supabase che sviluppi sullo stesso computer non viene mai toccato. Il server risponde sulla porta 6463. Supabase usa le porte 54321 e 54322, oppure la coppia libera successiva (54421 e 54422, e così via) se un altro programma le occupa; l’app registra le porte scelte e le mantiene. Anche le chiavi che aprono i dati, come la chiave radice di cifratura, sono conservate cifrate nel portachiavi del sistema, così una reinstallazione le ritrova.

L’account locale è un account normale, con il nome del tuo account utente del computer e l’indirizzo `owner@local.minddy.app`. Amministra l’istanza, e impostazioni e proprietà dei progetti funzionano come al solito. L’app genera la sua password e la conserva cifrata nel portachiavi del sistema: non la digiti mai e la pagina riceve solo una sessione. Ogni volta che la finestra mostra questa istanza, l’app fa accedere l’account da sola dietro una breve schermata **Apertura del tuo minddy…**. Se installi di nuovo dopo una disinstallazione che ha conservato i dati, l’app riprende quei dati, ritrova lo stesso account e gli assegna una nuova password. Vale solo per un’istanza installata dall’app: una cartella aperta con **Usa un’installazione esistente** › **Su questo computer** mantiene i propri account e l’accesso abituale, e i server remoti usano sempre l’accesso abituale. L’app scrive anche `MINDDY_CONFIG_OVERRIDES=1` nel file `.env.local` dell’istanza, così la scheda **Variabili** della dashboard di amministrazione modifica le variabili dell’istanza; vedi [modificare le variabili dell’istanza](/docs/instance-administration#instance-variables).

L’app vi scrive anche `MINDDY_LOCAL_OWNER_ADMIN=1`, così l’account locale apre la dashboard di amministrazione senza autenticazione a due fattori. La sezione Sicurezza non offre l’autenticazione a due fattori su questa istanza. Vedi [la console di amministrazione](/docs/instance-administration#instance-administration). Per accedere a questa istanza da un browser sullo stesso computer, dai una password all’account con **Imposta la mia password** nelle impostazioni di sicurezza; l’app poi accede con quella password.

**Esci** lascia questa istanza su **Disconnessione effettuata**, e l’app non accede più da sola finché non fai clic su **Accedi come** seguito dal tuo nome, o finché non riavvii l’app. Non viene chiesto alcun indirizzo né alcuna password, e le registrazioni sono chiuse: l’istanza ha un solo account, il tuo. **Cambia server** apre **Ospita minddy in autonomia**, dove la scheda **minddy Cloud** riporta a Cloud; da Cloud, **Apri minddy in locale** in **Ospita minddy in autonomia** riavvia questa istanza e ti fa accedere. Se l’app non risponde entro 30 secondi, **minddy non è riuscito a farti accedere** offre **Riprova** e **Mostra log**, che apre la cartella dei log dell’istanza. Puoi passare a Cloud anche con **Usa minddy Cloud**, in **Impostazioni account** → **Preferenze** → **App desktop**.

Supabase CLI si installa senza diritti di amministratore in una cartella `toolchain` dentro la cartella dei dati utente dell’app. Proviene dalla release GitHub della stessa Supabase CLI, verificata con il digest SHA-256 che l’app porta con sé, e non sostituisce una Supabase CLI già presente nel sistema: l’app la mette in testa al `PATH` solo per i propri processi.

Docker passa dalla conferma del tuo sistema. Su macOS e Windows, l’app scarica Docker Desktop, verifica che sia firmato da Docker Inc, lo installa e lo avvia in background. Installare Docker Desktop accetta il Docker Subscription Service Agreement, come dice la nota dei requisiti, quindi Docker Desktop non lo richiede di nuovo. Può comunque porre domande proprie al primo avvio. macOS chiede una password di amministratore in una finestra che dice «minddy ha bisogno della tua password per installare Docker.»; Windows chiede l’autorizzazione tramite Controllo account utente. Un Docker Desktop troppo vecchio viene aggiornato allo stesso modo: si ferma, viene sostituito e riparte. Su Linux, un’unica richiesta della password di sistema installa o aggiorna Docker Engine con lo script ufficiale `get.docker.com` di Docker, avvia il servizio Docker e ti aggiunge al gruppo `docker`. Esci e rientra nella sessione perché il tuo account possa usare Docker, poi fai clic su **Riprova**. Se Docker Desktop per Linux è installato, l’app lo avvia senza quella richiesta.

Ogni volta che l’app ha bisogno di Docker e lo trova fermo, lo avvia in background e lo aspetta. Un Docker già in avvio viene solo aspettato. Docker Desktop non apre la sua dashboard: l’app disattiva l’impostazione che la apre all’avvio, a meno che tu non l’abbia cambiata, e non apre mai Docker Desktop una seconda volta mentre è in esecuzione. Il log di esecuzione dell’app, incluso in **Export Diagnostic…**, registra cosa ha risposto Docker e cosa ha fatto l’app. Uscire dall’app ferma minddy e il suo stack Supabase, ma lascia Docker in esecuzione per gli altri programmi. Mentre l’app è aperta, Docker riavvia da solo i container di minddy dopo un crash o dopo un riavvio di Docker.

Come un’installazione manuale, la nuova istanza cifra il contenuto dello spazio di lavoro per impostazione predefinita. Vedi la [cifratura dello spazio di lavoro](/it/documentazione/workspace-encryption#workspace-encryption).

La nuova istanza non ha un’IA condivisa. Aggiungi la tua chiave di un fornitore in **Impostazioni account** → **IA**, oppure aggiungi un fornitore in **Fornitori** nella scheda **IA** della dashboard di amministrazione per condividerlo con tutti gli account di questa istanza ([condividere un’IA dell’istanza](/docs/instance-configuration#instance-ai)). Dopo il profilo, i primi passi si aprono su **Configura la tua istanza**, dove **Configura** accanto all’IA aggiunge un fornitore senza uscirne ([configurare l’istanza dai primi passi](/it/documentazione/instance-administration#instance-setup)).

![Schema: L’app installa e aggiorna minddy. Applicazione loopback: porta 6463. Supabase minimo e dati duraturi. Uscire ferma app e backend.](/documentation/it/install-locally-flow.svg)

## Aggiornamenti di un’istanza locale {#local-updates}

Ogni versione dell’app desktop porta con sé la versione di minddy che installa. Quando un’istanza usa una versione precedente a quella che l’app porta con sé, l’app te lo chiede prima di avviarla, in una schermata che indica entrambe le versioni:

- **Aggiorna** installa la nuova versione, poi apre la tua istanza.
- **Più tardi** avvia l’istanza con la versione attuale. L’app te lo chiede di nuovo alla prossima apertura.
- **Salta questa versione** avvia anch’essa l’istanza con la versione attuale. L’app te lo chiede di nuovo quando porta con sé una versione più recente.

Un’istanza che mantieni sulla sua versione funziona come prima. Per aggiornarla in seguito, scegli **Local Instance** › **Update to minddy**, seguito dal numero di versione, nel menu nativo minddy.

L’aggiornamento avviene dietro una schermata **Aggiornamento della tua istanza** con i suoi passaggi:

1. **Fai il backup dei tuoi dati** scrive un archivio di backup del database e dei file nella cartella `backups` dell’istanza. Se il backup non riesce, non succede nient’altro: l’istanza continua con la versione precedente.
2. **Scarica minddy**, seguito dal nuovo numero di versione, scarica la nuova immagine del server.
3. **Aggiorna il database** applica le migrazioni della nuova versione. La versione principale di PostgreSQL di un’istanza esistente non cambia mai con un aggiornamento.
4. **Avvia minddy** avvia il nuovo server, e **Verifica che minddy risponda** attende il suo controllo di stato.

Se la nuova versione non risponde, l’app riavvia quella precedente e te lo dice: i tuoi dati sono stati salvati prima dell’aggiornamento, e le migrazioni restano compatibili con la versione precedente. L’app te lo chiede di nuovo al suo avvio successivo.

Un’istanza che una versione precedente dell’app aveva installato in una cartella a tua scelta viene ripresa al suo primo avvio con questa versione: l’app copia le sue impostazioni in `instances/default` e mantiene il suo progetto Supabase, le sue porte e le sue chiavi, così i dati restano dove sono. Questo primo avvio passa per i passaggi di aggiornamento qui sopra, backup compreso, senza chiedere: l’app non ha un’immagine della versione precedente con cui continuare. La cartella resta com’era; quando l’istanza è in esecuzione, puoi eliminarla.

Mentre l’istanza è in esecuzione, l’app verifica ogni minuto che minddy risponda. Dopo due verifiche senza risposta, riavvia il server, aspettando un po’ di più prima di ogni tentativo, fino a cinque volte di seguito. Oltre, lascia l’istanza com’è finché non la riavvii.

## Il menu Local Instance {#local-instance-menu}

Mentre l’app desktop mostra un’istanza che ha installato, il menu nativo minddy contiene il sottomenu **Local Instance**. Le sue voci sono in inglese.

- **Update to minddy**, seguito da un numero di versione, compare finché un aggiornamento dell’istanza è in attesa. Dopo una conferma, avvia l’[aggiornamento](#local-updates).
- **Restart** ferma l’istanza e la riavvia.
- **Back Up Now** scrive un archivio di backup nella cartella `backups` dell’istanza, nello stesso formato dei backup di un’installazione su server; vedi [backup e ripristino](/docs/backups-and-restoration#minddyctl). **Show Backups** apre quella cartella.
- **Restore a Backup…** sostituisce i dati dell’istanza con un archivio, dopo una conferma. Un archivio di un’altra installazione di minddy chiede anche il file della passphrase di quel server, `backup.passphrase`. I dati attuali non vengono eliminati: restano nei loro volumi Docker accanto a quelli ripristinati. Se il ripristino non riesce, l’istanza riparte sui suoi dati attuali. Quando un aggiornamento dell’istanza è in attesa, ripristinare un backup lo installa, e la conferma lo segnala.
- **Export Diagnostic…** salva un file di testo con lo stato dell’istanza, la versione di Docker, i suoi container e i suoi log recenti, senza chiavi né password. Allegalo quando segnali un problema.
- **Uninstall…** ferma l’istanza ed elimina i suoi container e le immagini scaricate. **Elimina e conserva i miei dati** conserva database, file e chiavi, così un’installazione successiva li riprende. **Elimina tutto** elimina anche database, file e backup da questo computer, e non si può annullare. In entrambi i casi Docker e Supabase CLI restano installati. Puoi anche partire da **Elimina l’istanza locale**, in **Impostazioni account** → **Preferenze** → **App desktop** o sotto le scelte di **Ospita minddy in autonomia**. Se Docker non riesce a eliminare tutto, l’app lo indica e conserva l’istanza, così puoi riprovare.

## Usare un clone preparato {#launch}

Prepara tu il clone se vuoi scegliere la versione o esaminare il repository prima di avviarlo. Usa un clone dedicato e seleziona al suo interno la versione da valutare prima di installare le dipendenze.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

Le nuove installazioni locali cifrano per impostazione predefinita i contenuti dello spazio di lavoro. Per registrare una scelta esplicita, esegui `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (oppure `--encryption disabled`) nel clone prima di aprirlo nell’app; gli avvii successivi mantengono la scelta salvata.

Apri il passaggio **Ospita minddy in autonomia** come nel primo passaggio qui sopra, scegli **Usa un’installazione esistente**, poi **Su questo computer**, e seleziona la radice del clone. L’app esegue `self-host:local --no-open`, prepara Supabase minimo, applica migrazioni e Storage, compila quando necessario e attende `/api/health` prima di aprire la registrazione. Ascolta solo su loopback, porta 6463, ricorda la cartella e gestisce avvio e arresto. La guida pubblica di installazione descrive la stessa installazione personale.

A ogni avvio, se il Supabase locale è ancora in esecuzione con l’autenticazione a due fattori disattivata mentre la configurazione del clone la attiva, come dopo un aggiornamento da una versione vecchia, minddy riavvia Supabase una volta perché l’impostazione si applichi. I tuoi dati restano.

Ogni installazione ha le proprie chiavi Supabase. Il primo avvio genera un segreto JWT, le chiavi `anon` e `service_role` firmate con esso e le chiavi `sb_publishable_` e `sb_secret_`, poi le scrive nel file `.env.local` del clone, da cui la CLI di Supabase le legge. Supabase gira nella rete Docker `minddy_local`, e le sue porte sono pubblicate solo su `127.0.0.1`: l’API sulla porta 54321 e PostgreSQL sulla porta 54322 rispondono a questo computer, non alla tua rete. Docker Desktop ignora l’impostazione di loopback della rete stessa, quindi minddy assegna questo indirizzo a ogni porta quando la CLI di Supabase crea i container. Se Docker pubblica comunque una porta oltre questo computer, minddy ferma Supabase e spiega perché invece di lasciare il database sulla tua rete. Il database mantiene la password della CLI di Supabase, `postgres`, che la CLI non permette di cambiare, quindi i programmi su questo computer possono ancora raggiungerlo. Un’istanza avviata da una versione precedente usava le chiavi pubbliche della CLI di Supabase, su tutte le interfacce di rete. Il primo avvio con questa versione le dà chiavi proprie e riavvia Supabase una volta; i tuoi dati restano. Per un’istanza che ha installato, l’app desktop lo fa al prossimo avvio anche se il clone è più vecchio, e mostra una notifica. Gli account collegati all’istanza devono accedere di nuovo, tranne l’account dell’app, che accede da solo.

![Assistente pubblico di installazione con il profilo per questo computer selezionato.](/documentation/it/install-locally-wizard.webp)

## Eseguire una seconda istanza accanto alla prima {#second-instance}

Per provare una versione o un branch senza toccare l’istanza che usi ogni giorno, avviane una seconda da un clone che hai preparato e dalle un nome:

```bash
pnpm self-host:local -- --instance test
```

Ha un proprio progetto Supabase (`minddy-test`), quindi account e dati propri, e porte proprie, scelte al primo avvio e poi mantenute. Il terminale mostra il suo indirizzo, per esempio `http://localhost:6481`; `--port` lo cambia. Le sue impostazioni e il suo `.env.local` stanno nella cartella `.minddy/instances/test/` del clone; `supabase/config.toml` e `.env.local` del clone non vengono modificati. L’istanza gestita dall’app desktop continua a funzionare accanto.

Ctrl+C arresta l’istanza e il suo Supabase; i dati restano per l’avvio successivo. Se l’hai avviata con `--keep-backend`, `pnpm self-host:local -- --instance test --stop` arresta il suo Supabase. Per eliminare l’istanza con i suoi account, i suoi dati e la sua cartella, esegui `pnpm self-host:local -- --instance test --destroy` e digita il suo nome per confermare.

## Attività pianificate di un’istanza locale {#scheduled-work}

Un’istanza locale esegue le sue attività pianificate solo mentre minddy è in esecuzione su questo computer: routine, il lavoro di Numo in background, la riscrittura delle pagine, Smart Fill, l’assegnazione automatica, l’indice di ricerca e la pulizia dei file orfani. Quando il computer è in sospensione o spento, o quando chiudi l’app desktop, non viene eseguito nulla. Quando minddy riparte, ogni attività che ha saltato il suo orario viene eseguita una volta: la pulizia notturna persa a computer spento parte all’avvio, e una routine persa alle 9:00 parte subito, segnata come in ritardo nelle sue esecuzioni. Le occorrenze perse non vengono mai ripetute una per una. Su un’istanza installata dall’app, un container di pianificazione si avvia e si ferma con il server; `pnpm self-host:local` fa lo stesso per un clone. Entrambi usano il `CRON_SECRET` scritto in `.env.local`. **Attività pianificate**, nella scheda **Istanza** della console di amministrazione, mostra l’ultima e la prossima esecuzione di ogni attività. Per routine che devono partire a un orario fisso, usa un’istanza su un server che resta acceso.

## Disponibilità di MCP e accesso alla rete {#mcp-network-access}

MCP è incluso in minddy self-hosted e si avvia con l’applicazione. Funziona subito su `/api/mcp`, all’origine dell’istanza configurata con `MINDDY_PUBLIC_APP_URL`. Include il rilevamento OAuth e la registrazione dinamica dei client: non servono un server MCP separato, un’applicazione OAuth dedicata o un proxy di minddy Cloud. Collega il client MCP all’endpoint della tua istanza, accedi e concedi l’accesso tramite il consenso nel browser.

La disponibilità del servizio non ne garantisce la raggiungibilità in rete. Sia il client MCP sia il browser usato per l’autorizzazione devono poter raggiungere gli URL MCP e OAuth annunciati. Se imposti esplicitamente `OAUTH_ISSUER`, anche quell’origine deve essere raggiungibile. Il client deve supportare la connessione, il flusso OAuth e il percorso di rete scelto; alcuni client richiedono HTTPS anche nelle reti private.

Questo profilo gestito dall’app desktop ascolta solo sull’interfaccia di loopback. I client eseguiti sullo stesso computer, come Claude Code, Codex o Cursor, si collegano a `http://localhost:6463/api/mcp`, scritto esattamente così: l’accesso indica `localhost` e rifiuta `127.0.0.1`. Claude Desktop si collega tramite il ponte locale che la procedura guidata di connessione configura. Un altro computer, un agente ospitato nel cloud e i connettori web come claude.ai o ChatGPT non possono raggiungere questo profilo. Per l’accesso LAN/VPN, usa un’installazione server con un’origine configurata raggiungibile, per esempio `http://192.168.1.50`, e consenti l’accesso alla porta dell’applicazione tramite indirizzo di ascolto, firewall e instradamento. Fuori da quella rete, il client deve avere un’origine HTTPS raggiungibile come `https://tickets.example.com`, o un altro percorso di rete supportato. L’installazione locale non consente automaticamente l’accesso da Internet.

[Leggi la guida all’accesso di rete di MCP prima di collegare un client remoto](/docs/minddy-mcp#network-access).

## Cosa non può ricevere un'istanza locale {#inbound-reachability}

Un'istanza locale risponde solo su questo computer, all'indirizzo `http://localhost:6463`. Tutto ciò che deve raggiungere minddy da un altro posto si ferma lì:

- **Le integrazioni.** Il codice in esecuzione su questo computer, come la tua app in sviluppo, può chiamare l'API di integrazione. Un'app pubblicata, un browser su un altro dispositivo o un servizio online no. La procedura **Nuova integrazione** lo dice fin dal primo passaggio, e le note d'uso della chiave e il prompt generato lo dicono al tuo agente di programmazione.
- **Gli inviti.** Nessun altro può aprire l'istanza, quindi minddy non offre modo di invitare qualcuno né di unirsi a un progetto. I primi passi non hanno il passaggio **Invita qualcuno**, la procedura del progetto non mostra **Voglio unirmi a un progetto** e nessuna schermata mostra **Condividi**.
- **La bacheca di collaborazione e i link condivisi.** Un link a una pagina, un database o una vista si aprirebbe solo su questo computer, quindi minddy non ne offre di nuovi, né una bacheca di collaborazione. Ciò che era già condiviso resta elencato in **Impostazioni del progetto** → **Condivisione**, dove puoi aprirlo o disattivarlo. Questa scheda scompare quando non c'è più nulla di condiviso. Anche un link di reimpostazione della password si apre solo su questo computer.

Ciò che esce dall'istanza continua a funzionare: i webhook in uscita verso un indirizzo esposto dalla tua app e le connessioni di Numo ai servizi online.

Per ricevere integrazioni o aprire la bacheca da altri dispositivi, installa minddy su un server e imposta in `MINDDY_PUBLIC_APP_URL` un indirizzo che possano raggiungere. Con un indirizzo di rete privata o VPN come `http://192.168.1.50`, minddy indica che solo i dispositivi connessi possono aprire i suoi link. Dietro un indirizzo HTTPS pubblico, per esempio un reverse proxy davanti al server, queste note scompaiono. L'app desktop non apre alcun tunnel verso un'istanza locale.

## Recuperare dopo un errore {#recover}

La schermata di scelta del server è integrata nell’app desktop: si apre senza connessione a Internet, quindi puoi sempre scegliere o cambiare un’istanza locale offline.

Se un passaggio dell’installazione non riesce, la schermata di installazione lo segnala e ne spiega la causa in parole semplici quando la riconosce: Docker fermo, disco pieno, WSL 2 assente su Windows, una porta usata da un altro programma, un account non autorizzato a usare Docker su Linux, un Docker troppo vecchio o un’immagine che non è stato possibile scaricare. Altrimenti indica che minddy non è riuscito ad avviarsi, e **Mostra log** apre i dettagli. Se annulli o rifiuti una finestra di sistema, la schermata mostra **Installazione non completata** e non si perde nulla: **Riprova** chiede di nuovo. Un passaggio di uno strumento non riuscito offre anche **Installa manualmente**, che apre la pagina di download di quello strumento. Correggi la causa, per esempio accettando le richieste di Docker Desktop o liberando spazio su disco, poi fai clic su **Riprova**. L’installazione riprende: gli strumenti già installati e le immagini già scaricate non vengono recuperati di nuovo. **Indietro** torna ai requisiti. **Annulla**, sotto i passaggi, ferma un’installazione in corso, come uscire da questa schermata; chiudere la finestra la nasconde soltanto.

Se l’istanza non si avvia, l’app mostra **Impossibile avviare minddy** con la causa e, quando ce l’ha, il pulsante che la corregge, come **Avvia Docker**, oppure **Riprova**. Sotto un passaggio di installazione non riuscito e in questa schermata, **Mostra log** apre la cartella dei log dell’istanza, con l’output di ogni comando. **Altre opzioni** porta alla scelta del server, per esempio per usare minddy Cloud nel frattempo. Per segnalare il problema, scegli **Local Instance** › **Export Diagnostic…** e allega il file.

Chiudere una finestra lascia attiva l’app desktop; usa il comando Esci dell’app per fermarla insieme all’istanza locale. La finestra mostra allora **Chiusura di minddy** e si chiude da sola quando l’istanza si è fermata. Per un clone che hai preparato, `pnpm self-host:local` è un’alternativa di diagnosi da terminale. Fermalo con Ctrl+C prima di restituire il controllo all’app, che non si appropria di un altro processo. Uscire dall’app normalmente ferma anche Supabase; `--keep-backend` cambia esplicitamente questo comportamento. Non usare `supabase db reset --local` per recuperare: distrugge i dati di valutazione. Verifica nuovo account, progetto, ticket e allegato prima di affidarti all’istanza.
