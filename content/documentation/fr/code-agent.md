---
{
  "id": "code-agent",
  "locale": "fr",
  "title": "Agent de code",
  "shareHighlights": [
    {
      "text": "Agent",
      "tone": "peach",
      "icon": "agent"
    }
  ],
  "summary": "Lancez Claude Code, Codex ou OpenCode depuis l’application de bureau minddy : démarrez une conversation sur un ticket, une pull request ou un projet, suivez le travail de l’agent et répondez à ses demandes.",
  "topic": "Numo et intégrations",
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
  "revision": 22,
  "sourceRevision": 22,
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
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts"
    ]
  },
  "review": {
    "revision": 22,
    "fact": "agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/fr.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (UI refinements branch: fr text updated from the English revision 7: #code-agent-setup: Dossier sur vos ordinateurs in the project wizard's Relier un dépôt step; #start-code-conversation: the issue prompt sent at once, Shift+A, and the task notebook and page entry points with Impossible d'enregistrer la page.; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/fr.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1302 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1252 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1233 passages translated from en revision 9, formal register, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1219 sentence translated from en revision 8, formal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 7, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1216 sentence translated from en revision 5, formal register, labels taken from messages/fr.json; agent review, not human acceptance); agent:claude-code (fr MIN-1214 paragraph translated from en revision 4, formal register, labels taken from messages/fr.json; agent review, not human acceptance); agent:claude-code (fr MIN-1213 sentence translated from en revision 3, formal register; agent review, not human acceptance); agent:claude-code (fr MIN-1212 runner passages translated from en revision 2, labels taken from messages/fr.json, formal register; agent review, not human acceptance); agent:claude-code (fr translated from en revision 1, labels taken from messages/fr.json; agent review, not human acceptance)",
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
    "Lancer un agent de code depuis l’application de bureau",
    "Suivre ou poursuivre une conversation de code",
    "Faire tourner l’agent sur un autre ordinateur",
    "Partager un ordinateur avec l’équipe d’un projet",
    "Retrouver vos conversations de code sur une page",
    "Faire corriger une CI en échec par l’agent"
  ],
  "figures": [],
  "requiredFigures": []
}
---

