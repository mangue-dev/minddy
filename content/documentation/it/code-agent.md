---
{
  "id": "code-agent",
  "locale": "it",
  "title": "Agente di codice",
  "shareHighlights": [
    {
      "text": "Agente",
      "tone": "peach",
      "icon": "agent"
    }
  ],
  "summary": "Esegui Claude Code, Codex o OpenCode dall’app desktop di minddy: avvia una conversazione su un ticket, una pull request o un progetto, segui il lavoro dell’agente e rispondi alle sue richieste.",
  "topic": "Numo e integrazioni",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-25",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "lib/code-agent/engine/repo-trust.ts",
      "lib/code-agent/approval-summary.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "components/code-agent/agents-page.tsx",
      "components/code-agent/agents-session-list.tsx",
      "components/code-agent/code-session-actions.tsx",
      "components/code-agent/code-start-intro.tsx",
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-no-machine.tsx",
      "lib/code-agent/use-code-machine-choice.ts",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-next-replies.tsx",
      "lib/code-agent/next-replies.ts",
      "lib/code-agent/agent-context.ts",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agent-pill.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "lib/code-agent/code-activity.ts",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "lib/code-agent/live-text.ts",
      "lib/code-agent/engine/worktree.ts",
      "lib/code-agent/engine/own-folder.ts",
      "components/settings/account-code-machines-section.tsx",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-place-picker.tsx",
      "components/code-agent/code-folder-browser.tsx",
      "lib/code-agent/engine/folders.ts",
      "lib/code-agent/runner-install.ts",
      "lib/code-agent/runner-scripts.ts",
      "runner/src/main.ts",
      "runner/src/repos.ts",
      "runner/src/service.ts",
      "components/code-agent/code-machine-share.tsx",
      "lib/code-agent/use-code-machines.ts",
      "lib/server/code-sessions/sharing.ts",
      "runner/src/loop.ts",
      "docs/desktop-electron.md",
      "components/code-agent/wizard-code-folders.tsx",
      "components/create-project-wizard.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/agent/use-scratchpad-build.tsx",
      "components/pages/page-task-surface.tsx",
      "lib/code-agent/page-context.ts",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/agent/build-actions.tsx",
      "components/code-agent/code-pull-request-button.tsx",
      "components/code-agent/code-pull-requests-button.tsx",
      "components/code-agent/code-create-pull-request.tsx",
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (MIN-1325: #follow-code-turn, the mentions in the agent's messages and when it writes plain text instead; checked against lib/code-agent/agent-context.ts and components/assistant/chat-message.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1319: #agents-page and #code-agent-pull-requests, the button that asks the agent for a pull request, where it shows and when it is hidden; checked against components/code-agent/code-create-pull-request.tsx, components/code-agent/code-session-header.tsx, components/code-agent/code-chat.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/it.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (UI refinements branch: it text updated from en revision 7 with the same changes; facts as reviewed in en: #code-agent-setup adds the project wizard's **Folder on your computers** on **Link a repository** (this computer in the desktop app and the person's own runners online, linked once the project exists, an error toast when a link fails) checked against components/code-agent/wizard-code-folders.tsx and components/create-project-wizard.tsx; #start-code-conversation says an issue's prompt is sent at once and stays in the message field when the computer cannot start the agent, and adds Shift+A and the notebook and page entry points (notebook project choice, the page's project only when the person can write to it, pending page changes saved first and **Could not save the page.** stopping the launch) checked against lib/code-agent/code-draft.ts, lib/use-my-code-sessions.ts, components/agent/use-code-agent-launcher.ts, components/agent/use-scratchpad-build.tsx, components/scratchpad/scratchpad-task.tsx and components/pages/page-task-surface.tsx; rest of the article unchanged; the article has no figure; quoted labels taken from messages/it.json); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/it.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1325 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1319 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1302 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1252 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1233 passages translated from en revision 9, informal register, labels taken from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1219 sentence translated from en revision 8, informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 7, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1216 sentence translated from en revision 5, informal register, labels taken from messages/it.json; agent review, not human acceptance); agent:claude-code (it MIN-1214 paragraph translated from en revision 4, informal register, labels taken from messages/it.json; agent review, not human acceptance); agent:claude-code (it MIN-1213 sentence translated from en revision 3, informal register; agent review, not human acceptance); agent:claude-code (it MIN-1212 runner passages translated from en revision 2, labels taken from messages/it.json, informal register; agent review, not human acceptance); agent:claude-code (it translated from en revision 1, labels taken from messages/it.json; agent review, not human acceptance)",
    "date": "2026-12-25"
  },
  "related": [
    "code-runner",
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Eseguire un agente di codice dall’app desktop",
    "Seguire o proseguire una conversazione di codice",
    "Eseguire l’agente su un altro computer",
    "Condividere un computer con il team di un progetto",
    "Trovare le tue conversazioni di codice in una pagina",
    "Far correggere all’agente una CI fallita"
  ],
  "figures": [],
  "requiredFigures": []
}
---

