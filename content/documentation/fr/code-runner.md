---
{
  "id": "code-runner",
  "locale": "fr",
  "title": "Runner cloud personnel",
  "shareHighlights": [
    {
      "text": "Runner cloud",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Transformez un serveur que vous louez ou un ordinateur chez vous en ordinateur réservé à l’agent de code de minddy, configuré pour que l’agent n’atteigne que ce que vous lui donnez.",
  "topic": "Numo et intégrations",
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
    "language": "agent:claude-code (fr MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1233 passages translated from en revision 2, formal register, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr translated from en revision 1, formal (vous) register and locale glossary, labels taken from messages/fr.json and the fr code-agent article; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Faire tourner l’agent de code sur un VPS",
    "Faire tourner l’agent de code sur un ordinateur chez vous",
    "Sécuriser l’ordinateur d’un runner",
    "Retirer un runner"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Un runner est un ordinateur qui fait tourner l’agent de code de minddy sans l’application de bureau : Claude Code, Codex, Google Antigravity et les [autres agents pris en charge](/docs/code-agent#code-agent-supported) y travaillent pendant que vous les suivez et les orientez depuis minddy sur n’importe quel appareil. Ce guide en prépare un sur un ordinateur qui lui est réservé, soit un serveur que vous louez (un VPS), soit un ordinateur que vous gardez chez vous, avec un compte qui ne contient que ce dont l’agent a besoin. L’appairage lui-même, le partage et l’usage au quotidien sont décrits dans [Agent de code](/docs/code-agent#code-agent-runner). Pour qu’un assistant vous guide pas à pas, ouvrez **Envoyer à** en haut de cette page et choisissez-en un : il reçoit un lien vers cet article.

## Choisir un ordinateur {#runner-choose-computer}

Le runner fonctionne sous macOS, Linux et Windows et a besoin de git. Sous macOS et Linux, sa commande d’installation exige un processeur Intel, AMD ou ARM 64 bits et télécharge Node.js 24 s’il manque ; sous Windows, installez d’abord Node.js 24 ou une version plus récente. Le runner fait tourner plusieurs conversations à la fois : prévoyez l’espace disque des dépôts qu’il clone et la mémoire qu’exigent les tests que l’agent lancera. Les conversations d’un même dépôt partagent son dossier, sauf si elles démarrent avec [Worktree](/docs/code-agent#code-agent-worktrees) activé.

| | Serveur loué (VPS) | Ordinateur chez vous |
| --- | --- | --- |
| En ligne | En permanence, sur le réseau du fournisseur | Tant qu’il est allumé et que votre connexion fonctionne |
| Coût | Un abonnement mensuel | L’ordinateur que vous avez déjà et son électricité |
| Accès physique | Le personnel du fournisseur | Toute personne de votre foyer |
| Administration à distance | SSH, déjà configuré par le fournisseur | Facultative ; un VPN est plus sûr qu’un port ouvert sur votre routeur |
| Adapté à | Des agents qui tournent à toute heure, une équipe qui le partage | Votre propre usage, les builds qui exigent un Mac |

Dans les deux cas, utilisez un ordinateur, ou au moins un compte utilisateur, qui ne contient rien d’autre de précieux. L’agent peut lancer toutes les commandes que ce compte peut lancer : tout ce que ce compte peut lire, l’agent peut le lire aussi.

## Ce que le runner peut atteindre {#runner-security-model}

- **Connexions.** Le runner se contente d’envoyer des requêtes HTTPS sortantes vers votre minddy : il garde une requête ouverte pour attendre du travail et se signale toutes les minutes. Aucun port n’a besoin d’être ouvert pour lui, chez vous comme sur un serveur, et il n’accepte aucune connexion venant du réseau. Certains agents ont besoin d’une adresse locale, qui n’écoute que sur `127.0.0.1` et exige un mot de passe ou un jeton aléatoire.
- **Compte.** Il s’exécute comme un service du compte utilisateur qui l’a installé, et les commandes de l’agent s’exécutent avec les droits de ce compte. En **Accès complet**, l’agent les lance sans demander ; avec **Demander avant** et **Auto**, il vous demande d’abord votre accord, comme décrit dans [Démarrer une conversation](/docs/code-agent#start-code-conversation). Avec un [agent que vous avez ajouté](/docs/code-agent#code-agent-added), **Auto** suit les réglages de cet agent, qui peuvent ne rien demander.
- **Jeton.** L’appairage enregistre un jeton de machine dans `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` sous Windows), lisible par ce compte seulement. Le code d’appairage de la commande d’installation ne sert qu’une fois, pendant 15 minutes ; rien d’autre dans la commande n’est secret. Dès que vous retirez l’ordinateur dans minddy, son jeton est refusé. Une fois l’appairage fait, le runner affiche le compte minddy auquel l’ordinateur appartient : vérifiez que c’est le vôtre, car les conversations lancées depuis ce compte y exécutent des commandes.
- **Accès à minddy.** Dans vos conversations, l’agent utilise minddy par ses outils MCP, avec votre propre accès. Chaque ordinateur et chaque CLI apparaissent dans **Paramètres du compte → MCP → Applications connectées**, où vous pouvez les révoquer. Dans la conversation d’un membre avec qui vous avez partagé l’ordinateur, l’agent a l’accès de ce membre, dans ce projet seulement. Sur un ordinateur que vous avez partagé, même une seule fois, vos propres conversations n’accèdent elles aussi qu’à leur projet. Une conversation sans projet n’a pas accès à minddy depuis cet ordinateur. Tant que vous n’avez pas partagé l’ordinateur, l’agent accède aussi aux services que vous avez connectés dans [MCP pour Numo](/docs/numo#numo-mcp-connections), sans que leurs identifiants s’y trouvent.
- **Dépôts.** Le runner clone un dépôt avec l’accès git propre à l’ordinateur, dans le dossier `minddy` du dossier personnel du compte. minddy affiche les noms et les chemins des dossiers de cet ordinateur, jamais ses fichiers. Une conversation [sans dossier](/docs/code-agent#code-agent-without-folder) travaille dans un dossier vide que le runner garde avec ses propres données.

## Préparer un serveur que vous louez {#runner-vps}

Ces étapes utilisent Ubuntu ou Debian, que proposent la plupart des fournisseurs. Toute distribution Linux avec systemd convient ; utilisez alors ses propres commandes de paquets et de pare-feu.

1. Créez le serveur avec une clé SSH, pas un mot de passe, et connectez-vous avec le compte administrateur que vous donne le fournisseur.
2. Installez les mises à jour, puis activez les mises à jour de sécurité automatiques :

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Bloquez toutes les connexions entrantes sauf SSH. Si votre fournisseur propose un pare-feu dans sa console, vous pouvez plutôt y définir la même règle.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Vérifiez que `/etc/ssh/sshd_config` et les fichiers de `/etc/ssh/sshd_config.d/` définissent `PasswordAuthentication no`, puis exécutez `sudo systemctl restart ssh`. Gardez votre session actuelle ouverte tant que vous ne vous êtes pas reconnecté avec votre clé.
5. Créez le compte que le runner utilisera, sans droits d’administrateur, autorisez-le à se connecter avec votre clé SSH et laissez ses services démarrer avec le serveur :

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Déconnectez-vous, puis connectez-vous directement avec ce compte : `ssh agent@your-server`. Exécutez-y les étapes suivantes, sans passer par `sudo` ni `su`, pour que le service du runner soit installé pour ce compte.
7. Installez l’[agent](/docs/code-agent#code-agent-supported) que vous voulez utiliser, par exemple Claude Code ou Codex, en suivant ses propres instructions, sans `sudo`.
8. Dans minddy, ouvrez **Paramètres du compte → Code → Ordinateurs → Ajouter un ordinateur**, choisissez l’icône **Serveur** et **Linux** sous **Système**, puis collez la commande dans le terminal du serveur. L’installateur affiche **The runner starts when the computer starts, before anyone logs in.**
9. Connectez-vous à la CLI avec la commande qu’affiche la fenêtre, par exemple `codex login --device-auth`. La connexion vous donne un lien ou un code, à utiliser dans un navigateur sur votre propre appareil pour la terminer.
10. Donnez au compte l’accès à vos dépôts : voir [Limiter ce que l’agent peut atteindre](#runner-limit-access).

Si l’installateur indique que le runner démarre à l’ouverture de session du compte, la commande `loginctl enable-linger` de l’étape 5 a été omise : exécutez-la depuis le compte administrateur.

## Préparer un ordinateur chez vous {#runner-home}

Le runner n’établit que des connexions sortantes : votre routeur n’a besoin d’aucune modification. Utilisez un ordinateur qui reste allumé, comme un Mac mini, un PC de bureau ou un Raspberry Pi avec un système 64 bits ; un système 32 bits est refusé à l’installation.

1. Créez un compte utilisateur pour le runner, sans droits d’administrateur : un utilisateur standard sous macOS ou Windows, un compte hors du groupe `sudo` sous Linux.
2. Activez le chiffrement du disque, pour qu’un ordinateur volé ne livre ni le jeton du runner ni le code : FileVault sur un Mac, BitLocker ou le chiffrement de l’appareil sous Windows, le chiffrement du disque proposé à l’installation sous Linux.
3. Réglez l’ordinateur pour qu’il ne se mette pas en veille de lui-même.
4. Connectez-vous avec le compte du runner, installez l’[agent](/docs/code-agent#code-agent-supported) que vous voulez utiliser, puis ajoutez l’ordinateur depuis **Paramètres du compte → Code → Ordinateurs → Ajouter un ordinateur**, comme indiqué dans [Faire tourner l’agent sur un autre ordinateur](/docs/code-agent#code-agent-runner).

Le moment où le runner démarre dépend du système :

- **Mac.** Le runner démarre à l’ouverture de session de son compte, car Claude Code conserve sa connexion dans le trousseau de ce compte. Activez l’ouverture de session automatique pour ce compte dans **Réglages Système → Utilisateurs et groupes**. Avec FileVault activé, l’ouverture de session automatique n’est pas disponible : après un redémarrage, le Mac attend le mot de passe du disque, puis ouvre la session du compte et lance le runner. S’il a été installé par SSH, alors que personne n’avait de session ouverte à l’écran du Mac, le runner démarre à la prochaine ouverture de session.
- **Windows.** L’installateur demande une fois l’autorisation d’un administrateur, pour que le runner démarre avec Windows, avant toute ouverture de session. Sans elle, le runner démarre à l’ouverture de session de son compte.
- **Linux.** Comme sur un serveur : depuis un compte administrateur, exécutez `sudo loginctl enable-linger` suivi du nom du compte.

Pour administrer l’ordinateur depuis l’extérieur de chez vous, préférez un VPN à une redirection de port sur votre routeur.

## Limiter ce que l’agent peut atteindre {#runner-limit-access}

- **Accès git.** Donnez au compte du runner l’accès aux dépôts sur lesquels il travaille, et rien de plus. Sur GitHub, une clé de déploiement avec accès en écriture ouvre un seul dépôt ; pour plusieurs, utilisez un jeton d’accès personnel à granularité fine limité à ces dépôts, enregistré avec `gh auth login` et utilisé par git après `gh auth setup-git`. Sur GitLab, une clé de déploiement de projet ou un jeton d’accès au projet joue le même rôle. Protégez votre branche principale sur la forge, pour que le travail de l’agent n’y arrive que par une pull request que vous relisez.
- **Rien d’autre sur le compte.** N’y laissez ni identifiants de fournisseurs cloud, ni clés SSH de production, ni gestionnaires de mots de passe, ni sessions de navigateur. Un serveur MCP ou un connecteur configuré dans une CLI sur cet ordinateur est à la disposition de l’agent dans vos conversations sur cet ordinateur.
- **Comptes des CLI.** Les conversations utilisent l’abonnement ou la clé d’API connectés à chaque CLI sur cet ordinateur, y compris pour les membres avec qui vous le partagez. Un [compte ajouté](/docs/code-agent#code-agent-accounts) à Claude Code ou à Codex sur cet ordinateur reste le vôtre : minddy ne propose aux membres que le compte principal du CLI. Vérifiez que les conditions de chaque fournisseur vous permettent de partager un abonnement.
- **Partage.** Ne partagez l’ordinateur qu’avec des personnes à qui vous en confieriez le clavier : voir [Partager un ordinateur avec l’équipe d’un projet](/docs/code-agent#code-agent-share). Les membres peuvent y utiliser Claude Code et Codex. Google Antigravity, GitHub Copilot, Kimi Code et les agents que vous avez ajoutés ne leur sont ouverts qu’une fois [partagés depuis le terminal](#runner-maintenance), et OpenCode ne l’est jamais.
- **Réglages d’agent dans les dépôts.** Les hooks, plugins, skills, serveurs MCP et autorisations contenus dans un dépôt se chargent dès la première conversation. Chaque branche apporte les siens, et ils peuvent exécuter des commandes sur l’ordinateur sans que l’agent demande, alors que personne n’est devant l’écran. Ne reliez que des dépôts dont vous connaissez les contributeurs, et ne démarrez pas de conversation sur la pull request d’un inconnu. Sur un ordinateur que vous partagez, cela vaut pour les conversations de tous les membres. Pour les charger, le runner enregistre le dépôt comme approuvé dans les réglages de Claude Code et fait exécuter ses hooks par Codex sans vérification préalable. Les règles fixées par l’administrateur de l’ordinateur, comme le fichier `managed-settings.json` de Claude Code, continuent de s’appliquer. GitHub Copilot ne charge les serveurs MCP, hooks et skills d’un dépôt qu’une fois son dossier approuvé dans Copilot même : le runner ne peut pas le faire à votre place.
- **Un clone existant.** Pour utiliser un clone déjà présent sur l’ordinateur au lieu de laisser le runner cloner le dépôt, exécutez `minddy-runner repo add` suivi de son dossier.

## Tenir le runner à jour {#runner-maintenance}

**Paramètres du compte → Code → Ordinateurs** affiche **Mise à jour disponible** quand le runner est plus ancien que minddy ; **Mettre à jour** installe la nouvelle version dès qu’aucune conversation n’y tourne. Tenez aussi le système à jour, avec les mises à jour de sécurité automatiques sur un serveur.

L’installateur place `minddy-runner` dans `~/.local/share/minddy-runner/bin` (`%LOCALAPPDATA%\minddy-runner` sous Windows), hors du `PATH` : ajoutez ce dossier au `PATH` du compte ou tapez le chemin complet. Sur cet ordinateur :

- `minddy-runner status` affiche l’appairage, les CLI qu’il trouve, si son service est installé et si minddy accepte l’ordinateur.
- `minddy-runner update` installe la dernière version à la main.
- `minddy-runner account add claude "Travail"` ajoute [un autre compte](/docs/code-agent#code-agent-accounts) à Claude Code, nommé Travail, et le connecte depuis ce terminal ; mettez `codex` pour Codex. `minddy-runner account list` affiche les comptes ajoutés, `account login` en reconnecte un et `account remove` le déconnecte et le retire.
- `minddy-runner agent add "Qwen" qwen --acp` ajoute [un autre agent](/docs/code-agent#code-agent-added), nommé ici Qwen : son nom d’abord, puis sa commande et ses arguments. `minddy-runner agent list` affiche les agents ajoutés avec leur commande, et `agent remove` en retire un par son nom.
- `minddy-runner agent share` suivi de `antigravity`, `copilot`, `kimi` ou du nom d’un agent que vous avez ajouté permet aux membres avec qui vous partagez l’ordinateur de l’utiliser, avec le compte qui y est connecté. Un agent que vous avez ajouté garde aussi ses serveurs MCP. `agent unshare` vous le réserve à nouveau ; les conversations déjà en cours avec lui se poursuivent jusqu’à leur arrêt.
- Le journal du runner est `runner.log`, à côté de son jeton. Il ne contient rien des conversations. Sous Linux, `systemctl --user status minddy-runner` indique si le service tourne.

## Retirer un runner {#runner-remove}

1. Dans **Paramètres du compte → Code → Ordinateurs**, ouvrez le menu de l’ordinateur et retirez-le. Son jeton et les connexions de ses CLI à minddy cessent aussitôt de fonctionner ; les conversations qu’il a fait tourner restent lisibles.
2. Sur l’ordinateur, `minddy-runner logout` supprime le service et le jeton. Si vous avez sauté la première étape, la commande retire aussi l’ordinateur de minddy.
3. Révoquez l’accès git que vous lui avez donné (clé de déploiement ou jeton) et déconnectez-vous des CLI, puis supprimez le dossier `minddy` du compte, ou le serveur entier.
