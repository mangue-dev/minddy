---
{
  "id": "task-notebook",
  "locale": "fr",
  "title": "Carnet de tâches",
  "shareHighlights": [
    {
      "text": "Carnet",
      "tone": "butter",
      "icon": "note"
    }
  ],
  "summary": "Écrivez des notes rapides et des cases à cocher dans votre carnet minddy personnel, puis transformez une tâche en ticket de projet avec Numo lorsqu’elle doit être suivie.",
  "topic": "Planifier et retrouver le travail",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 15,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "content/knowledge/productivity.md",
      "components/scratchpad/scratchpad-modal.tsx",
      "components/scratchpad/start-tasks.ts",
      "components/scratchpad/scratchpad-task.tsx",
      "components/scratchpad/task-item-view.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/scratchpad/scratchpad-trigger.tsx",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "components/scratchpad/scratchpad-editor.tsx",
      "lib/scratchpad-search.ts",
      "components/command-palette.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "components/pages/blocks/math.ts",
      "components/editor/math-edit-menu.tsx",
      "components/editor/block-selection.ts",
      "lib/use-mention-sources.ts",
      "lib/use-numo-mentionables.ts",
      "components/agent/build-button.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/use-scratchpad-build.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/scratchpad/section-copy-extension.ts"
    ]
  },
  "review": {
    "revision": 15,
    "fact": "agent:claude-code (MIN-1331: one **Launch an agent** entry whose window also asks for the project; checked against components/agent/use-code-agent-launcher.ts and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (UI refinements branch: fr text updated from the English revision 14: #task-notebook: the header's Agent button replacing Tout copier en prompt, the heading button Envoyer la section à un agent, the task Agent submenu, Shift+A and Shift+P on a hovered task; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-899: the notebook's `@` menu offering the pages of every non-hidden project with their project's name, opening a cited page in its project, and leaving out the notebook itself checked against lib/use-mention-sources.ts, lib/use-numo-mentionables.ts, lib/use-numo-mentionables.test.tsx and components/scratchpad/scratchpad-modal.tsx; the other mention types listed checked against lib/use-feature-mentions.ts; rest of the article unchanged since the previous review; no figure recaptured, the existing figure shows no `@` menu); agent:claude-code (Command/Ctrl+F find and replace bar in the open notebook checked against components/scratchpad/scratchpad-editor.tsx, components/editor/find-bar.tsx and lib/keyboard/find-shortcut.ts; equations (the `/` Equation entry, `$…$` typed in a line, click to edit the LaTeX with a live preview in a popover or phone sheet, red error, empty save removing it, `$… and `$` fence Markdown with prices kept as text) checked against components/pages/blocks/math.ts, components/editor/math-edit-menu.tsx and lib/pages-math.test.ts; the pointer to block selection (drag, Escape, Command/Ctrl+A) in the shared editor checked against components/editor/block-selection.ts and components/scratchpad/scratchpad-editor.tsx; rest of the article unchanged since the previous review; no figure recaptured, the existing figure does not show the changed controls); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 14, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; equivalent meaning to en revision 12; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "issues",
    "numo",
    "pages"
  ],
  "aliases": [],
  "tags": [
    "Noter des tâches dans le carnet privé"
  ],
  "figures": [
    {
      "id": "task-notebook-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-task-notebook.webp",
      "alt": "Tâches personnelles de démonstration localisées dans le carnet.",
      "caption": "Le carnet suit des étapes personnelles hors de la hiérarchie des tickets du projet. Les états des tâches d’exemple restent inchangés.",
      "revision": 15,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "task-notebook-steps"
  ]
}
---

## Capturer l’idée {#task-notebook}

Ouvrez le carnet depuis les commandes personnelles, ou utilisez Commande+Maj+K sur macOS et Ctrl+Maj+K sur Windows/Linux lorsque le focus est hors d’un champ de texte. Ce bloc-notes appartient au compte et accueille notes et cases à cocher. Ajoutez le contexte, organisez des sections si utile et suivez de petites étapes personnelles avant de les convertir en tickets.

Pour retrouver une tâche, ouvrez la palette de commandes avec Commande+K sur macOS ou Ctrl+K sur Windows/Linux et tapez des mots de la tâche. Les tâches restant à faire apparaissent sous **Carnet de tâches**, avec leur section ; les tâches terminées ou annulées et les questions n’y figurent pas. Choisissez-en une pour ouvrir le carnet sur cette tâche. Tant que vous n’avez rien tapé, la palette ne liste pas les tâches du carnet.

