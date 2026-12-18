---
{
  "id": "code-agent",
  "locale": "fr",
  "title": "Agent de code",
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
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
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
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (fr translated from en revision 1, labels taken from messages/fr.json; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Lancer un agent de code depuis l’application de bureau",
    "Suivre ou poursuivre une conversation de code"
  ],
  "figures": [],
  "requiredFigures": []
}
---

L’application de bureau minddy peut lancer l’agent de code installé sur votre ordinateur, Claude Code, Codex ou OpenCode, et afficher son travail sous forme de conversation. L’agent s’exécute comme dans un terminal, avec votre propre compte, vos réglages et votre abonnement ; minddy affiche ce qu’il fait, lui transmet vos messages et vos réponses, et garde la conversation avec le ticket ou la pull request qu’elle concerne. Pour confier plutôt le travail à un agent hors de minddy, consultez [Travail de code et pull requests](/docs/code-work#external-coding-agents).

## Configurer l’agent sur votre ordinateur {#code-agent-setup}

Il vous faut l’application de bureau minddy et au moins l’un de Claude Code, Codex ou OpenCode installé sur le même ordinateur.

1. Ouvrez **Paramètres du compte → Code**. Sous **Agents de code**, chaque CLI indique sa version et si vous y êtes connecté. Cliquez sur **Se connecter** à côté d’un CLI qui ne l’est pas : sa propre connexion s’ouvre dans un terminal. Terminez-la, puis cliquez sur **Vérifier à nouveau**. minddy ne voit jamais vos identifiants. Pour OpenCode, **Ajouter un fournisseur** ouvre le terminal pour ajouter un fournisseur de modèles ; ses modèles apparaissent ensuite dans le sélecteur de modèle.
2. Ouvrez **Paramètres du projet → Général** dans le projet. Sous **Cet ordinateur**, cliquez sur **Choisir un dossier** à côté de **Dossier du dépôt** et choisissez le dossier où le dépôt du projet est cloné. Ce dossier doit se trouver dans un dépôt git. Son emplacement reste sur cet ordinateur et n’est jamais envoyé à minddy ; chaque membre choisit le sien. **Oublier** retire ce lien.

Chaque conversation reçoit les outils MCP de minddy sans aucune configuration, pour que l’agent puisse lire et mettre à jour le ticket. Ils apparaissent dans **Paramètres du compte → MCP → Applications connectées**, un par ordinateur et par CLI, où vous pouvez les révoquer. Si l’agent ne parvient pas à joindre minddy, la conversation l’indique et l’agent travaille sans ces outils.

## Démarrer une conversation {#start-code-conversation}

- **Sur un ticket** : cliquez sur **Agent** en haut à droite du panneau du ticket, choisissez **Lancer l'agent**, puis le type de travail. L’assistant s’ouvre dans son mode **Code**, le prompt écrit dans le champ de message : relisez-le, puis envoyez-le. Si votre agent travaille déjà sur ce ticket, c’est sa conversation qui s’ouvre.
- **Sur une pull request** : cliquez sur **Lancer un agent** en haut d’une pull request ouverte. Le premier message demande à l’agent de lire la pull request et d’en rendre compte avant de modifier quoi que ce soit. Une pull request issue d’un fork ne peut pas être récupérée localement et affiche un message.
- **Depuis l’assistant** : ouvrez l’assistant, sélectionnez **Code**, puis écrivez un message. Le projet s’affiche à gauche sous le champ de message, l’agent à droite.

Sous le champ de message, le bouton de l’agent ouvre ses réglages : **Modèle et raisonnement**, le **Harnais** (Claude Code, Codex ou OpenCode) et les **Autorisations**. **Demander avant** demande votre accord pour tout ce qui dépasse la lecture, **Auto** exécute les actions courantes et demande pour les actions risquées, et **Accès complet** exécute tout sans demander. Tant que vous n’en choisissez aucun, l’agent applique vos propres réglages. **Mode rapide** apparaît pour les modèles qui le proposent. Vous pouvez changer le modèle, le raisonnement et les autorisations en cours de conversation ; ils s’appliquent à partir du message suivant. Le harnais ne change plus une fois la conversation commencée. Vos choix sont repris pour la conversation suivante, sur cet ordinateur et sur ceux où vous vous connectez.

### Où l’agent travaille {#code-agent-worktrees}

Avant le premier message, minddy prépare un worktree git dans le dossier du dépôt, sous `.minddy/worktrees/`, que git ignore. Un ticket a un seul worktree, sur une branche à son nom comme `min-42-login`, partagé par toutes ses conversations et celles de ses pull requests. Une pull request sans ticket en a un sur sa branche source, et une conversation lancée depuis l’assistant a sa propre branche. Ensuite, c’est l’agent qui décide quoi faire avec git ; minddy ne crée aucun commit et ne pousse rien.

## Suivre et orienter l’agent {#follow-code-turn}

La conversation affiche le texte de l’agent et chacune de ses actions sur une ligne, par exemple **Commande exécutée**, **Fichier modifié** ou un outil **appelé** sur un serveur, avec la sortie d’une commande repliée dessous. Un sous-agent s’affiche dans un bloc avec ses propres actions. Quand l’agent tient une liste de tâches, **Tâches de l'agent** reste au-dessus du champ de message avec leur avancement. Un pourcentage sous le champ de message indique le remplissage du contexte de l’agent ; quand l’agent résume sa conversation pour libérer du contexte, une ligne le signale. Après un tour, les fichiers créés, modifiés ou supprimés s’affichent sous sa réponse ; cliquez sur l’un d’eux pour voir son diff.

**Arrêter** interrompt un tour. Pendant que l’agent travaille, vous pouvez continuer à écrire : **Envoyer quand l'agent a terminé** met le message en file d’attente (**En attente**, avec **Retirer de la file d'attente**), et le bouton d’envoi l’ajoute au tour en cours (**Envoyer maintenant**) ou, si l’agent ne l’accepte pas, l’arrête d’abord (**Arrêter l'agent et envoyer**). Tapez `/` pour lister les commandes propres à l’agent. Vous pouvez joindre des fichiers à un message ; l’agent les reçoit avec lui.

Quand la fenêtre n’est pas au premier plan, une notification système vous indique que l’agent a terminé, qu’il s’est arrêté sur une erreur ou qu’il attend votre réponse.

### Répondre aux questions et aux demandes d’autorisation {#code-agent-approvals}

Quand l’agent pose une question ou a besoin d’une autorisation pour utiliser un outil, une carte remplace le champ de message. Répondez à la question, ou choisissez **Autoriser** ou **Refuser**. Une demande que l’agent n’attend plus, après une interruption, s’affiche comme expirée.

## Pull requests {#code-agent-pull-requests}

Quand vous êtes prêt, demandez à l’agent de créer un commit, de pousser et d’ouvrir une pull request ; minddy ne le fait pas à sa place. Dès que la forge signale la pull request, minddy la retrouve à partir de la branche de la conversation, l’affiche dans la conversation et la lie au ticket, comme pour toute branche qui porte le nom d’un ticket. Relisez-la et fusionnez-la comme indiqué dans [Relire une pull request liée](/docs/code-work#review-pull-requests).

## Lire ou poursuivre depuis un autre appareil {#code-agent-other-devices}

Chaque membre du projet peut lire une conversation en direct, avec la personne qui l’a lancée et l’agent, le modèle et les autorisations qu’elle utilise. Les conversations d’un ticket, et celles de ses pull requests, se trouvent dans l’onglet **Code** du panneau du ticket. Sur un board, une carte affiche l’avatar de chaque membre dont l’agent travaille dessus, et son infobulle indique si cet agent travaille ou attend une réponse. Seule la personne qui a lancé une conversation peut y écrire ; les autres voient une ligne qui le précise.

Une conversation s’exécute sur l’ordinateur qui l’a lancée. Tant que l’application de bureau est ouverte sur cet ordinateur, vous pouvez la poursuivre depuis le web ou votre téléphone : envoyer des messages, arrêter un tour et répondre aux demandes. Quand cet ordinateur est hors ligne, la conversation est en lecture seule ailleurs. Une nouvelle conversation ne se lance que dans l’application de bureau.

## Nettoyer les worktrees {#code-agent-worktree-cleanup}

minddy supprime de lui-même un worktree une fois ses pull requests fusionnées ou fermées, son ticket fermé, ou après 30 jours sans utilisation. Il garde tout worktree qui contient des modifications non commitées ou dans lequel un agent travaille, et la branche reste toujours. **Paramètres du compte → Code → Worktrees** les liste avec l’espace qu’ils occupent sur le disque : **Nettoyer maintenant** lance le nettoyage tout de suite, et le bouton de suppression en retire un après confirmation. Le message suivant dans sa conversation recrée le worktree.

**Usage & facturation** affiche, sous **Agents de code**, l’usage de l’offre que déclare chaque agent connecté, quand vous cliquez sur **Afficher l’usage des agents de code**. Le travail de l’agent est décompté de sa propre offre, pas du quota d’IA de minddy.

## Quand l’agent ne démarre pas {#code-agent-troubleshooting}

- L’agent n’est pas installé ou vous n’y êtes pas connecté sur cet ordinateur : ouvrez **Paramètres du compte → Code**, installez-le ou connectez-vous, puis cliquez sur **Vérifier à nouveau**.
- **Aucun dossier de dépôt pour ce projet sur cet ordinateur** : choisissez le dossier dans **Paramètres du projet → Général → Cet ordinateur**.
- **Impossible de préparer le worktree.** : le message de git suit. Vérifiez le dossier du dépôt, puis renvoyez le message.
- La session précédente n’a pas pu être reprise : l’ancienne session de l’agent n’existe plus, la conversation continue donc dans une nouvelle, sans le contexte précédent.
- L’agent ne propose plus le modèle de la conversation : choisissez-en un autre.