L’app desktop di minddy può eseguire l’agente di codice installato sul tuo computer, Claude Code, Codex o OpenCode, e mostrarne il lavoro come una conversazione. L’agente funziona come in un terminale, con il tuo account, le tue impostazioni e il tuo abbonamento; minddy mostra che cosa fa, gli passa i tuoi messaggi e le tue risposte e conserva la conversazione insieme al ticket o alla pull request di cui si occupa. L’agente può anche girare su un altro computer che tieni per lui, come un Mac mini, un server o un PC, senza l’app desktop: consulta [Eseguire l’agente su un altro computer](#code-agent-runner). Per affidare invece il lavoro a un agente fuori da minddy, consulta [Lavoro sul codice e pull request](/docs/code-work#external-coding-agents).

## Configurare l’agente sul tuo computer {#code-agent-setup}

Ti servono l’app desktop di minddy e almeno uno tra Claude Code, Codex e OpenCode installato sullo stesso computer.

1. Apri **Impostazioni account → Codice**. In **Agenti di codice**, ogni CLI mostra la sua versione e se hai effettuato l’accesso. Fai clic su **Accedi** accanto a quella senza accesso: il suo login si apre in un terminale. Completalo lì, poi fai clic su **Verifica di nuovo**. minddy non vede mai le tue credenziali. Per OpenCode, **Aggiungi un fornitore** apre il terminale per aggiungere un fornitore di modelli; i suoi modelli compaiono poi nel selettore dei modelli.
2. Apri **Impostazioni del progetto → Generale** del progetto. In **Questo computer**, fai clic su **Scegli cartella** accanto a **Cartella del progetto** e apri la cartella in cui deve lavorare l’agente, poi fai clic su **Usa questa cartella**. Va bene qualsiasi cartella: il clone del repository del progetto o [una cartella senza git](#code-agent-worktrees). Se la cartella si trova in un repository git, minddy prende la radice del repository. Ogni membro sceglie la propria. minddy salva il nome e il percorso della cartella: passa il mouse sul nome, qui o in **Cartella** su qualsiasi dispositivo, per vedere il percorso completo. **Dimentica** la scollega. Quando crei un progetto, anche il suo passaggio **Collega un repository** offre **Cartella sui tuoi computer**: questo computer nell’app desktop e ogni computer che hai aggiunto e che è online. **Scegli cartella** sceglie la cartella del progetto su ciascuno, e minddy le collega appena il progetto esiste. Una cartella che a quel punto non si può collegare, per esempio perché il suo computer è andato offline, mostra un errore; sceglila di nuovo da **Cartella**, come descritto in [Avviare una conversazione](#start-code-conversation).

Ogni conversazione riceve gli strumenti MCP di minddy senza alcuna configurazione, così l’agente può leggere e aggiornare il ticket. Compaiono in **Impostazioni account → MCP → App connesse**, uno per computer e per CLI, dove puoi revocarli. Se l’agente non riesce a raggiungere minddy, la conversazione lo segnala e l’agente lavora senza quegli strumenti.

Un repository, o qualsiasi altra cartella, può contenere impostazioni proprie per gli agenti di codice, come hook, plugin, skill o server MCP. Nell’app desktop si caricano come in un terminale e possono eseguire comandi sul tuo computer prima che l’agente ti chieda qualcosa: scegli solo una cartella di cui consideri affidabile il contenuto e, per un repository, anche i collaboratori. Su un computer che hai aggiunto restano escluse finché non le consenti: vedi [Limitare ciò che l’agente può raggiungere](/docs/code-runner#runner-limit-access).

Le cartelle dei progetti appartengono al server da cui le hai scelte: se colleghi l’app a un altro server minddy, lì le scegli di nuovo. L’app non esegue l’agente per un server ospitato in autonomia il cui indirizzo nella tua rete inizia con `http://`, perché chiunque in quella rete potrebbe inviargli comandi: usa HTTPS per quel server. Un’istanza locale su questo computer non è interessata.

## Eseguire l’agente su un altro computer {#code-agent-runner}

Il runner di minddy esegue l’agente su un computer senza l’app desktop, con macOS, Linux o Windows. Gira come servizio del tuo account utente su quel computer, con le CLI collegate lì, e si avvia con il computer. Richiede git e Node.js 24 o successivo, che il suo comando di installazione scarica su macOS e Linux se manca. Su Windows, installa prima Node.js. Per preparare a questo scopo un server o un computer di casa, con un account che contiene solo ciò che serve all’agente, vedi [Runner cloud personale](/docs/code-runner).

1. Apri **Impostazioni account → Codice → Computer** e fai clic su **Aggiungi un computer**.
2. Dai al computer un nome e un’icona.
3. Scegli il suo **Sistema**, copia il comando ed eseguilo in un terminale su quel computer o via SSH. Su Windows, eseguilo in PowerShell, senza diritti di amministratore. Con **Modo di installazione** su **Prompt per un agente**, incolli invece un prompt in un agente di codice che gira già lì. Il comando contiene un codice di abbinamento, valido una volta per 15 minuti; **Rigenera**, accanto alla sua scadenza, ne crea un altro.
4. La finestra prosegue appena il computer si fa vivo. Accedi ad almeno una CLI su quel computer con il comando mostrato; l’elenco si aggiorna da solo.

Su Linux e Windows, il runner si avvia con il computer, prima che qualcuno acceda. Su Windows, l’installazione chiede una volta l’approvazione di un amministratore; senza, il runner si avvia quando il tuo account accede, e `minddy-runner service install` eseguito in un PowerShell aperto come amministratore lo fa avviare con Windows. Su un Mac, si avvia quando il tuo account accede: su un Mac tenuto per lui, attiva l’accesso automatico. Con FileVault l’accesso automatico non è disponibile: all’avvio il Mac chiede la password del disco, poi fa accedere il tuo account e avvia il runner.

Il runner clona il repository di un progetto la prima volta che una conversazione ne ha bisogno, nella cartella `minddy` della tua cartella personale, con l’accesso al repository di quel computer: una chiave SSH, la CLI di GitHub o GitLab o un credential helper. Per usare un clone già presente su quel computer, esegui lì `minddy-runner repo add` seguito dalla sua cartella. Puoi anche scegliere la cartella da qualsiasi tuo dispositivo: vedi [Avviare una conversazione](#start-code-conversation). minddy mostra i nomi delle cartelle di quel computer, mai i suoi file.

**Computer** elenca le app desktop a cui hai effettuato l’accesso e i computer che hai aggiunto, con un punto verde su quelli online. **Aggiornamento disponibile** compare quando il runner di un computer è più vecchio di minddy: **Aggiorna** installa la nuova versione appena non vi gira nessuna conversazione. Il menu di un computer permette di rinominarlo, cambiarne l’icona o rimuoverlo. Rimuovere un computer che hai aggiunto chiude subito il suo accesso al tuo account; le sue conversazioni restano leggibili. Anche le connessioni delle sue CLI spariscono da **Impostazioni account → MCP → App connesse**.

### Condividere un computer con il team di un progetto {#code-agent-share}

Un computer che hai aggiunto esegue più conversazioni contemporaneamente; quante dipende dalla sua potenza. Finché non lo condividi, puoi usarlo solo tu. **Condividi con i progetti**, nel suo menu, elenca i progetti che puoi modificare: seleziona quelli i cui membri possono usarlo, poi fai clic su **Salva**. La finestra che aggiunge un computer offre la stessa scelta nell’ultimo passaggio, **Condividi con il tuo team**. Un’app desktop non si può condividere, e un computer con un runner troppo vecchio mostra **Aggiorna questo computer per condividerlo.**

I membri che possono modificare un progetto selezionato trovano allora quel computer, con il tuo nome dopo il suo, nel menu dei computer di quel progetto e solo lì. Le loro conversazioni usano le sue CLI e gli account collegati su di esso, e l’agente può eseguirvi qualsiasi comando con l’account utente di quel computer: condividilo solo con persone a cui lasceresti la sua tastiera. **Cartella** mostra loro **Scelta da** e il tuo nome, e passandoci sopra il mouse vedono il percorso completo della cartella di quel progetto. Non vedono le sue altre cartelle né il suo utilizzo, e non possono sceglierne le cartelle, rinominarlo, aggiornarlo o rimuoverlo. Nelle loro conversazioni, l’agente usa minddy con il loro accesso, solo in quel progetto, e non può leggere le loro [conversazioni personali](#code-agent-other-devices). I server MCP e i connettori configurati su quel computer restano fuori dalle loro conversazioni, e OpenCode non può eseguirle: lì usano Claude Code o Codex. Deselezionare un progetto rifiuta subito i nuovi messaggi dei suoi membri; le loro conversazioni restano leggibili. Se l’agente vi stava lavorando per loro, si ferma.

L’agente può leggere tutto ciò che può leggere l’account utente del computer, compresa la connessione del runner a minddy. Per questo, appena condividi un computer, il suo agente raggiunge minddy solo nel progetto della conversazione, anche nelle tue conversazioni, e senza gli strumenti riservati al proprietario del progetto. Un agente che vi lavora [senza progetto](#code-agent-without-folder) non raggiunge affatto minddy. Per togliere questo limite, o se non ti fidi più di qualcuno che ha usato il computer, rimuovilo e aggiungilo di nuovo. Una condivisione finisce da sola quando non puoi più modificare il progetto.

## Avviare una conversazione {#start-code-conversation}

- **Su un ticket**: fai clic su **Agente** in alto a destra del pannello del ticket, scegli **Avvia l'agente su** uno dei tuoi computer online, poi il tipo di lavoro. L’assistente si apre in modalità **Code** e invia subito il prompt. Il prompt resta nel campo del messaggio quando quel computer non può ancora avviare l’agente, per esempio quando la CLI non ha l’accesso o lì manca la cartella del repository. Se il tuo agente sta già lavorando su quel ticket, si apre invece la sua conversazione, con il prompt nel campo del messaggio. Su una board, Maiusc+A su una scheda sotto il puntatore fa lo stesso per la sua implementazione, su questo computer quando può eseguire l’agente, altrimenti sul primo dei tuoi computer online.
- **Dal taccuino delle attività o da una pagina**: apri il menu **Agente** dell’intestazione del taccuino, di un’attività o di una sezione e scegli **Avvia l'agente su** uno dei tuoi computer; Maiusc+A su un’attività sotto il puntatore fa lo stesso. La conversazione parte con il prompt. Dal taccuino, gira nel progetto sullo schermo quando puoi scriverci, altrimenti nel primo progetto in cui puoi farlo; prima il taccuino si chiude. Da una pagina, gira nel progetto della pagina, proposto solo quando puoi scriverci; prima vengono salvate le modifiche in sospeso della pagina e, se il salvataggio non riesce, compare **Impossibile salvare la pagina.** e non parte nulla. Consulta le guide del [taccuino delle attività](/docs/task-notebook#task-notebook) e delle [Pagine](/docs/pages#page-editor).
- **Su una pull request**: fai clic su **Avvia un agente** in alto in una pull request aperta. Il primo messaggio chiede all’agente di leggere la pull request e di riferire prima di modificare qualsiasi cosa. Il branch di una pull request proveniente da un fork non è nel repository, quindi la sua conversazione non può partire con **Worktree** attivo: un messaggio lo segnala.
- **Dalla pagina Agenti**: apri **Agenti** nella colonna di icone, poi scrivi un messaggio. La frase sopra il campo del messaggio indica il modello, il computer e il progetto; fai clic su uno di essi per cambiarlo. Vedi [La pagina Agenti](#agents-page).
- **Dall’assistente**: apri l’assistente, seleziona **Code**, poi scrivi un messaggio. A sinistra sotto il campo del messaggio, un pulsante mostra l’icona del progetto e il computer; l’agente è a destra. Il pulsante apre il **Computer**, il **Progetto** e la sua **Cartella** su quel computer. I computer elencati sono i tuoi, questo per primo, poi quelli che altri membri condividono con il progetto, poi **Aggiungi un computer**; uno offline non si può scegliere; i modelli e i permessi proposti sono quelli della CLI del computer scelto. **Cartella** mostra il nome della cartella del progetto lì, e il suo elenco propone anche [**Nessuna cartella**](#code-agent-without-folder). Su questo computer e su uno che hai aggiunto, **Scegli cartella**, nello stesso elenco, apre le cartelle del computer: apri quella in cui deve lavorare l’agente, poi fai clic su **Usa questa cartella**. Su un altro computer con l’app desktop, scegli la cartella su quel computer. **Worktree**, sotto la cartella, dà alla conversazione [una propria copia del repository](#code-agent-worktrees). Un’icona dopo il nome del computer segnala una conversazione che lavora in un worktree o senza cartella.

In una nuova conversazione, le pillole di contesto sopra il tuo messaggio mostrano che cosa minddy indica all’agente su ciò che hai aperto: il progetto, poi il ticket, la pull request, la pagina o l’altro elemento sullo schermo, i ticket o il passaggio che hai selezionato. Fai clic sull’occhio di una pillola, **Ignora questo contesto**, per escludere quell’elemento, e di nuovo per includerlo; un passaggio selezionato ha una croce che lo rimuove. Le pillole accompagnano il tuo primo messaggio e vi restano visibili; i messaggi successivi non ne aggiungono. Quando avvii l’agente da un ticket o da una pull request, quell’elemento e il suo progetto compaiono allo stesso modo sul primo messaggio. Gli elementi di un progetto diverso da quello della conversazione non vengono aggiunti.

Sotto il campo del messaggio, il pulsante dell’agente apre le sue opzioni: **Modello e ragionamento**, l’**Harness** (Claude Code, Codex o OpenCode) e i **Permessi**. L’elenco propone solo modelli con il loro nome: una nuova conversazione parte da quello che l’harness usa di norma e, se questo non lo indica, **Scegli un modello** ti chiede di sceglierne uno prima di inviare. **Chiedi prima** chiede conferma per qualsiasi azione oltre la lettura, **Auto** esegue le azioni di routine e chiede per quelle rischiose, **Accesso completo** esegue tutto senza chiedere. Finché non ne scegli uno, l’agente usa le tue impostazioni. **Modalità rapida** compare per i modelli che la offrono. Puoi cambiare modello, ragionamento e permessi durante una conversazione; modello e ragionamento si applicano dal messaggio successivo, mentre i permessi si possono cambiare anche [mentre l’agente lavora](#code-agent-approvals). L’harness resta fisso una volta avviata la conversazione. Le tue scelte vengono mantenute per la conversazione successiva, su questo computer e sugli altri in cui accedi.

La modalità **Code** c’è sempre, anche senza un progetto e anche quando nessuno dei tuoi computer può eseguire l’agente. Al posto del campo del messaggio indica allora **Nessun computer è connesso**, che i tuoi computer non sono online, con l’ultima volta in cui ciascuno è stato visto, o che su di essi non c’è nessuna CLI pronta; **Aggiungi un computer** apre i passaggi qui sopra. Il campo del messaggio torna da solo appena uno dei tuoi computer è online. Una nuova conversazione parte sul computer scelto per ultimo per il progetto se è online, altrimenti su questo computer nell’app desktop, altrimenti su un computer online che ha il repository del progetto.

### Dove lavora l’agente {#code-agent-worktrees}

L’agente lavora direttamente nella cartella del progetto, così com’è: in un repository git, sul branch attivo in quel momento, accanto alle tue modifiche non salvate in un commit, che ha istruzione di lasciare fuori dai propri commit. Le conversazioni di uno stesso progetto condividono quella cartella e il suo branch.

Per tenere separata una conversazione, attiva **Worktree** sotto la cartella prima del suo primo messaggio. All’inizio l’opzione è disattivata, poi mantiene la tua ultima scelta, su questo computer e sugli altri in cui accedi. minddy prepara allora un worktree git nella cartella del repository, in `.minddy/worktrees/`, che git ignora. Un ticket riceve un worktree su un branch che porta il suo nome, come `min-42-login`, condiviso dalle sue conversazioni avviate con l’opzione attiva e da quelle delle sue pull request. Una pull request senza ticket ne riceve uno sul suo branch di origine, e una conversazione avviata dall’assistente ha un proprio branch. Una conversazione resta dove è iniziata.

Una cartella senza git non ha branch né worktree: tutte le conversazioni lavorano direttamente al suo interno. Su questo computer, **Worktree** non compare per una cartella di questo tipo; su un altro, attivarlo non cambia nulla. I file modificati alla fine di una conversazione sono allora quelli segnalati dall’agente, senza il loro diff, e git non conserva alcuna versione precedente a cui tornare.

In entrambi i casi è l’agente a decidere che cosa fare con git; minddy non esegue commit né push.

### Senza progetto o senza cartella {#code-agent-without-folder}

Una conversazione può fare a meno della cartella del progetto, per una domanda, una ricerca o un’attività personale. In **Cartella**, scegli **Nessuna cartella**: l’agente lavora in una cartella vuota che minddy conserva per questa conversazione sul computer, senza repository né worktree. La conversazione appartiene comunque al suo progetto. Una nuova conversazione parte così da sola quando il computer scelto non ha una cartella per il progetto. Un ticket o una pull request riguarda il codice del progetto, quindi minddy chiede prima: scegli la cartella, oppure fai clic su **Continua senza cartella**.

In **Progetto**, **Nessun progetto** avvia una conversazione che è solo tua: viene eseguita su uno dei tuoi computer, senza cartella, e nessun altro può aprirla. Numo può leggerla quando è aperta nella pagina **Agenti**. L’agente raggiunge comunque i tuoi progetti tramite gli strumenti MCP di minddy, tranne su un computer che hai condiviso. Una conversazione mantiene il progetto con cui è iniziata, o nessuno.

I file che l’agente scrive senza cartella restano su quel computer, anche dopo che elimini la conversazione. Chiedi all’agente il loro percorso, oppure chiedigli di salvarli dove preferisci.

## La pagina Agenti {#agents-page}

**Agenti**, sotto **Revisione del codice** nella colonna di icone lungo il bordo sinistro della finestra, apre una pagina per le tue conversazioni di codice; G e poi C fa lo stesso. Su un telefono, aprila dal menu della barra in fondo allo schermo.

L’elenco a sinistra raccoglie le tue conversazioni di tutti i tuoi progetti in tre gruppi: **Ti aspettano**, quando l’agente fa una domanda o ha bisogno di un permesso, oppure quando una conversazione è terminata e non l’hai più aperta, **In corso** e **Inattivo**. Un punto blu segnala queste conversazioni non lette. **Raggruppa per**, in cima all’elenco, le ordina invece per data o per progetto, con quelle che non ne hanno sotto **Nessun progetto**; la scelta viene salvata nel tuo account e vale su tutti i tuoi dispositivi. Un gruppo mostra le prime sei conversazioni; **Mostra altro** visualizza le altre. Una conversazione che fissi con **Fissa conversazione**, nel suo menu, lascia il suo gruppo per **In evidenza**, in cima all’elenco, finché non smetti di fissarla; le conversazioni fissate vengono salvate nel tuo account e le vedi solo tu. Ogni conversazione mostra il titolo, la CLI, la pull request o il ticket, poi il modello e il ragionamento. Il campo in alto le filtra per titolo, progetto, CLI, ticket o pull request, e **Nuova conversazione**, accanto, ne avvia un’altra.

Mentre uno dei tuoi agenti lavora, su questo computer o su un altro, un riflesso attraversa l’icona **Agenti** nella colonna di icone. Poi resta un punto finché non apri la conversazione: blu quando l’agente ha finito o si è fermato per un errore, arancione quando aspetta una tua risposta. Aprire la conversazione su un dispositivo toglie il punto anche sugli altri. Sul telefono, **Agenti** mostra gli stessi segnali nel menu.

Una conversazione aperta mostra in alto il titolo, con un link alla sua pull request appena ne ha una. Fino ad allora, appena l’agente ha modificato dei file, **Crea PR** occupa quel posto in una conversazione che hai avviato, tranne se è senza cartella: fai clic per [chiedere una pull request all’agente](#code-agent-pull-requests). Finché quella pull request è aperta, un’icona dopo il suo numero mostra a che punto sono la CI e il merge. La freccia accanto al link apre le sue [opzioni automatiche](#code-agent-auto-fix) per chi ha avviato la conversazione. Quando la conversazione ha più pull request, un pulsante come **3 pull request** prende il posto del link e le elenca con numero, branch e stato; il pulsante **⋯** accanto a una pull request aperta apre le sue opzioni. **Azioni della conversazione**, in alto a destra, fissa o rinomina la conversazione, la apre in una nuova scheda, ne copia il link, apre il suo ticket o la elimina; fai clic con il tasto destro su una conversazione dell’elenco per le stesse azioni. Solo chi ha avviato una conversazione può fissarla, rinominarla o eliminarla, e non può essere eliminata mentre il suo agente lavora o attende una risposta. Una conversazione eliminata non può essere recuperata; il codice scritto dall’agente resta.

La modalità **Code** dell’assistente elenca le stesse conversazioni, quindi puoi seguirne una da qualsiasi altra pagina.

## Seguire e guidare l’agente {#follow-code-turn}

La conversazione mostra il testo dell’agente e una riga per ogni azione, come un comando **eseguito**, un file **modificato** o uno strumento **chiamato** su un server, con l’output del comando raccolto sotto. Un sottoagente compare come un blocco con le proprie azioni. Quando l’agente tiene un elenco di attività, **Attività dell'agente** resta sopra il campo del messaggio con il suo avanzamento. Una piccola barra a destra del modello, sotto il campo del messaggio, indica quanto è pieno il contesto dell’agente; passaci sopra il cursore per vedere la percentuale e i token. Quando l’agente riassume la conversazione per liberare contesto, una riga lo segnala. Quando l’agente ha finito, i file che ha creato, modificato o eliminato compaiono alla fine della conversazione, all’inizio cinque; **Mostra altro** visualizza gli altri. Fai clic su uno per vederne il diff.

Quando l’agente cita un elemento di minddy, come un ticket, una pull request, una pagina o un obiettivo, questo appare come menzione con il nome attuale, come nelle risposte di Numo: fai clic sulla menzione per aprirlo. Per farlo, l’agente ha bisogno degli strumenti di minddy; senza di essi, o per un elemento che non ha trovato in minddy, scrive testo semplice o un link.

Dopo il suo ultimo messaggio, l’agente può suggerire fino a tre risposte sopra il campo del messaggio, per esempio aprire una pull request, eseguire i test o rispondere alla domanda con cui conclude. Fai clic su una per inviarla così com’è; ciò che avevi iniziato a scrivere resta nel campo del messaggio. I suggerimenti scompaiono appena invii un messaggio e li vede solo chi può scrivere nella conversazione. L’agente li scrive da sé e non ne propone quando nessuna risposta è evidente.

Usa **Interrompi** per fermare un turno. Mentre l’agente lavora puoi continuare a scrivere: **Invia quando l'agente ha finito** mette il messaggio in coda (**In coda**, con **Rimuovi dalla coda**), e il pulsante di invio lo aggiunge al turno in corso (**Invia ora**) oppure, se l’agente non lo accetta, prima lo ferma (**Ferma l'agente e invia**). Un messaggio aggiunto al turno in corso compare tra i suoi passaggi, nel punto in cui l’hai inviato. Digita `/` per vedere i comandi propri dell’agente. Puoi allegare file a un messaggio; l’agente li riceve insieme al messaggio.

Quando la finestra non è in primo piano, una notifica di sistema ti avvisa che l’agente ha finito, si è fermato per un errore o aspetta una tua risposta.

### Rispondere a domande e richieste di permesso {#code-agent-approvals}

Quando l’agente fa una domanda o ha bisogno del permesso per usare uno strumento, una scheda prende il posto del campo del messaggio. Rispondi alla domanda, oppure scegli **Consenti** o **Nega**. Una richiesta che l’agente ha smesso di attendere, dopo un’interruzione, compare come scaduta. Una richiesta troppo lunga per essere mostrata per intero può solo essere negata.

Puoi cambiare i **Permessi** mentre l’agente lavora, anche con una richiesta aperta. Con Claude Code e OpenCode 2 la modifica si applica dall’azione successiva dell’agente; una richiesta già mostrata aspetta comunque la tua risposta. Con Codex il turno in corso mantiene i suoi permessi e la modifica si applica dal turno successivo: il selettore indica allora **Si applica quando l’agente avrà finito questo turno**. Per limitare subito Codex, usa **Interrompi**.

## Pull request {#code-agent-pull-requests}

Quando sei pronto, chiedi all’agente di eseguire il commit, il push e di aprire una pull request; minddy non lo fa al suo posto. Nella pagina **Agenti**, **Crea PR**, in cima a una conversazione senza pull request in cui l’agente ha modificato dei file, invia questa richiesta per te come messaggio nella conversazione. Il pulsante è nascosto mentre l’agente lavora o attende una risposta. Appena la forge segnala la pull request, minddy la trova dal branch su cui ha lavorato l’agente, la mostra nella conversazione e la collega al ticket, come per qualsiasi branch che porta il nome di un ticket. Nella cartella del progetto, quel branch è quello su cui l’agente è passato, ha eseguito un commit o di cui ha eseguito il push. Rivedila e uniscila come descritto in [Revisionare una pull request collegata](/docs/code-work#review-pull-requests).

Una conversazione può avere più pull request: l’agente corregge qualcosa dopo un merge, oppure divide il lavoro su due branch. Alla fine di ogni turno, minddy annota ogni branch su cui l’agente ha eseguito un commit e mostra la pull request di ciascuno, appena esiste. Sono compresi i branch dei worktree creati dall’agente stesso. Un branch senza pull request non è elencato. Una pull request unita o chiusa resta visibile, dopo quelle ancora aperte. Ogni pull request aperta ha le proprie [opzioni automatiche](#code-agent-auto-fix).

### Unire e correggere la CI automaticamente {#code-agent-auto-fix}

Nella pagina **Agenti**, una conversazione avviata da te mostra in alto la sua pull request. Finché quella pull request è aperta, la freccia accanto al link apre due opzioni, disattivate all’inizio. Quando la conversazione ha più pull request, apri il loro elenco e usa il pulsante **⋯** accanto a una di esse: ogni pull request si imposta separatamente.

- **Unione automatica** fa unire la pull request dalla forge appena è pronta, come l’opzione nella pagina della pull request. Non è disponibile per una bozza, per una pull request che può già essere unita e in un repository che non la consente.
- **Correzione automatica** invia un messaggio all’agente quando la CI della pull request termina con un check fallito. L’agente cerca la causa, la corregge ed esegue il push sul branch della pull request. Funziona con Claude Code, Codex e OpenCode, sul computer della conversazione, con il suo modello e i suoi permessi: con **Chiedi prima**, l’agente attende comunque la tua approvazione. Non è disponibile per una pull request da un fork, il cui codice arriva dall’esterno del repository. L’agente può eseguire codice che altre persone hanno inviato a quel branch senza che tu lo stia seguendo: attiva l’opzione solo se ti fidi di tutti quelli che possono eseguirvi il push.

minddy aspetta la fine di tutti i check, poi chiede una sola correzione per commit. Se l’agente sta lavorando, il messaggio attende la fine del suo turno. Se il computer è offline, minddy ricontrolla la CI quando torna online. I check annullati non richiedono una correzione. Dopo tre correzioni di fila senza che la CI passi, **Correzione automatica** si ferma; riattivala per continuare. Una sola conversazione corregge una pull request: attivare **Correzione automatica** in un’altra la disattiva nella prima.

## Leggere o proseguire da un altro dispositivo {#code-agent-other-devices}

Ogni membro del progetto può leggere in tempo reale le conversazioni di un ticket, e quelle delle sue pull request, con chi le ha avviate e l’agente, il modello e i permessi che usano. Si trovano nella scheda **Code** del pannello del ticket. Una conversazione avviata al di fuori di un ticket, o su una pull request non collegata ad alcun ticket, è personale: solo chi l’ha avviata può aprirla, anche con il suo link. Su una board, la scheda di un ticket su cui lavora un agente mostra un’etichetta al posto del suo piano, della sua pull request e dei nuovi commenti: il logo dell’agente, l’avatar del membro che l’ha avviato se non sei tu, e ciò che gli è stato chiesto: **Pianifica**, **Verifica** o **Lavora**. Il suo tooltip nomina ogni agente al lavoro sul ticket e indica se sta lavorando o aspetta una risposta. Solo chi ha avviato una conversazione può scriverci; per gli altri il campo del messaggio è disattivato e lo indica.

Anche [Numo](/docs/numo#continue) può leggere le tue conversazioni, e quelle degli altri membri su un ticket o su una pull request collegata a un ticket. Un assistente connesso tramite l’[MCP di minddy](/docs/minddy-mcp) legge le stesse con `minddy_list_agent_conversations` e `minddy_get_agent_conversation`. Nessuno dei due può elencare o leggere una conversazione che un altro membro ha avviato al di fuori di un ticket.

Una conversazione viene eseguita sul computer scelto al suo avvio. Finché quel computer è online, con l’app desktop aperta o il runner in funzione, puoi proseguirla dal web o dal telefono: inviare messaggi, interrompere un turno e rispondere alle richieste. La risposta dell’agente compare lì mentre scrive; gli altri membri vedono ogni messaggio qualche secondo dopo, una volta salvato. Quando quel computer è offline, altrove la conversazione è di sola lettura. Dal web o dal telefono puoi anche avviare una conversazione su uno qualsiasi dei tuoi computer online, o su uno condiviso con il progetto: vedi [Condividere un computer con il team di un progetto](#code-agent-share).

## Pulire i worktree {#code-agent-worktree-cleanup}

minddy rimuove da solo un worktree quando le sue pull request sono unite o chiuse, quando il suo ticket è chiuso, oppure dopo 30 giorni di inutilizzo. Conserva i worktree con modifiche non salvate in un commit o in cui un agente sta lavorando, e il branch resta sempre. **Impostazioni account → Codice → Worktree** li elenca con lo spazio che occupano su disco: **Pulisci ora** avvia subito la pulizia, e il pulsante di rimozione ne elimina uno dopo una conferma. Il messaggio successivo nella sua conversazione ricrea il worktree. I file ignorati da git, come un file `.env` o il risultato di una build, non contano come modifiche e vengono eliminati insieme al worktree.

**Utilizzo e fatturazione** mostra, in **Agenti di codice**, l’utilizzo del piano riportato da ogni agente con cui hai effettuato l’accesso, quando fai clic su **Mostra l’utilizzo degli agenti di codice**. Il lavoro dell’agente viene conteggiato nel suo piano, non nella quota di IA di minddy.

## Quando l’agente non si avvia {#code-agent-troubleshooting}

- L’agente non è installato o non hai effettuato l’accesso su questo computer: apri **Impostazioni account → Codice**, installalo o accedi, poi fai clic su **Verifica di nuovo**.
- **Nessuna cartella per questo progetto su questo computer**: scegli la cartella in **Impostazioni del progetto → Generale → Questo computer**, oppure, per una nuova conversazione, fai clic su **Continua senza cartella**.
- **Scegli la cartella di questo progetto sul computer che esegue questa conversazione.**: su un computer che hai aggiunto, fai clic su **Scegli cartella** e apri lì la cartella del progetto. Su un computer con l’app desktop, scegli la cartella direttamente lì.
- **Impossibile preparare il worktree.**: segue il messaggio di git. Controlla la cartella del progetto, poi invia di nuovo il messaggio.
- **La versione di minddy su questo computer accetta solo repository git. Aggiornala per usare questa cartella.**: aggiorna l’app desktop o il runner su quel computer, poi scegli di nuovo la cartella.
- **Aggiorna minddy sul computer scelto per lavorare senza cartella.**: aggiorna l’app desktop o il runner su quel computer, oppure scegli la cartella del progetto.
- Non è stato possibile riprendere la sessione precedente: la sessione precedente dell’agente non esiste più, quindi la conversazione prosegue in una nuova, senza il contesto precedente.
- L’agente non offre più il modello della conversazione: scegline un altro.
- **Il computer non è riuscito a clonare il repository di questo progetto. Controlla il suo accesso al repository.**: su quel computer, verifica che git possa clonare il repository con la sua chiave SSH o le sue credenziali, oppure esegui `minddy-runner repo add` con un clone esistente.
- **Il computer è occupato. Riprova tra un momento.**: il runner aspetta di aggiornarsi e fino ad allora non avvia nuove conversazioni.
- Un computer che hai aggiunto resta offline: su quel computer, `minddy-runner status` mostra il suo abbinamento, le CLI che trova e se il suo servizio è installato.
- **Questo computer non è più condiviso con questo progetto. Non è stato inviato nulla.**: il suo proprietario ha deselezionato il progetto. Avvia la conversazione su un altro computer.
