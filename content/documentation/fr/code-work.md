---
{
  "id": "code-work",
  "locale": "fr",
  "title": "Travail de code et pull requests",
  "shareHighlights": [
    {
      "text": "pull requests",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Confiez un ticket à votre propre agent de code avec le bouton Agent et le MCP minddy, puis relisez et fusionnez la pull request liée.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: fr text updated from the English revision 33: #external-coding-agents: Lancer l'agent sur one of your computers online sends the prompt at once and keeps it in the message field when the computer cannot start the agent; the notebook and page Agent menus pointed to; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/fr.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/fr.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/fr.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1227 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 33, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr Agent button sentences translated from en, labels taken from messages/fr.json; agent review, not human acceptance); agent:claude-code (fr pull request header button sentences of #review-pull-requests translated from en, labels taken from messages/fr.json; agent review, not human acceptance); agent:claude-code (fr MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr card menu Merge clause, translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1069 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1037 section translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1133 sentence translated from English; self-reviewed; agent review, not human acceptance); agent:claude-code (fr sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Confier un ticket à un agent de code externe",
    "Relire une pull request liée"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/review-pull-requests-workflow.webp",
      "alt": "Onglet Changements de la PR de démonstration ouverte, avec la ligne Sécurité qui indique Rien de signalé, le diff de greeting et un avis d’autorisation GitHub indisponible.",
      "caption": "PR de démonstration qui reste ouverte, sans fusion. Le diff supprime les espaces autour du nom et utilise World pour une valeur vide. Cette instance ne peut pas demander l’autorisation utilisateur GitHub ; le libellé de disponibilité ne donne pas le droit de fusionner et ne prouve pas que la CI du fournisseur a réussi.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

minddy suit le travail ; votre propre agent de code, comme Claude Code, Codex ou Cursor, modifie le code. Confiez le ticket avec son bouton **Agent**, laissez l’agent lire et mettre à jour le ticket via le MCP minddy, puis relisez la pull request liée dans minddy avant de la fusionner. Numo n’écrit pas de code, n’ouvre pas de branche et ne lance pas de tests.

## Confier un ticket à un agent de code externe {#external-coding-agents}

Connectez d’abord votre agent au MCP minddy pour qu’il puisse lire le plan et mettre à jour ses tâches ; consultez [Connecter un assistant externe au MCP minddy](/docs/minddy-mcp#external-minddy-mcp). L’agent s’exécute sur votre ordinateur ou dans son propre service, avec son propre abonnement ou ses propres coûts d’API. minddy ne lui fournit pas d’accès au dépôt.

1. Ouvrez le ticket et décrivez le comportement attendu, les contraintes et les critères à vérifier. Rédigez ou relisez le plan dans son onglet Plan lorsque le travail comporte plusieurs étapes.
2. Cliquez sur le bouton **Agent** en haut à droite du panneau du ticket. Il ouvre un menu des destinations possibles du prompt, chacune avec les mêmes choix : **Générer un plan** (ou **Vérifier le plan** lorsqu’il en existe un) pour cadrer le travail sans coder, **Implémenter le ticket** pour lancer la modification, **Vérifier l'implémentation** pour que l’agent contrôle le travail terminé au regard du plan et des commentaires, ou **Personnalisé…** pour rédiger votre propre instruction. Les mêmes destinations figurent dans le menu du clic droit de la carte du ticket.
3. Choisissez la destination. **Lancer un agent** ouvre une fenêtre qui demande l’ordinateur, l’agent et son modèle, puis une conversation avec l’[agent de code](/docs/code-agent#start-code-conversation) de minddy dans le mode Code de l’assistant, et envoie aussitôt le prompt. Si votre agent travaille déjà sur le ticket, c’est sa conversation qui s’ouvre, le prompt dans son champ de message. **Ouvrir dans Claude Code**, avec le nom de chaque application d’agent connectée au MCP minddy, ouvre le prompt dans cette application ; consultez [Prompts courts et ouverture dans l'application de votre agent](#short-prompts-and-sending). **Copier le prompt** le copie, pour le coller dans votre agent, dans la copie de travail du dépôt. Transmettre un prompt n’exécute aucun modèle d’IA de minddy et ne consomme aucun crédit IA.
4. Suivez l’avancement du plan dans le ticket à mesure que l’agent met à jour ses tâches via MCP. Répondez à ses questions dans l’agent, ou ajoutez les décisions au ticket pour que le prompt suivant les reprenne.

Lorsque votre agent a commenté le ticket via MCP et que d’autres commentaires arrivent ensuite, y compris ceux importés d’une pull request liée, un bouton **Traiter N nouveaux commentaires** apparaît au-dessus du champ de commentaire. Il ouvre les mêmes destinations que le bouton **Agent**. Le prompt demande à l’agent de lire ces commentaires via MCP et de traiter chacun d’eux ; il ne les recopie pas. Une réponse sous un commentaire de l’agent reste en attente jusqu’à ce que l’agent réponde dans ce fil, même s’il commente ailleurs sur le ticket entre-temps ; le prompt indique ces fils et demande à l’agent d’y répondre. Sur un board, la carte du ticket affiche le nombre de commentaires en attente, un clic sur ce nombre transmet le même prompt à la première destination, et chaque destination du menu du clic droit de la carte propose **Traiter les nouveaux commentaires**.

Le contenu du prompt, la suggestion de branche et les règles de langue sont décrits dans [Confier un ticket à votre agent de code](/docs/issues#copy-issue-prompt).

### Prompts courts et ouverture dans l'application de votre agent {#short-prompts-and-sending}

Dès qu'un agent est connecté au MCP de minddy sur votre compte, les prompts des tickets deviennent courts : ils nomment le ticket et demandent à l'agent de le lire avec `minddy_get_issue`, en passant le brief de la tâche. Le résultat commence par ce brief, c'est-à-dire la procédure que le prompt complet porte sinon : l'état du plan, la branche à poursuivre, ce qu'il faut enregistrer et rapporter. Sans agent connecté, minddy copie le prompt complet. Un prompt pour **Lancer un agent** est toujours court, puisque cet agent travaille par le MCP de minddy. Les prompts des pull requests, des tâches du carnet et des assistants de configuration restent complets.

Quand Claude Code, Codex ou Cursor est connecté au MCP de minddy, le menu du bouton **Agent** propose **Ouvrir dans Claude Code**, **Ouvrir dans Codex** ou **Ouvrir dans Cursor** pour chacun. Il n'y a rien à activer. Le prompt s'ouvre dans l'application de bureau de l'agent comme un brouillon que vous relisez et envoyez vous-même. Il est aussi copié, au cas où l'application ne s'ouvre pas, et un prompt trop long pour l'application est seulement copié. Sur la mise en page mobile, minddy ne propose aucune application et copie le prompt. Dans l'application de bureau minddy, ouvrir une application demande une version qui le prend en charge ; une version plus ancienne ne propose que la copie.

### Garder le travail lié au ticket {#link-work}

Lorsque le dépôt est lié au projet, conservez l’identifiant du ticket dans le nom de branche, le titre de la pull request ou une ligne `Fixes MIN-42`. minddy rattache alors la pull request au ticket, et les prompts suivants demandent à l’agent de poursuivre la pull request ouverte sur sa branche. Pour rattacher un ticket à la main, utilisez **Lier un ticket** sur la pull request : la palette de commandes s’ouvre sur les tickets du projet, et le ticket choisi est lié après confirmation. Sa recherche accepte un identifiant ou des mots du titre, et une description liste aussi des tickets du projet trouvés [par le sens](/docs/navigation#search-by-meaning) sous **Liés par le sens**.

Depuis un board, faites un clic droit sur un ticket et choisissez **Lier à une pull request** pour choisir dans la palette de commandes l’une des pull requests ouvertes de son projet, brouillons compris. L’entrée n’apparaît que si ce projet en a au moins une à laquelle le ticket n’est pas encore lié. Avec plusieurs tickets sélectionnés, **Actions** propose le même choix pour toute la sélection, ainsi que **Lier les autres tickets à #N** quand certains ont déjà la pull request N ; le clic droit sur l’un des tickets sélectionnés propose aussi **Lier les autres tickets à #N**. **Lier à une pull request** lie les tickets sélectionnés qui n’ont pas encore cette pull request ; **Délier N tickets de leurs pull requests** retire tous les liens de la sélection, après votre confirmation. Les liens s’affichent tout de suite sur les cartes, et chaque carte passe aussitôt au statut qu’impliquent ses pull requests, par exemple **En revue** tant que l’une est ouverte ; un lien refusé disparaît au rafraîchissement du board. Une carte avec une pull request ouverte affiche son numéro, coloré selon son état, et son état de fusion, le même indicateur que dans **Code review** ; quand la fusion automatique est activée, son infobulle ajoute **Fusion automatique** après l’état. Survolez le numéro, ou la pastille de la pull request en haut du panneau du ticket, pour voir le dépôt, l’état et le titre de la pull request et, tant qu’elle est ouverte ou en brouillon, où en sont ses checks. Cliquez sur la carte pour ouvrir la pull request.

Quand un ticket a une pull request liée, son menu du clic droit regroupe les actions de cette pull request dans un sous-menu **Pull request**. **Voir la pull request** ouvre la pull request dans un [panneau latéral](#review-pull-requests), par-dessus le tableau. **Fusionner** apparaît lorsque la pull request est ouverte et peut être fusionnée, et que votre compte fournisseur peut écrire dans le dépôt ; l’action ouvre la confirmation de fusion habituelle de la pull request par-dessus la page en cours, où vous choisissez la méthode et le message de commit, ou **Fusionner avec Numo**. **Activer la fusion automatique** apparaît tant que la pull request ne peut pas encore être fusionnée et que le dépôt autorise la fusion automatique ; **Désactiver la fusion automatique** le remplace une fois la fusion automatique activée. **Lier à une pull request** lie le ticket à une autre pull request ouverte du projet. **Délier de la pull request**, à part et en rouge en bas du sous-menu, retire le lien après votre confirmation.

Dans **Paramètres du compte → Tickets → Démarrer un ticket**, **Démarrer le ticket ou la tâche quand je copie son prompt** passe en cours un ticket ou une tâche de carnet pas encore démarré lorsque vous transmettez son prompt d’implémentation, quelle que soit la destination. Laissez cette option désactivée si vous copiez des prompts uniquement pour les lire. Les tâches et les sections du carnet de tâches et des pages proposent les mêmes destinations depuis leurs menus **Agent** ; consultez les guides du [carnet de tâches](/docs/task-notebook#task-notebook) et des [Pages](/docs/pages#page-editor).

### Tickets avec plusieurs pull requests {#several-pull-requests}

Un ticket peut avoir plusieurs pull requests, dans n’importe quel état. Le panneau du ticket les liste toutes sous **Pull requests**, les ouvertes et les brouillons en premier. Cliquez sur une pull request pour l’ouvrir. L’icône de lien de cette ligne lie une autre pull request ouverte du projet, et **Délier la pull request #N**, à côté de chacune, retire son lien après votre confirmation, sans changer le statut du ticket. La carte, le haut du panneau et le sous-menu **Pull request** n’en montrent qu’une : celle, ouverte ou en brouillon, mise à jour en dernier, ou la dernière mise à jour quand toutes sont terminées.

Le statut du ticket tient compte de toutes. Tant que l’une est ouverte, le ticket est **En revue** ; quand il ne reste que des brouillons, il est **En cours**. Une fusion le fait passer à **Terminé** quand aucune des autres n’est ouverte ou en brouillon, et ne rouvre pas un ticket que vous avez déjà passé à **Terminé**. Quand la dernière est fermée sans fusion, le ticket passe à **Terminé** si une autre a été fusionnée entre-temps. Une pull request ouverte ensuite remet le ticket en revue.

### Travail poussé sans pull request {#commits-without-pull-request}

minddy suit aussi le travail poussé directement sur le dépôt lié, avec la même convention d’identifiant :

- Un commit dont le message cite `MIN-42`, sur n’importe quelle branche, est rattaché au ticket et le fait passer à **En cours** s’il n’avait pas commencé. Un même commit peut citer plusieurs tickets.
- Un commit qui arrive sur la branche par défaut avec un mot de clôture devant l’identifiant, comme `Fixes MIN-42`, `Closes MIN-42` ou `Resolves MIN-42`, fait passer le ticket à **Terminé**. Une simple mention sur la branche par défaut ne le termine pas.
- Une branche poussée dont le nom contient l’identifiant, comme `min-42-keyboard-navigation`, fait passer le ticket à **En cours**.

Le panneau du ticket liste ces commits sous **Commits**, avec leur titre, leurs auteurs, leur date et leur SHA court, et ces branches sous **Branches** ; chaque ligne mène à la forge. Un auteur qui fait partie du projet et a connecté ce compte de forge apparaît sous son nom et son avatar minddy ; toute autre personne apparaît sous son compte de forge. Un commit cosigné affiche tous ses auteurs. L’activité du ticket consigne chaque push en une ligne, par exemple « a poussé 3 commits ». Pour nommer une branche d’après un ticket, ouvrez le menu d’actions du ticket et choisissez **Copier le nom de la branche**.

Une pull request garde la priorité. Les commits poussés sur la branche d’une pull request ouverte ou en brouillon, ainsi que le commit produit par sa fusion, appartiennent à cette pull request : ils y sont listés, et le statut du ticket suit la pull request. Un commit de clôture poussé en dehors d’elle termine le ticket dès qu’aucune de ses pull requests n’est ouverte ou en brouillon. Cela vaut pour les tickets liés à la pull request : un commit de cette branche qui nomme un autre ticket reste le travail propre de ce ticket. Un commit ne fait jamais reculer un ticket, ne le sort pas de **Annulé** ou **Doublon** et ne remplace pas un statut plus avancé. Une pull request fermée ne renvoie pas à **À faire** un ticket qu’un commit a terminé pendant qu’elle était ouverte.

Quand le message d’un commit a oublié le ticket, liez le commit à la main : ouvrez le menu d’actions du ticket, choisissez **Lier un commit**, puis collez le SHA du commit ou son URL sur la forge. Cochez **Ce commit termine le ticket** pour le compter comme un commit de clôture. Le lien fait évoluer le statut comme un commit poussé, et l’activité le consigne, par exemple « a lié le commit 8963588 ». Le travail passé par une pull request se lie par cette pull request : un commit d’une pull request liée au ticket est refusé, et le message nomme la pull request. Pour délier un commit, sélectionnez **Délier le commit** sur sa ligne sous **Commits** et confirmez ; le ticket garde son statut. Numo lie et délie un commit quand vous le lui demandez, et un agent connecté par le MCP minddy utilise `minddy_link_commit` et `minddy_unlink_commit`.

minddy voit un commit une fois qu’il est poussé ; le travail qui n’existe que sur votre ordinateur n’est pas suivi. Si un push lui a échappé, minddy relit la branche par défaut toutes les 15 minutes, ainsi que lorsque l’ouverture de **Code review** actualise les pull requests du dépôt. Les commits réécrits par un rebase ou un push forcé restent listés. Sur GitHub, l’installation de minddy doit accepter l’événement Push ; tant que ce n’est pas fait, les réglages **Git** du projet affichent un lien pour accepter sur GitHub les permissions mises à jour de minddy, et les pushs sur une branche ne sont pas vus ; sur GitLab, minddy active les événements de push sur le hook de projet qu’il gère. Un agent connecté par le MCP de minddy lit les commits et les branches qui citent un ticket, y compris ceux de ses pull requests, dans le champ `code_work` de `minddy_get_issue` ; changer le statut à la main les laisse liés. Quand un commit de fermeture ou une pull request fusionnée a terminé le ticket, un agent qui écrit un autre statut par `minddy_update_issues` le laisse terminé, sauf s’il passe `reopen: true` parce que vous avez demandé de rouvrir le travail.

## Relire une pull request liée {#review-pull-requests}

Ouvrez la pull request liée à un ticket, ou retrouvez-la dans la liste des pull requests. Quand un projet lie plusieurs dépôts, chaque ligne de la liste indique le sien. L’accès au dépôt reste nécessaire : être membre du projet ne donne pas les permissions du fournisseur Git.

En dehors de **Code review**, une pull request s’ouvre dans un panneau latéral, par-dessus la page en cours : depuis un ticket, une mention, un lien, une conversation, l’Accueil, l’**Inbox** ou la palette de commandes. Vous pouvez y faire tout ce que propose sa page entière, puis fermer le panneau et reprendre où vous en étiez. Le panneau est aussi étroit que celui du ticket : l’état de la pull request et sa fusion se trouvent dans le menu **Actions de la pull request** (`…`). **Agrandir** ouvre la page entière dans **Code review**. Un commentaire commencé est conservé quand vous agrandissez ou fermez le panneau, jusqu’au rechargement de minddy. Pour ouvrir plutôt la page entière dans un nouvel onglet, maintenez ⌘ ou Ctrl en cliquant sur une pull request dans un ticket.

Quand vous ouvrez un lien vers une pull request depuis un commentaire, une page ou une réponse de Numo, la pull request s’ouvre dans minddy si son dépôt est lié à l’un de vos projets. Le lien porte l’icône de son état ; survolez-le pour voir le titre et la CI. Pour l’ouvrir chez le fournisseur Git depuis un commentaire ou une réponse, maintenez ⌘ ou Ctrl en cliquant.

Lisez la description et l’activité, puis les fichiers modifiés et les portions du diff. Ouvrez les discussions non résolues et répondez dans le fil concerné plutôt que d’ajouter un commentaire sans lien. Pour renvoyer les retours restants à votre agent, ouvrez **Voir les conversations** et utilisez **Tout corriger**, ou **Corriger** sous une conversation. Comme le bouton **Agent**, chacun ouvre un menu avec **Lancer un agent**, chaque application connectée et **Copier le prompt**. Le bouton en haut d’une pull request ouverte transmet la pull request entière : dans chaque destination de son menu, **Relire la pull request** demande à votre agent de signaler les problèmes sans rien modifier, et **Personnalisé…** reçoit vos propres instructions. Dans **Lancer un agent**, vous les écrivez dans la fenêtre de lancement. Lorsqu’un check échoue, qu’une conversation n’est pas résolue ou que la branche est en conflit ou obsolète, le bouton affiche **Corriger la pull request**, et chaque destination propose d’abord cette correction : elle demande à votre agent de tout corriger. Sinon, le bouton affiche **Lancer un agent** dans l’application de bureau minddy et **Agent** ailleurs. Les marques de fichiers relus suivent votre lecture, sans constituer une approbation du fournisseur. Vérifiez les commits, les résultats CI et les tickets liés pour confirmer que la modification proposée couvre le travail demandé.

Quand l’agent de code a travaillé sur la pull request, la page liste ces conversations sous **Conversations d’agent**, sous les checks et les reviews ; cliquez sur l’une d’elles pour l’ouvrir. Celle dont la [**Correction automatique**](/docs/code-agent#code-agent-auto-fix) est activée pour cette pull request vient en premier et indique **Surveille cette pull request**, jusqu’à ce que la correction automatique s’arrête ou que la pull request soit fusionnée ou fermée. La liste contient vos conversations et celles que le projet peut lire : la conversation personnelle d’un autre membre n’y figure pas.

Dans une description, un commentaire ou le diff d’une image, cliquez sur une image pour l’ouvrir sur toute la fenêtre ; le diff d’une image ouvre séparément ses côtés **Avant** et **Après**. Utilisez **Fermer** ou Échap pour revenir à la pull request.

Mentionnez `@numo` dans un commentaire de pull request pour demander à Numo une relecture en lecture seule dans une conversation. Il lit la pull request et répond ; il ne pousse pas de commits. Une mention écrite sur le fournisseur Git n’est prise en compte que si son auteur est lié au propriétaire ou à un Membre (pas à un lecteur) d’un projet qui lie le dépôt, et sa consommation est imputée au propriétaire de ce projet.

Ce qui est écrit sur une pull request ou une merge request liée apparaît aussi dans les commentaires de chaque ticket auquel elle est liée : les commentaires de la conversation, le message d’une revue soumise et les commentaires sur le code avec le fichier, la ligne et, sur GitHub, l’extrait qu’ils visent, les réponses regroupées dessous. Les commentaires des bots restent sur la pull request, sauf ceux qui portent sur le code. Une modification met la copie à jour, et un commentaire supprimé sur GitHub apparaît comme supprimé ; GitLab ne signale pas les suppressions. Chaque fois qu’une pull request est liée à un ticket, à la main ou parce que sa branche, son titre ou sa description nomme le ticket, les commentaires qu’elle porte déjà sont repris avec la date à laquelle ils ont été écrits, même antérieure à la création du ticket. Répondez sous l’un de ces commentaires pour répondre sur la pull request avec votre propre compte Git, comme dans la vue de la pull request ; une conversation sur le code affiche aussi **Résolu** ou **Périmé** et propose **Résoudre** ou **Rouvrir**. Les copies elles-mêmes ne se modifient pas dans minddy.

![Onglet Changements de la PR de démonstration ouverte, avec la ligne Sécurité qui indique Rien de signalé, le diff de greeting et un avis d’autorisation GitHub indisponible.](/documentation/fr/review-pull-requests-workflow.webp)

### Analyse de sécurité {#security-scan}

Quand une pull request s’ouvre dans un dépôt lié à un projet, un petit modèle d’IA lit le code qu’elle modifie et cherche des risques de sécurité, comme une injection, un contrôle d’accès manquant, un secret exposé ou un chiffrement faible. À chaque nouveau commit, minddy ne relit que les fichiers dont les modifications ont changé et garde son résultat pour les autres. Il analyse un brouillon une fois qu’il passe en review. Le résultat est la ligne **Sécurité**, la première des propriétés de la pull request. Il reste dans minddy : rien n’est publié sur GitHub ou GitLab, et l’analyse ne bloque jamais la fusion.

La ligne affiche **Analyse en cours**, puis **Rien de signalé** ou le nombre de fichiers à vérifier. Cliquez dessus pour lire, pour chaque fichier signalé, le type de risque et une courte explication, et cliquez sur le chemin d’un fichier pour l’ouvrir dans **Changements**. Choisissez **Ignorer** pour un signalement que vous avez vérifié : il reste ignoré tant que ces lignes ne changent pas. Pour confier les signalements à un agent, ouvrez au même endroit le menu **Agent** et choisissez **Lancer un agent**, une application connectée ou **Copier le prompt**. Tant qu’il reste un fichier à vérifier, le menu du bouton en haut de la pull request propose la même chose : **Corriger les risques de sécurité**. Le prompt précise qu’ils viennent d’un petit modèle qui se trompe parfois : l’agent vérifie d’abord chacun d’eux et ne modifie rien pour une fausse alerte. Dans une conversation où la [**Correction automatique**](/docs/code-agent#code-agent-auto-fix) est activée pour la pull request, minddy les envoie de lui-même.

**Rien de signalé** ne signifie pas que le code est sûr. Le modèle peut signaler du code correct et passer à côté de vrais problèmes : continuez à relire la pull request comme d’habitude. Il ne lit que les fichiers de code, sans les tests, les documents, les images, les lockfiles, les traductions et les fichiers générés. Une grande pull request est lue en plusieurs parties, et ce qu’une analyse n’a pas eu la place de lire est lu au commit suivant. Les fichiers que l’analyse n’a pas pu lire sont comptés sous le résultat, et la ligne affiche alors **Rien de signalé, analyse partielle** si le reste n’a rien révélé.

L’analyse utilise l’IA de l’auteur de la pull request si son compte GitHub ou GitLab est relié au compte minddy d’un membre du projet, lecteurs exclus. Sinon, ou quand l’IA de l’auteur ne peut pas la faire, elle utilise celle du propriétaire du projet. Il faut un **Modèle de décision** sous [**Décisions**](/docs/ai-settings-and-usage#ai-keys-and-models) dans les réglages IA de cette personne. L’IA d’une personne qui a [masqué le projet](/docs/projects#hide-project) n’est jamais utilisée. Quand aucune des deux ne peut la faire, la ligne affiche **Non analysée** et la raison. minddy analyse une pull request 20 fois par jour au maximum.

Pour désactiver l’analyse, le propriétaire du projet ouvre l’onglet **Git** des réglages du projet et désactive **Rechercher les risques de sécurité dans les pull requests**. La ligne disparaît alors des pull requests du projet.

### Revue et fusion {#decision}

Utilisez **Demander une review** pour choisir un reviewer si une seconde revue est nécessaire. Contrôlez l’état brouillon ou prêt pour revue, les discussions ouvertes, les revues demandées et les règles de fusion du fournisseur.

Fusionnez après satisfaction des contrôles et revues applicables, avec un compte fournisseur autorisé. **Fusionner avec Numo** laisse Numo rédiger le titre et la description du commit de fusion à partir de la pull request, puis fusionne dès qu’ils sont prêts. Ce message compte dans votre usage de l’IA et figure dans votre historique d’usage sous **Message de fusion d'une pull request**. Quand votre usage de l’IA est épuisé, Numo n’écrit rien et la pull request n’est pas fusionnée : fusionnez-la sans Numo. Pendant que le fournisseur fusionne, l’état de fusion affiche **Fusion en cours…** ; la pull request n’apparaît fusionnée qu’une fois la fusion confirmée par le fournisseur. Une action visible peut être refusée par le fournisseur. Si l’état semble ancien, actualisez et vérifiez chez le fournisseur avant de répéter une action. Une prévisualisation liée dépend d’un véritable déploiement chez le fournisseur.

Faites un clic droit sur une pull request de la liste pour changer son état, la fusionner ou la confier à un agent sans l’ouvrir. Une pull request ouverte propose **Passer en brouillon** et **Fermer la pull request**, un brouillon propose **Prête pour la review** et **Fermer la pull request**, et une pull request fermée propose **Rouvrir** ; chaque changement demande une confirmation. Une pull request fusionnée ne propose aucun changement d’état. Les actions d’écriture n’apparaissent que si votre compte fournisseur peut écrire dans le dépôt, et restent indisponibles tant que le menu n’a pas relu la pull request. **Fusionner** apparaît lorsque la pull request est ouverte, n’est pas un brouillon et peut être fusionnée ; l’action ouvre la pull request sur sa confirmation de fusion habituelle. Une pull request ouverte liste aussi les destinations du bouton situé en haut de la pull request, chacune avec **Relire la pull request**, **Personnalisé…** et, lorsqu’un contrôle échoue, qu’une conversation n’est pas résolue, ou que la branche est en conflit ou en retard, **Corriger la pull request** en premier. Dans ces cas, **Corriger avec Numo** apparaît aussi : cette action envoie un prompt à Numo avec la pull request comme contexte. Numo peut lire la pull request, répondre à une conversation de revue qui ne demande aucune modification du code et résoudre les conversations que la branche traite déjà, mais il ne modifie pas le code et ne pousse pas de commits ; pour les modifications du code, utilisez **Corriger la pull request**. Les permissions et la possibilité de fusionner sont de nouveau vérifiées lorsque vous confirmez.