Le carnet utilise le même éditeur que les pages du projet, avec les mêmes poignées de bloc : survolez un bloc pour le déplacer, ouvrir son menu ou ajouter un bloc avec **+**. Tapez `/` pour insérer une tâche, proposée en premier, ou un titre, une liste, une citation, un **Encadré**, un bloc de code, une **Équation**, un **Dépliant** ou un séparateur, ou choisissez **Dicter une tâche** pour énoncer vos tâches à voix haute. Le carnet reste enregistré en Markdown : Numo et les agents connectés lisent les mêmes tâches et les mêmes états. Sélectionnez du texte pour le mettre en forme ou ajouter un lien. Sélectionnez des blocs entiers comme sur une page, en faisant glisser la souris dessus, avec un rectangle de sélection tracé depuis le côté ou le dessous des notes, avec Échap ou avec Commande/Ctrl+A, comme l’explique le [guide des pages](/fr/documentation/pages#editor-formatting). Collez ou déposez une image ou une vidéo, ou choisissez **Image** ou **Vidéo** dans le menu `/`, pour l’insérer dans une note. Les autres types de fichiers vont dans les pages. Sur un téléphone, la barre au-dessus du clavier remplace les poignées de bloc, la barre de sélection et le menu `@` à la saisie ; le [guide des pages](/fr/documentation/pages#editor-formatting) la décrit. Tant que le carnet est ouvert, Commande+F sur macOS ou Ctrl+F sur Windows/Linux ouvre la même [barre de recherche et de remplacement](/fr/documentation/pages#find-and-replace) que sur une page.

Tapez `@` dans une note pour mentionner une personne, un projet, un ticket, un objectif, une page, une pull request, une routine, un cycle, un serveur MCP ou une date, de n’importe lequel de vos projets. Le menu liste les pages de tous les projets, chacune suivie du nom de son projet pour distinguer deux pages au même titre. Les projets masqués n'y figurent pas. Cliquez sur une mention pour ouvrir ce qu’elle désigne, par exemple une page dans son projet.

Le bouton **Agent** en haut du carnet confie tout le carnet à un agent de code. Son menu propose **Lancer un agent**, qui fait tourner l’[agent de code](/docs/code-agent#start-code-conversation) de minddy sur l’ordinateur et dans le projet de votre choix et ferme le carnet, **Ouvrir dans** chaque application d’agent connectée au MCP de minddy, et **Copier le prompt**. **Lancer un agent** apparaît quand l’un de vos ordinateurs peut faire tourner l’agent dans un projet où vous pouvez écrire. Le menu **Actions du carnet** (`…`) propose **Retirer les tâches terminées et annulées**. Le retrait demande une confirmation, supprime les tâches terminées et annulées avec les titres qu’elles laissent vides, et conserve les tâches à faire ou en cours.

Pour en confier moins, posez le pointeur sur un titre et cliquez sur le bouton à côté, **Envoyer la section à un agent** : il ouvre les mêmes destinations pour la section, du titre jusqu’au titre suivant de même niveau ou de niveau supérieur. Le menu d’une tâche (`…`) et son menu du clic droit ont un sous-menu **Agent** avec les mêmes destinations, pour la tâche, ses sous-tâches et les titres au-dessus d’elle. Tant que le pointeur est posé sur une tâche, Maj+A y lance l’agent de code et Maj+P la transmet à la première application connectée, ou la copie si aucune ne l’est ; pendant que vous écrivez dans le carnet, ces touches tapent leurs lettres. Si **Démarrer le ticket ou la tâche quand je copie son prompt** est activé dans **Paramètres du compte** → **Tickets**, transmettre un prompt, quelle que soit la destination, passe aussi ses tâches en attente en cours.

Le carnet est privé, contrairement au wiki d’un projet. Choisissez une page pour les informations à partager avec des collègues. Numo peut lire ou modifier le carnet à votre demande ; l’adhésion d’un autre membre au projet n’en fait pas un document partagé.

![Tâches personnelles de démonstration localisées dans le carnet.](/documentation/fr/work-task-notebook.webp)

## Promouvoir une tâche {#promote-note}

La promotion utilise Numo et nécessite un budget IA disponible ou une clé personnelle compatible.

1. Ouvrez le menu de la tâche et choisissez **Promouvoir en ticket**. Le carnet se ferme et Numo s’ouvre avec une demande préparée contenant la tâche et ses sous-tâches.
2. Vérifiez le projet de destination. Le projet courant est utilisé si vous en consultez un ; depuis un écran global, précisez-le dans la conversation.
3. Relisez et envoyez la demande. Ouvrir la conversation seul ne crée pas de ticket.
4. Après que Numo a annoncé la création, ouvrez le ticket et vérifiez son identifiant, son périmètre et ses propriétés. Vérifiez que le contexte de la tâche a été conservé et ajoutez les conditions de réalisation manquantes. La demande préparée invite aussi Numo à retirer la tâche du carnet une fois le ticket créé : cherchez-la donc dans le ticket plutôt que dans le carnet.

Après un échec ou un résultat réseau incertain, cherchez le ticket avant une nouvelle promotion. Gardez les autres sections intactes lorsque vous demandez une modification à Numo et vérifiez qu’il a modifié la bonne case plutôt que remplacé tout le carnet.
