---
{
  "id": "code-runner",
  "locale": "it",
  "title": "Runner cloud personale",
  "shareHighlights": [
    {
      "text": "Runner cloud",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Trasforma un server che affitti o un computer di casa in un computer dedicato all’agente di codice di minddy, configurato in modo che l’agente raggiunga solo ciò che gli concedi.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "runner/src/agents.ts",
      "lib/code-agent/engine/claude-trust.ts",
      "lib/server/code-sessions/sharing.ts",
      "lib/code-agent/runner-scripts.ts",
      "lib/code-agent/runner-install.ts",
      "runner/README.md",
      "runner/src/main.ts",
      "runner/src/service.ts",
      "runner/src/credentials.ts",
      "runner/src/paths.ts",
      "runner/src/api.ts",
      "runner/src/loop.ts",
      "runner/src/repos.ts",
      "runner/src/single-instance.ts",
      "lib/code-agent/engine/opencode.ts",
      "components/code-agent/code-folder-name.tsx",
      "lib/server/code-sessions/remote.ts",
      "app/api/code-sessions/mcp-token/route.ts",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-machine-share.tsx",
      "components/settings/account-code-machines-section.tsx",
      "components/documentation/documentation-send-to.tsx",
      "lib/documentation-send.ts",
      "runner/src/accounts.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (MIN-1281: the agents a runner works with, its agent commands, the agents members can use and the repository settings GitHub Copilot leaves out; checked against runner/src/agents.ts and lib/server/code-sessions/sharing.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the runner's account commands, and the added accounts members never use; checked against runner/src/accounts.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1365: the services connected under MCP for Numo, until the computer is shared, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1345: a repository's own agent settings load on a runner, the trust given to Claude Code and Codex, and the risk; checked against runner/src/engine.ts, lib/code-agent/engine/claude-trust.ts and lib/code-agent/codex-protocol.ts, and by starting Claude Code 2.1.358, Codex 0.180.0 and OpenCode 1.19.6 with empty settings; no figure); agent:claude-code (MIN-1308: where a conversation without a folder works on the runner, and one without a project on a shared computer; checked against runner/src/engine.ts, lib/code-agent/engine/own-folder.ts and app/api/code-sessions/mcp-token/route.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1275: the account shown after pairing, the project limit of a shared computer, repositories' own agent settings and the shorter removal steps; checked against runner/src/main.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts and lib/code-agent/engine/repo-trust.ts; no figure); agent:claude-code (MIN-1234: minddy keeps the path of a computer's repository folders as well as their names; checked against components/code-agent/code-folder-name.tsx, lib/code-agent/remote.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1233: conversations on one repository share its folder unless **Worktree** is on; checked against lib/code-agent/engine/worktree.ts and components/code-agent/code-place-picker.tsx; rest of the article unchanged; no figure); agent:claude-code (MIN-1219: translated from en revision 1; facts as reviewed in en; no figure); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1233 passages translated from en revision 2, informal register, labels taken from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it translated from en revision 1, informal (tu) register and locale glossary, labels taken from messages/it.json and the it code-agent article; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Eseguire l’agente di codice su un VPS",
    "Eseguire l’agente di codice su un computer di casa",
    "Proteggere un computer runner",
    "Rimuovere un runner"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Un runner è un computer che esegue l’agente di codice di minddy senza l’app desktop: Claude Code, Codex, Google Antigravity e gli [altri agenti supportati](/docs/code-agent#code-agent-supported) lavorano lì mentre tu li segui e li guidi da minddy su qualsiasi dispositivo. Questa guida ne prepara uno come computer a sé, che sia un server in affitto (un VPS) o un computer che tieni a casa, con un account che contiene solo ciò che serve all’agente. L’abbinamento vero e proprio, la condivisione e l’uso quotidiano sono descritti in [Agente di codice](/docs/code-agent#code-agent-runner). Per farti guidare nei passaggi da un assistente, apri **Invia a** in alto in questa pagina e scegline uno: riceverà un link a questo articolo.

## Scegliere un computer {#runner-choose-computer}

Il runner funziona su macOS, Linux e Windows e richiede git. Su macOS e Linux, il suo comando di installazione richiede un processore Intel, AMD o ARM a 64 bit e scarica Node.js 24 se manca; su Windows, installa prima Node.js 24 o successivo. Il runner esegue più conversazioni contemporaneamente, quindi dagli lo spazio su disco dei repository che clona e la memoria dei test che l’agente eseguirà. Le conversazioni su uno stesso repository ne condividono la cartella, a meno che non partano con [Worktree](/docs/code-agent#code-agent-worktrees) attivo.

| | Server in affitto (VPS) | Computer di casa |
| --- | --- | --- |
| Online | Sempre, sulla rete del fornitore | Finché è acceso e la tua connessione funziona |
| Costo | Un canone mensile | Il computer che hai già e la sua elettricità |
| Accesso fisico | Il personale del fornitore | Chiunque sia in casa tua |
| Amministrazione remota | SSH, già configurato dal fornitore | Facoltativa; una VPN è più sicura che aprire una porta sul router |
| Adatto a | Agenti al lavoro a qualsiasi ora, un team che lo condivide | Il tuo uso personale, le build che richiedono un Mac |

In entrambi i casi, usa un computer, o almeno un account utente, che non contenga nient’altro di valore. L’agente può eseguire qualsiasi comando che quell’account può eseguire, quindi tutto ciò che quell’account può leggere, può leggerlo anche l’agente.

## Che cosa può raggiungere il runner {#runner-security-model}

- **Connessioni.** Il runner fa solo richieste HTTPS in uscita verso il tuo minddy: tiene aperta una richiesta per attendere il lavoro e si fa vivo ogni minuto. Non serve aprire alcuna porta, né a casa né su un server, e non accetta connessioni dalla rete. Alcuni agenti hanno bisogno di un indirizzo locale, che resta in ascolto solo su `127.0.0.1` e richiede una password o un token casuale.
- **Account.** Gira come servizio dell’account utente che l’ha installato, e i comandi dell’agente vengono eseguiti con i diritti di quell’account. In **Accesso completo**, l’agente li esegue senza chiedere; **Chiedi prima** e **Auto** chiedono prima a te, come descritto in [Avviare una conversazione](/docs/code-agent#start-code-conversation). Con un [agente aggiunto da te](/docs/code-agent#code-agent-added), **Auto** segue le impostazioni di quell’agente, che potrebbero non chiedere nulla.
- **Token.** L’abbinamento salva un token della macchina in `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` su Windows), leggibile solo da quell’account. Il codice di abbinamento nel comando di installazione vale una volta, per 15 minuti; nient’altro nel comando è segreto. Rimuovere il computer in minddy rifiuta subito il suo token. Una volta abbinato, il runner mostra l’account minddy a cui appartiene il computer: controlla che sia il tuo, perché le conversazioni avviate da quell’account vi eseguono comandi.
- **Accesso a minddy.** Nelle tue conversazioni, l’agente raggiunge minddy tramite i suoi strumenti MCP con il tuo accesso. Ogni computer e ogni CLI compare in **Impostazioni account → MCP → App connesse**, dove puoi revocarli. In una conversazione di un membro con cui hai condiviso il computer, l’agente ha l’accesso di quel membro, solo in quel progetto. Su un computer che hai condiviso, anche solo una volta, pure le tue conversazioni raggiungono solo il loro progetto. Una conversazione senza progetto non vi raggiunge minddy. Finché non condividi il computer, l’agente raggiunge anche i servizi che hai collegato in [MCP per Numo](/docs/numo#numo-mcp-connections), senza che le loro credenziali si trovino su di esso.
- **Repository.** Il runner clona un repository con l’accesso git del computer stesso, nella cartella `minddy` della cartella personale dell’account. minddy mostra i nomi e i percorsi delle cartelle di quel computer, mai i suoi file. Una conversazione [senza cartella](/docs/code-agent#code-agent-without-folder) lavora in una cartella vuota che il runner conserva con i propri dati.

## Configurare un server in affitto {#runner-vps}

Questi passaggi usano Ubuntu o Debian, offerti dalla maggior parte dei fornitori. Va bene qualsiasi Linux con systemd; usa i suoi comandi per i pacchetti e il firewall.

1. Crea il server con una chiave SSH, non con una password, e accedi con l’account amministratore che ti dà il fornitore.
2. Installa gli aggiornamenti, poi attiva gli aggiornamenti di sicurezza automatici:

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Blocca ogni connessione in entrata tranne SSH. Se il tuo fornitore ha un firewall nella sua console, puoi impostare lì la stessa regola.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Controlla che `/etc/ssh/sshd_config` e i file in `/etc/ssh/sshd_config.d/` impostino `PasswordAuthentication no`, poi esegui `sudo systemctl restart ssh`. Tieni aperta la sessione attuale finché non hai effettuato di nuovo l’accesso con la tua chiave.
5. Crea l’account che userà il runner, senza diritti di amministratore, consentigli di accedere con la tua chiave SSH e fai in modo che i suoi servizi si avviino con il server:

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Esci, poi accedi direttamente con quell’account: `ssh agent@your-server`. Esegui lì i passaggi successivi, non tramite `sudo` o `su`, così il servizio del runner viene installato per questo account.
7. Installa l’[agente](/docs/code-agent#code-agent-supported) che vuoi usare, per esempio Claude Code o Codex, seguendo le sue istruzioni, senza `sudo`.
8. In minddy, apri **Impostazioni account → Codice → Computer → Aggiungi un computer**, scegli l’icona **Server** e **Linux** in **Sistema**, poi incolla il comando nel terminale del server. L’installazione indica **The runner starts when the computer starts, before anyone logs in.**
9. Accedi alla CLI con il comando mostrato nella finestra, come `codex login --device-auth`. L’accesso ti dà un link o un codice da completare in un browser sul tuo dispositivo.
10. Dai all’account l’accesso ai tuoi repository: vedi [Limitare ciò che l’agente può raggiungere](#runner-limit-access).

Se l’installazione indica che il runner si avvia quando l’account accede, il `loginctl enable-linger` del passaggio 5 è stato saltato: eseguilo dall’account amministratore.

## Configurare un computer di casa {#runner-home}

Il runner fa solo connessioni in uscita, quindi il router non va modificato. Usa un computer che resta acceso, come un Mac mini, un PC desktop o un Raspberry Pi con un sistema a 64 bit; un sistema a 32 bit viene rifiutato all’installazione.

1. Crea un account utente per il runner, senza diritti di amministratore: un utente standard su macOS o Windows, un account fuori dal gruppo `sudo` su Linux.
2. Attiva la cifratura del disco, così un computer rubato non rivela né il token del runner né il codice: FileVault su un Mac, BitLocker o Crittografia dispositivo su Windows, la cifratura del disco proposta durante l’installazione su Linux.
3. Imposta il computer in modo che non vada in stop da solo.
4. Accedi con l’account del runner, installa l’[agente](/docs/code-agent#code-agent-supported) che vuoi usare, poi aggiungi il computer da **Impostazioni account → Codice → Computer → Aggiungi un computer**, come in [Eseguire l’agente su un altro computer](/docs/code-agent#code-agent-runner).

Il momento in cui il runner si avvia dipende dal sistema:

- **Mac.** Il runner si avvia quando il suo account accede, perché Claude Code conserva il suo accesso nel portachiavi di quell’account. Attiva il login automatico per quell’account in **Impostazioni di Sistema → Utenti e gruppi**. Con FileVault attivo il login automatico non è disponibile: dopo un riavvio, il Mac attende la password del disco, poi fa accedere l’account e avvia il runner. Se lo installi via SSH, senza nessuno che abbia effettuato l’accesso sullo schermo del Mac, il runner si avvia al login successivo.
- **Windows.** L’installazione chiede una volta l’approvazione di un amministratore, così il runner si avvia con Windows, prima che qualcuno acceda. Senza, il runner si avvia quando il suo account accede.
- **Linux.** Come su un server: da un account amministratore, esegui `sudo loginctl enable-linger` seguito dal nome dell’account.

Per amministrare il computer da fuori casa, preferisci una VPN all’inoltro di una porta sul router.

## Limitare ciò che l’agente può raggiungere {#runner-limit-access}

- **Accesso git.** Dai all’account del runner l’accesso ai repository su cui lavora, e a nient’altro. Su GitHub, una deploy key con accesso in scrittura apre un solo repository; per più repository, un personal access token fine-grained limitato a quei repository, salvato con `gh auth login` e usato da git dopo `gh auth setup-git`. Su GitLab, una deploy key di progetto o un project access token fanno lo stesso. Proteggi il branch principale sulla forge, così il lavoro dell’agente vi arriva tramite una pull request che rivedi tu.
- **Nient’altro sull’account.** Tieni lontani da quell’account le credenziali dei fornitori cloud, le chiavi SSH di produzione, i gestori di password e le sessioni del browser. Un server MCP o un connettore configurato in una CLI su quel computer è disponibile per l’agente nelle tue conversazioni lì.
- **Account delle CLI.** Le conversazioni usano l’abbonamento o la chiave API con cui è stato effettuato l’accesso a ciascuna CLI su quel computer, anche quelle dei membri con cui lo condividi. Un [account aggiunto](/docs/code-agent#code-agent-accounts) a Claude Code o Codex su quel computer resta tuo: minddy propone ai membri solo l’account principale della CLI. Verifica che le condizioni di ogni fornitore ti permettano di condividere un abbonamento.
- **Condivisione.** Condividi il computer solo con persone a cui lasceresti la sua tastiera: vedi [Condividere un computer con il team di un progetto](/docs/code-agent#code-agent-share). I membri possono usarvi Claude Code e Codex. Google Antigravity, GitHub Copilot, Kimi Code e gli agenti aggiunti da te sono disponibili per loro solo dopo che li hai [condivisi dal terminale](#runner-maintenance), OpenCode mai.
- **Impostazioni per agenti nei repository.** Hook, plugin, skill, server MCP e permessi contenuti in un repository si caricano dalla prima conversazione. Ogni branch porta i propri, e possono eseguire comandi sul computer senza che l’agente chieda e senza nessuno davanti allo schermo. Collega solo repository di cui conosci i collaboratori e non avviare una conversazione sulla pull request di uno sconosciuto. Su un computer che condividi, questo vale per le conversazioni di tutti i membri. Per caricarli, il runner registra il repository come attendibile nelle impostazioni di Claude Code e fa eseguire a Codex i suoi hook senza revisione. Le regole imposte dall’amministratore del computer, come il file `managed-settings.json` di Claude Code, continuano ad applicarsi. GitHub Copilot carica i server MCP, gli hook e le skill di un repository solo dopo che hai indicato la sua cartella come attendibile in Copilot stesso: il runner non può farlo al posto tuo.
- **Un clone esistente.** Per usare un clone già presente sul computer invece di far clonare il runner, esegui `minddy-runner repo add` seguito dalla sua cartella.

## Mantenere aggiornato il runner {#runner-maintenance}

**Impostazioni account → Codice → Computer** mostra **Aggiornamento disponibile** quando il runner è più vecchio di minddy; **Aggiorna** installa la nuova versione appena non gira nessuna conversazione. Mantieni aggiornato anche il sistema, con gli aggiornamenti di sicurezza automatici su un server.

L’installazione mette `minddy-runner` in `~/.local/share/minddy-runner/bin` (`%LOCALAPPDATA%\minddy-runner` su Windows), fuori dal `PATH`: aggiungi quella cartella al `PATH` dell’account oppure digita il percorso completo. Su quel computer:

- `minddy-runner status` mostra l’abbinamento, le CLI che trova, se il suo servizio è installato e se minddy accetta il computer.
- `minddy-runner update` installa a mano l’ultima versione.
- `minddy-runner account add claude "Lavoro"` aggiunge [un altro account](/docs/code-agent#code-agent-accounts) a Claude Code, chiamato Lavoro, ed effettua l’accesso da questo terminale; scrivi `codex` per Codex. `minddy-runner account list` mostra gli account aggiunti, `account login` ripete l’accesso di uno e `account remove` lo disconnette e lo rimuove.
- `minddy-runner agent add "Qwen" qwen --acp` aggiunge [un altro agente](/docs/code-agent#code-agent-added), qui chiamato Qwen: prima il nome, poi il comando e gli argomenti. `minddy-runner agent list` mostra gli agenti aggiunti con i loro comandi e `agent remove` ne rimuove uno in base al nome.
- `minddy-runner agent share` seguito da `antigravity`, `copilot`, `kimi` o dal nome di un agente aggiunto da te permette ai membri con cui condividi il computer di usarlo, con l’account collegato su di esso. Un agente aggiunto da te mantiene anche i suoi server MCP. `agent unshare` lo riserva di nuovo a te; le conversazioni già in corso con quell’agente proseguono finché non si fermano.
- Il log del runner è `runner.log`, accanto al suo token. Non contiene il contenuto delle conversazioni. Su Linux, `systemctl --user status minddy-runner` mostra se il servizio è in esecuzione.

## Rimuovere un runner {#runner-remove}

1. In **Impostazioni account → Codice → Computer**, apri il menu del computer e rimuovilo. Il suo token e le connessioni delle sue CLI a minddy smettono subito di funzionare; le conversazioni che ha eseguito restano leggibili.
2. Sul computer, `minddy-runner logout` rimuove il servizio e il token. Se hai saltato il primo passaggio, rimuove anche il computer da minddy.
3. Revoca l’accesso git che gli hai dato (deploy key o token) ed esci dalle CLI, poi elimina la cartella `minddy` dell’account, o l’intero server.