L’application de bureau minddy peut lancer l’agent de code installé sur votre ordinateur, Claude Code, Codex ou OpenCode, et afficher son travail sous forme de conversation. L’agent s’exécute comme dans un terminal, avec votre propre compte, vos réglages et votre abonnement ; minddy affiche ce qu’il fait, lui transmet vos messages et vos réponses, et garde la conversation avec le ticket ou la pull request qu’elle concerne. L’agent peut aussi tourner sur un autre ordinateur que vous lui réservez, comme un Mac mini, un serveur ou un PC, sans l’application de bureau : consultez [Faire tourner l’agent sur un autre ordinateur](#code-agent-runner). Pour confier plutôt le travail à un agent hors de minddy, consultez [Travail de code et pull requests](/docs/code-work#external-coding-agents).

## Configurer l’agent sur votre ordinateur {#code-agent-setup}

Il vous faut l’application de bureau minddy et au moins l’un de Claude Code, Codex ou OpenCode installé sur le même ordinateur.

1. Ouvrez **Paramètres du compte → Code**. Sous **Agents de code**, chaque CLI indique sa version et si vous y êtes connecté. Cliquez sur **Se connecter** à côté d’un CLI qui ne l’est pas : sa propre connexion s’ouvre dans un terminal. Terminez-la, puis cliquez sur **Vérifier à nouveau**. minddy ne voit jamais vos identifiants. Pour OpenCode, **Ajouter un fournisseur** ouvre le terminal pour ajouter un fournisseur de modèles ; ses modèles apparaissent ensuite dans le sélecteur de modèle.
2. Ouvrez **Paramètres du projet → Général** dans le projet. Sous **Cet ordinateur**, cliquez sur **Choisir un dossier** à côté de **Dossier du projet** et ouvrez le dossier où l’agent doit travailler, puis cliquez sur **Utiliser ce dossier**. Tous les dossiers conviennent : le clone du dépôt du projet ou [un dossier sans git](#code-agent-worktrees). Pour un dossier situé dans un dépôt git, minddy prend la racine du dépôt. Chaque membre choisit le sien. minddy enregistre le nom et le chemin du dossier : survolez son nom, ici ou dans **Dossier** sur n’importe quel appareil, pour voir le chemin complet. **Oublier** retire ce lien. Quand vous créez un projet, son étape **Relier un dépôt** propose aussi **Dossier sur vos ordinateurs** : cet ordinateur dans l’application de bureau, et chaque ordinateur que vous avez ajouté qui est en ligne. **Choisir un dossier** désigne le dossier du projet sur chacun, et minddy les relie dès que le projet existe. Un dossier qui ne peut pas être relié à ce moment-là, par exemple parce que son ordinateur s’est déconnecté, affiche une erreur ; choisissez-le de nouveau depuis **Dossier**, comme décrit dans [Démarrer une conversation](#start-code-conversation).

Chaque conversation reçoit les outils MCP de minddy sans aucune configuration, pour que l’agent puisse lire et mettre à jour le ticket. Ils apparaissent dans **Paramètres du compte → MCP → Applications connectées**, un par ordinateur et par CLI, où vous pouvez les révoquer. Si l’agent ne parvient pas à joindre minddy, la conversation l’indique et l’agent travaille sans ces outils.

Un dépôt, ou tout autre dossier, peut contenir ses propres réglages pour les agents de code, comme des hooks, des plugins, des skills ou des serveurs MCP. Dans l’application de bureau, ils se chargent comme dans un terminal et peuvent exécuter des commandes sur votre ordinateur avant que l’agent ne vous demande quoi que ce soit : ne choisissez qu’un dossier dont le contenu a votre confiance et, pour un dépôt, ses contributeurs aussi. Sur un ordinateur que vous avez ajouté, ils sont ignorés tant que vous ne les autorisez pas : voir [Limiter ce que l’agent peut atteindre](/docs/code-runner#runner-limit-access).

Les dossiers de projet sont liés au serveur depuis lequel vous les avez choisis : si vous connectez l’application à un autre serveur minddy, vous les choisissez de nouveau. L’application ne fait pas tourner l’agent pour un serveur auto-hébergé dont l’adresse sur votre réseau commence par `http://`, car n’importe qui sur ce réseau pourrait lui envoyer des commandes : servez-le en HTTPS. Une instance locale sur cet ordinateur n’est pas concernée.

## Faire tourner l’agent sur un autre ordinateur {#code-agent-runner}

Le runner minddy fait tourner l’agent sur un ordinateur sans l’application de bureau, sous macOS, Linux ou Windows. Il s’exécute comme un service de votre compte utilisateur sur cet ordinateur, avec les CLI connectées là-bas, et démarre avec l’ordinateur. Il lui faut git, et Node.js 24 ou plus récent, que sa commande d’installation télécharge sous macOS et Linux s’il manque. Sous Windows, installez d’abord Node.js. Pour préparer à cet usage un serveur ou un ordinateur chez vous, avec un compte qui ne contient que ce dont l’agent a besoin, voir [Runner cloud personnel](/docs/code-runner).

1. Ouvrez **Paramètres du compte → Code → Ordinateurs** et cliquez sur **Ajouter un ordinateur**.
2. Donnez un nom et une icône à l’ordinateur.
3. Choisissez son **Système**, copiez la commande et exécutez-la dans un terminal sur cet ordinateur, ou par SSH. Sous Windows, exécutez-la dans PowerShell, sans droits d’administrateur. Avec **Méthode d’installation** sur **Prompt pour un agent**, vous collez plutôt un prompt dans un agent de code qui tourne déjà là-bas. La commande contient un code d’appairage, valable une fois pendant 15 minutes ; **Régénérer**, à côté de sa limite de validité, en crée un autre.
4. La fenêtre passe à la suite dès que l’ordinateur se signale. Connectez-vous à au moins une CLI sur cet ordinateur avec la commande affichée ; la liste se met à jour d’elle-même.

Sous Linux et Windows, le runner démarre avec l’ordinateur, avant toute ouverture de session. Sous Windows, l’installation demande une fois l’autorisation d’un administrateur ; sans elle, le runner démarre à l’ouverture de session de votre compte, et `minddy-runner service install` lancé dans un PowerShell ouvert en administrateur le fait démarrer avec Windows. Sur un Mac, il démarre à l’ouverture de session de votre compte : sur un Mac qui lui est réservé, activez l’ouverture de session automatique. Avec FileVault, l’ouverture de session automatique n’est pas disponible : le Mac demande le mot de passe du disque au démarrage, puis ouvre la session de votre compte et lance le runner.

Le runner clone le dépôt d’un projet la première fois qu’une conversation en a besoin, dans le dossier `minddy` de votre dossier personnel, avec l’accès au dépôt de cet ordinateur : une clé SSH, la CLI GitHub ou GitLab, ou un gestionnaire d’identifiants. Pour utiliser un clone déjà présent sur cet ordinateur, exécutez-y `minddy-runner repo add` suivi de son dossier. Vous pouvez aussi choisir le dossier depuis n’importe lequel de vos appareils : voir [Démarrer une conversation](#start-code-conversation). minddy affiche les noms des dossiers de cet ordinateur, jamais ses fichiers.

**Ordinateurs** liste les applications de bureau auxquelles vous vous êtes connecté et les ordinateurs que vous avez ajoutés, avec un point vert sur ceux qui sont en ligne. **Mise à jour disponible** s’affiche quand le runner d’un ordinateur est plus ancien que minddy : **Mettre à jour** installe la nouvelle version dès qu’aucune conversation n’y tourne. Le menu d’un ordinateur permet de le renommer, de changer son icône ou de le retirer. Retirer un ordinateur que vous avez ajouté met fin tout de suite à son accès à votre compte ; ses conversations restent lisibles. Les connexions de ses CLI disparaissent aussi de **Paramètres du compte → MCP → Applications connectées**.

### Partager un ordinateur avec l’équipe d’un projet {#code-agent-share}

Un ordinateur que vous avez ajouté fait tourner plusieurs conversations à la fois ; leur nombre dépend de sa puissance. Vous seul pouvez l’utiliser tant que vous ne le partagez pas. **Partager avec des projets**, dans son menu, liste les projets que vous pouvez modifier : cochez ceux dont les membres peuvent l’utiliser, puis cliquez sur **Enregistrer**. La fenêtre qui ajoute un ordinateur propose le même choix à sa dernière étape, **Partager avec votre équipe**. Une application de bureau ne se partage pas, et un ordinateur dont le runner est trop ancien affiche **Mettez à jour cet ordinateur pour le partager.**

Les membres qui peuvent modifier un projet coché trouvent alors cet ordinateur, suivi de votre nom, dans le menu des ordinateurs de ce projet seulement. Leurs conversations utilisent ses CLI et les comptes qui y sont connectés, et l’agent peut y lancer n’importe quelle commande avec le compte utilisateur de cet ordinateur : ne le partagez qu’avec des personnes à qui vous en confieriez le clavier. **Dossier** leur affiche **Choisi par** suivi de votre nom, et le survoler montre le chemin complet du dossier de ce projet. Ils ne voient ni ses autres dossiers ni son usage, et ne peuvent ni choisir ses dossiers, ni le renommer, ni le mettre à jour, ni le retirer. Dans leurs conversations, l’agent utilise minddy avec leur propre accès, dans ce projet seulement, et ne peut pas lire leurs [conversations personnelles](#code-agent-other-devices). Les serveurs MCP et connecteurs configurés sur cet ordinateur restent hors de leurs conversations, et OpenCode ne peut pas les exécuter : ils y utilisent Claude Code ou Codex. Décocher un projet refuse aussitôt les nouveaux messages de ses membres ; leurs conversations restent lisibles. L’agent qu’ils y faisaient travailler s’arrête.

L’agent peut lire tout ce que le compte utilisateur de l’ordinateur peut lire, y compris la connexion du runner à minddy. Dès que vous avez partagé un ordinateur, son agent n’accède donc à minddy que dans le projet de la conversation, y compris dans vos propres conversations, et sans les outils réservés au propriétaire du projet. Un agent qui y travaille [sans projet](#code-agent-without-folder) n’accède pas du tout à minddy. Pour lever cette limite, ou si vous ne faites plus confiance à une personne qui a utilisé l’ordinateur, retirez-le puis ajoutez-le de nouveau. Un partage prend fin de lui-même quand vous ne pouvez plus modifier le projet.

## Démarrer une conversation {#start-code-conversation}

- **Sur un ticket** : cliquez sur **Agent** en haut à droite du panneau du ticket, choisissez **Lancer l'agent sur** l’un de vos ordinateurs en ligne, puis le type de travail. L’assistant s’ouvre dans son mode **Code** et envoie aussitôt le prompt. Le prompt reste dans le champ de message quand cet ordinateur ne peut pas encore démarrer l’agent, par exemple quand la CLI n’y est pas connectée ou que le dossier du dépôt y manque. Si votre agent travaille déjà sur ce ticket, c’est sa conversation qui s’ouvre, le prompt dans son champ de message. Sur un tableau, Maj+A sur une carte survolée fait de même pour son implémentation, sur cet ordinateur s’il peut faire tourner l’agent, sinon sur le premier de vos ordinateurs en ligne.
- **Depuis le carnet de tâches ou une page** : ouvrez le menu **Agent** de l’en-tête du carnet, d’une tâche ou d’une section, et choisissez **Lancer l'agent sur** l’un de vos ordinateurs ; Maj+A sur une tâche survolée fait de même. La conversation démarre avec le prompt. Depuis le carnet, elle tourne dans le projet affiché si vous pouvez y écrire, sinon dans le premier projet où vous le pouvez ; le carnet se ferme d’abord. Depuis une page, elle tourne dans le projet de la page, proposé seulement si vous pouvez y écrire ; les modifications de la page en attente sont d’abord enregistrées et, si cela échoue, **Impossible d'enregistrer la page.** s’affiche et rien ne démarre. Consultez les guides du [carnet de tâches](/docs/task-notebook#task-notebook) et des [Pages](/docs/pages#page-editor).
- **Sur une pull request** : cliquez sur **Lancer un agent** en haut d’une pull request ouverte. Le premier message demande à l’agent de lire la pull request et d’en rendre compte avant de modifier quoi que ce soit. La branche d’une pull request issue d’un fork n’est pas dans le dépôt : sa conversation ne peut pas démarrer avec **Worktree** activé, et un message l’indique.
- **Depuis la page Agents** : ouvrez **Agents** dans la colonne d’icônes, puis écrivez un message. La phrase au-dessus du champ de message nomme le modèle, l’ordinateur et le projet ; cliquez sur l’un d’eux pour le changer. Voir [La page Agents](#agents-page).
- **Depuis l’assistant** : ouvrez l’assistant, sélectionnez **Code**, puis écrivez un message. À gauche sous le champ de message, un bouton affiche l’icône du projet et l’ordinateur ; l’agent est à droite. Ce bouton ouvre l’**Ordinateur**, le **Projet** et son **Dossier** sur cet ordinateur. Les ordinateurs listés sont les vôtres, celui-ci en premier, puis ceux que d’autres membres partagent avec le projet, puis **Ajouter un ordinateur** ; un ordinateur hors ligne ne peut pas être choisi ; les modèles et permissions proposés sont ceux de la CLI de l’ordinateur choisi. **Dossier** affiche le nom du dossier du projet sur cet ordinateur, et sa liste propose aussi [**Aucun dossier**](#code-agent-without-folder). Sur celui-ci et sur un ordinateur que vous avez ajouté, **Choisir un dossier**, dans la même liste, ouvre les dossiers de l’ordinateur : ouvrez celui où l’agent doit travailler, puis cliquez sur **Utiliser ce dossier**. Sur un autre ordinateur doté de l’application de bureau, choisissez le dossier sur cet ordinateur. **Worktree**, sous le dossier, donne à la conversation [sa propre copie du dépôt](#code-agent-worktrees). Une icône après le nom de l’ordinateur signale une conversation qui travaille dans un worktree ou sans dossier.

Dans une nouvelle conversation, des pastilles de contexte au-dessus de votre message montrent ce que minddy indique à l’agent sur ce que vous avez ouvert : le projet, puis le ticket, la pull request, la page ou l’autre élément affiché, les tickets ou le passage que vous avez sélectionnés. Cliquez sur l’œil d’une pastille, **Ignorer ce contexte**, pour laisser cet élément de côté, puis de nouveau pour le remettre ; un passage sélectionné a une croix qui le retire. Les pastilles partent avec votre premier message et y restent visibles ; les messages suivants n’en ajoutent pas. Quand vous lancez l’agent depuis un ticket ou une pull request, cet élément et son projet apparaissent de la même façon sur le premier message. Les éléments d’un autre projet que celui de la conversation ne sont pas ajoutés.

Sous le champ de message, le bouton de l’agent ouvre ses réglages : **Modèle et raisonnement**, le **Harnais** (Claude Code, Codex ou OpenCode) et les **Autorisations**. La liste ne propose que des modèles nommés : une nouvelle conversation démarre sur celui que le harnais utilise par défaut et, s’il ne dit pas lequel, **Choisir un modèle** vous demande d’en choisir un avant l’envoi. **Demander avant** demande votre accord pour tout ce qui dépasse la lecture, **Auto** exécute les actions courantes et demande pour les actions risquées, et **Accès complet** exécute tout sans demander. Tant que vous n’en choisissez aucun, l’agent applique vos propres réglages. **Mode rapide** apparaît pour les modèles qui le proposent. Vous pouvez changer le modèle, le raisonnement et les autorisations en cours de conversation ; le modèle et le raisonnement s’appliquent à partir du message suivant, et les autorisations peuvent aussi changer [pendant que l’agent travaille](#code-agent-approvals). Le harnais ne change plus une fois la conversation commencée. Vos choix sont repris pour la conversation suivante, sur cet ordinateur et sur ceux où vous vous connectez.

Le mode **Code** est toujours présent, même sans projet et même quand aucun de vos ordinateurs ne peut faire tourner l’agent. À la place du champ de message, il indique alors **Aucun ordinateur n’est connecté**, que vos ordinateurs ne sont pas en ligne, avec la dernière fois où chacun a été vu, ou qu’aucune CLI n’y est prête ; **Ajouter un ordinateur** ouvre les étapes ci-dessus. Le champ de message revient de lui-même dès qu’un de vos ordinateurs est en ligne. Une nouvelle conversation démarre sur l’ordinateur choisi en dernier pour le projet s’il est en ligne, sinon sur cet ordinateur dans l’app de bureau, sinon sur un ordinateur en ligne qui a le dépôt du projet.

### Où l’agent travaille {#code-agent-worktrees}

L’agent travaille directement dans le dossier du projet, tel qu’il est : dans un dépôt git, sur la branche qui s’y trouve, à côté de vos modifications non commitées, qu’il a pour consigne de laisser hors de ses commits. Les conversations d’un même projet partagent ce dossier et sa branche.

Pour isoler une conversation, activez **Worktree** sous le dossier avant son premier message. L’option est désactivée au départ, puis garde votre dernier choix, sur cet ordinateur et sur ceux où vous vous connectez. minddy prépare alors un worktree git dans le dossier du dépôt, sous `.minddy/worktrees/`, que git ignore. Un ticket a un seul worktree, sur une branche à son nom comme `min-42-login`, partagé par ses conversations lancées avec l’option activée et celles de ses pull requests. Une pull request sans ticket en a un sur sa branche source, et une conversation lancée depuis l’assistant a sa propre branche. Une conversation reste là où elle a commencé.

Un dossier sans git n’a ni branche ni worktree : toutes les conversations y travaillent directement. Sur cet ordinateur, **Worktree** ne s’affiche pas pour un tel dossier ; sur un autre, l’activer ne change rien. Les fichiers modifiés affichés à la fin d’une conversation sont alors ceux que l’agent a signalés, sans leur diff, et git ne garde aucune version antérieure à laquelle revenir.

Dans les deux cas, c’est l’agent qui décide quoi faire avec git ; minddy ne crée aucun commit et ne pousse rien.

### Sans projet ou sans dossier {#code-agent-without-folder}

Une conversation peut se passer du dossier du projet, pour une question, une recherche ou une tâche personnelle. Sous **Dossier**, choisissez **Aucun dossier** : l’agent travaille dans un dossier vide que minddy garde pour cette conversation sur l’ordinateur, sans dépôt ni worktree. La conversation appartient toujours à son projet. Une nouvelle conversation démarre ainsi d’elle-même quand l’ordinateur choisi n’a pas de dossier pour le projet. Un ticket ou une pull request porte sur le code du projet, donc minddy vous demande d’abord : choisissez le dossier, ou cliquez sur **Continuer sans dossier**.

Sous **Projet**, **Aucun projet** démarre une conversation qui n’appartient qu’à vous : elle s’exécute sur l’un de vos propres ordinateurs, sans dossier, et personne d’autre ne peut l’ouvrir. Numo peut la lire quand elle est ouverte sur la page **Agents**. L’agent accède toujours à vos projets par les outils MCP de minddy, sauf sur un ordinateur que vous avez partagé. Une conversation garde le projet avec lequel elle a commencé, ou aucun.

Les fichiers que l’agent écrit sans dossier restent sur cet ordinateur, même après la suppression de la conversation. Demandez leur chemin à l’agent, ou demandez-lui de les enregistrer où vous le souhaitez.

## La page Agents {#agents-page}

**Agents**, sous **Code review** dans la colonne d’icônes du bord gauche de la fenêtre, ouvre une page consacrée à vos conversations de code ; G puis C fait de même. Sur un téléphone, ouvrez-la depuis le menu de la barre en bas de l’écran.

La liste de gauche réunit vos conversations de tous vos projets, en trois groupes : **En attente de votre part**, quand l’agent pose une question ou demande une autorisation, ou quand une conversation s’est terminée et que vous ne l’avez pas rouverte depuis, **En cours** et **Inactif**. Un point bleu marque ces conversations non lues. **Regrouper par**, en haut de la liste, les range plutôt par date ou par projet, celles qui n’en ont pas étant sous **Aucun projet** ; ce choix est enregistré sur votre compte et s’applique sur tous vos appareils. Un groupe affiche ses six premières conversations ; **Afficher plus** montre les autres. Une conversation que vous épinglez avec **Épingler la conversation**, dans son menu, quitte son groupe pour **Épinglées**, en haut de la liste, jusqu’à ce que vous la désépingliez ; vos épingles sont enregistrées sur votre compte et vous êtes seul à les voir. Chaque conversation affiche son titre, sa CLI, sa pull request ou son ticket, puis son modèle et son raisonnement. Le champ du haut les filtre par titre, projet, CLI, ticket ou pull request, et **Nouvelle conversation**, à côté, en démarre une autre.

Tant qu’un de vos agents travaille, sur cet ordinateur ou sur un autre, un reflet parcourt l’icône **Agents** dans la colonne d’icônes. Un point y reste ensuite jusqu’à ce que vous ouvriez la conversation : bleu quand l’agent a terminé ou s’est arrêté sur une erreur, orange quand il attend votre réponse. Ouvrir la conversation sur un appareil efface le point sur les autres. Sur téléphone, **Agents** donne les mêmes signaux dans le menu.

Une conversation ouverte affiche son titre en haut, avec un lien vers sa pull request dès qu’elle en a une. Tant que cette pull request est ouverte, une icône après son numéro montre où en sont sa CI et sa fusion. La flèche à côté du lien ouvre ses [options automatiques](#code-agent-auto-fix) pour la personne qui a lancé la conversation. Quand la conversation a plusieurs pull requests, un bouton comme **3 pull requests** remplace le lien et les liste avec leur numéro, leur branche et leur état ; le bouton **⋯** à côté d’une pull request ouverte affiche ses propres options. **Actions de la conversation**, en haut à droite, épingle ou renomme la conversation, l’ouvre dans un nouvel onglet, copie son lien, ouvre son ticket ou la supprime ; un clic droit sur une conversation de la liste donne les mêmes actions. Seule la personne qui a lancé une conversation peut l’épingler, la renommer ou la supprimer, et elle ne peut pas être supprimée tant que son agent travaille ou attend une réponse. Une conversation supprimée ne peut pas être récupérée ; le code écrit par l’agent reste en place.

Le mode **Code** de l’assistant liste les mêmes conversations : vous pouvez donc en suivre une depuis n’importe quelle autre page.

## Suivre et orienter l’agent {#follow-code-turn}

La conversation affiche le texte de l’agent et chacune de ses actions sur une ligne, par exemple **Commande exécutée**, **Fichier modifié** ou un outil **appelé** sur un serveur, avec la sortie d’une commande repliée dessous. Un sous-agent s’affiche dans un bloc avec ses propres actions. Quand l’agent tient une liste de tâches, **Tâches de l'agent** reste au-dessus du champ de message avec leur avancement. Une petite barre à droite du modèle, sous le champ de message, indique le remplissage du contexte de l’agent ; survolez-la pour voir le pourcentage et les jetons. Quand l’agent résume sa conversation pour libérer du contexte, une ligne le signale. Quand l’agent a terminé, les fichiers créés, modifiés ou supprimés s’affichent à la fin de la conversation, les cinq premiers d’abord ; **Afficher plus** montre les autres. Cliquez sur l’un d’eux pour voir son diff.

Après son dernier message, l’agent peut suggérer jusqu’à trois réponses au-dessus du champ de message, par exemple ouvrir une pull request, lancer les tests ou répondre à la question sur laquelle il termine. Cliquez sur l’une d’elles pour l’envoyer telle quelle ; ce que vous aviez commencé à écrire reste dans le champ de message. Les suggestions disparaissent dès que vous envoyez un message, et seules les personnes qui peuvent écrire dans la conversation les voient. L’agent les rédige lui-même et n’en propose pas quand aucune ne s’impose.

**Arrêter** interrompt un tour. Pendant que l’agent travaille, vous pouvez continuer à écrire : **Envoyer quand l'agent a terminé** met le message en file d’attente (**En attente**, avec **Retirer de la file d'attente**), et le bouton d’envoi l’ajoute au tour en cours (**Envoyer maintenant**) ou, si l’agent ne l’accepte pas, l’arrête d’abord (**Arrêter l'agent et envoyer**). Un message ajouté au tour en cours apparaît parmi ses étapes, à l’endroit où vous l’avez envoyé. Tapez `/` pour lister les commandes propres à l’agent. Vous pouvez joindre des fichiers à un message ; l’agent les reçoit avec lui.

Quand la fenêtre n’est pas au premier plan, une notification système vous indique que l’agent a terminé, qu’il s’est arrêté sur une erreur ou qu’il attend votre réponse.

### Répondre aux questions et aux demandes d’autorisation {#code-agent-approvals}

Quand l’agent pose une question ou a besoin d’une autorisation pour utiliser un outil, une carte remplace le champ de message. Répondez à la question, ou choisissez **Autoriser** ou **Refuser**. Une demande que l’agent n’attend plus, après une interruption, s’affiche comme expirée. Une demande trop longue pour être affichée en entier ne peut qu’être refusée.

Vous pouvez changer les **Autorisations** pendant que l’agent travaille, même avec une demande ouverte. Avec Claude Code et OpenCode 2, le changement s’applique dès l’action suivante de l’agent ; une demande déjà affichée attend toujours votre réponse. Avec Codex, le tour en cours garde ses autorisations et le changement s’applique au suivant : le sélecteur indique alors **S’applique quand l’agent aura terminé ce tour**. Pour restreindre Codex tout de suite, utilisez **Arrêter**.

## Pull requests {#code-agent-pull-requests}

Quand vous êtes prêt, demandez à l’agent de créer un commit, de pousser et d’ouvrir une pull request ; minddy ne le fait pas à sa place. Dès que la forge signale la pull request, minddy la retrouve à partir de la branche sur laquelle l’agent a travaillé, l’affiche dans la conversation et la lie au ticket, comme pour toute branche qui porte le nom d’un ticket. Dans le dossier du projet, cette branche est celle sur laquelle l’agent a basculé ou créé un commit, ou celle qu’il a poussée. Relisez-la et fusionnez-la comme indiqué dans [Relire une pull request liée](/docs/code-work#review-pull-requests).

Une conversation peut avoir plusieurs pull requests : l’agent corrige un point après une fusion, ou répartit son travail sur deux branches. À la fin de chaque tour, minddy note chaque branche sur laquelle l’agent a créé un commit et affiche la pull request de chacune, dès qu’elle existe. Cela comprend les branches des worktrees que l’agent a créés lui-même. Une branche sans pull request n’est pas listée. Une pull request fusionnée ou fermée reste affichée, après celles qui sont encore ouvertes. Chaque pull request ouverte a ses propres [options automatiques](#code-agent-auto-fix).

### Fusionner et corriger la CI automatiquement {#code-agent-auto-fix}

Sur la page **Agents**, une conversation que vous avez lancée affiche sa pull request en haut. Tant que cette pull request est ouverte, la flèche à côté de son lien ouvre deux options, désactivées au départ. Quand la conversation a plusieurs pull requests, ouvrez leur liste et utilisez le bouton **⋯** à côté de l’une d’elles : chaque pull request se règle séparément.

- **Fusion automatique** demande à la forge de fusionner la pull request dès qu’elle est prête, comme l’option de la page de la pull request. Elle est indisponible pour un brouillon, pour une pull request qui peut déjà être fusionnée et dans un dépôt qui ne l’autorise pas.
- **Correction automatique** envoie un message à l’agent quand la CI de la pull request se termine avec un check en échec. L’agent cherche la cause, la corrige et pousse sur la branche de la pull request. L’option fonctionne avec Claude Code, Codex et OpenCode, sur l’ordinateur de la conversation, avec son modèle et ses autorisations : avec **Demander avant**, l’agent attend toujours votre accord. Elle est indisponible pour une pull request issue d’un fork, dont le code vient de l’extérieur du dépôt. L’agent peut exécuter du code que d’autres personnes ont poussé sur cette branche sans que vous le surveilliez : n’activez l’option que si vous faites confiance à toutes celles qui peuvent y pousser.

minddy attend la fin de tous les checks, puis demande une seule correction par commit. Si l’agent travaille, le message attend la fin de son tour. Si l’ordinateur est hors ligne, minddy regarde de nouveau la CI à son retour en ligne. Les checks annulés ne demandent pas de correction. Après trois corrections de suite sans que la CI passe, **Correction automatique** s’arrête ; réactivez-la pour continuer. Une seule conversation corrige une pull request : activer **Correction automatique** dans une autre la désactive dans la première.

## Lire ou poursuivre depuis un autre appareil {#code-agent-other-devices}

Chaque membre du projet peut lire en direct les conversations d’un ticket, et celles de ses pull requests, avec la personne qui les a lancées et l’agent, le modèle et les autorisations qu’elles utilisent. Elles se trouvent dans l’onglet **Code** du panneau du ticket. Une conversation lancée en dehors d’un ticket, ou sur une pull request qui n’est liée à aucun ticket, est personnelle : seule la personne qui l’a lancée peut l’ouvrir, même avec son lien. Sur un board, la carte d’un ticket sur lequel un agent travaille affiche une pastille à la place de son plan, de sa pull request et des nouveaux commentaires : le logo de l’agent, l’avatar du membre qui l’a lancé si ce n’est pas vous, et ce qui lui a été demandé : **Planifie**, **Vérifie** ou **Travaille**. Son infobulle nomme chaque agent au travail sur le ticket et indique s’il travaille ou attend une réponse. Seule la personne qui a lancé une conversation peut y écrire ; pour les autres, le champ de message est désactivé et le précise.

[Numo](/docs/numo#continue) peut aussi lire vos conversations, et celles des autres membres sur un ticket ou sur une pull request liée à un ticket. Un assistant connecté par le [MCP de minddy](/docs/minddy-mcp) lit les mêmes avec `minddy_list_agent_conversations` et `minddy_get_agent_conversation`. Ni l’un ni l’autre ne peut lister ou lire une conversation qu’un autre membre a lancée en dehors d’un ticket.

Une conversation s’exécute sur l’ordinateur choisi à son lancement. Tant que cet ordinateur est en ligne, avec l’application de bureau ouverte ou le runner en marche, vous pouvez la poursuivre depuis le web ou votre téléphone : envoyer des messages, arrêter un tour et répondre aux demandes. La réponse de l’agent s’y écrit au fil de l’eau ; les autres membres voient chaque message quelques secondes plus tard, une fois enregistré. Quand cet ordinateur est hors ligne, la conversation est en lecture seule ailleurs. Depuis le web ou votre téléphone, vous pouvez aussi lancer une conversation sur n’importe lequel de vos ordinateurs en ligne, ou sur un ordinateur partagé avec le projet : voir [Partager un ordinateur avec l’équipe d’un projet](#code-agent-share).

## Nettoyer les worktrees {#code-agent-worktree-cleanup}

minddy supprime de lui-même un worktree une fois ses pull requests fusionnées ou fermées, son ticket fermé, ou après 30 jours sans utilisation. Il garde tout worktree qui contient des modifications non commitées ou dans lequel un agent travaille, et la branche reste toujours. **Paramètres du compte → Code → Worktrees** les liste avec l’espace qu’ils occupent sur le disque : **Nettoyer maintenant** lance le nettoyage tout de suite, et le bouton de suppression en retire un après confirmation. Le message suivant dans sa conversation recrée le worktree. Les fichiers ignorés par git, comme un fichier `.env` ou le résultat d’un build, ne comptent pas comme des modifications et sont supprimés avec le worktree.

**Usage & facturation** affiche, sous **Agents de code**, l’usage de l’offre que déclare chaque agent connecté, quand vous cliquez sur **Afficher l’usage des agents de code**. Le travail de l’agent est décompté de sa propre offre, pas du quota d’IA de minddy.

## Quand l’agent ne démarre pas {#code-agent-troubleshooting}

- L’agent n’est pas installé ou vous n’y êtes pas connecté sur cet ordinateur : ouvrez **Paramètres du compte → Code**, installez-le ou connectez-vous, puis cliquez sur **Vérifier à nouveau**.
- **Aucun dossier pour ce projet sur cet ordinateur** : choisissez le dossier dans **Paramètres du projet → Général → Cet ordinateur**, ou, pour une nouvelle conversation, cliquez sur **Continuer sans dossier**.
- **Choisissez le dossier de ce projet sur l’ordinateur qui fait tourner cette conversation.** : sur un ordinateur que vous avez ajouté, cliquez sur **Choisir un dossier** et ouvrez-y le dossier du projet. Sur un ordinateur doté de l’application de bureau, choisissez le dossier sur place.
- **Impossible de préparer le worktree.** : le message de git suit. Vérifiez le dossier du projet, puis renvoyez le message.
- **La version de minddy sur cet ordinateur n'accepte que les dépôts git. Mettez-la à jour pour utiliser ce dossier.** : mettez à jour l’application de bureau ou le runner de cet ordinateur, puis choisissez de nouveau le dossier.
- **Mettez à jour minddy sur l’ordinateur choisi pour travailler sans dossier.** : mettez à jour l’application de bureau ou le runner sur cet ordinateur, ou choisissez le dossier du projet.
- La session précédente n’a pas pu être reprise : l’ancienne session de l’agent n’existe plus, la conversation continue donc dans une nouvelle, sans le contexte précédent.
- L’agent ne propose plus le modèle de la conversation : choisissez-en un autre.
- **L’ordinateur n’a pas pu cloner le dépôt de ce projet. Vérifiez son accès au dépôt.** : sur cet ordinateur, vérifiez que git peut cloner le dépôt avec sa clé SSH ou ses identifiants, ou exécutez `minddy-runner repo add` avec un clone existant.
- **L’ordinateur est occupé. Réessayez dans un instant.** : le runner attend de se mettre à jour et ne lance aucune nouvelle conversation avant.
- Un ordinateur que vous avez ajouté reste hors ligne : sur cet ordinateur, `minddy-runner status` affiche son appairage, les CLI qu’il trouve et si son service est installé.
- **Cet ordinateur n’est plus partagé avec ce projet. Rien n’a été envoyé.** : son propriétaire a décoché le projet. Lancez la conversation sur un autre ordinateur.
