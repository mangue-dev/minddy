---
{
  "id": "workflows",
  "locale": "fr",
  "title": "Workflows",
  "summary": "Faites suivre une méthode à votre agent de code jusqu’à un résultat : choisissez un workflow, lisez sa carte de résultat, écrivez les vôtres, partagez-les ou programmez-les.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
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
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (fr MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 article written with the locale glossary and register, UI labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Suivre une méthode avec l’agent de code"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/fr/workflows-collection.webp",
      "alt": "Collection de workflows du projet Aurora : le sien d’abord, puis les dix fournis par minddy.",
      "caption": "La collection, avec des données d’exemple.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        937
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/fr/workflows-result.webp",
      "alt": "Carte de résultat d’un workflow : un avis, deux arguments pour, un contre, une proposition, et les boutons pour créer un ticket ou enregistrer une page.",
      "caption": "Une carte de résultat, avec des données d’exemple.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

Un workflow est une méthode que l’[agent de code](/docs/code-agent) suit avec vous, étape par étape, jusqu’à un résultat : un avis sur une idée, un rapport de sécurité, une pull request. minddy en fournit dix, et chaque projet peut avoir les siens. L’agent s’exécute comme dans toute autre conversation, sur votre ordinateur et avec votre propre abonnement.

## Utiliser un workflow {#workflows}

Sur la page **Agents**, ouvrez **Workflows** en haut de la barre latérale, au-dessus de vos conversations. Les workflows du projet viennent en premier, puis ceux fournis par minddy. Vous pouvez les filtrer par **Réfléchir**, **Vérifier**, **Améliorer** et **Comprendre**.

Une carte ouvre la fenêtre du workflow : ses étapes, ce que vous obtenez et s’il touche au code. Choisissez **Utiliser** pour le joindre à votre message, écrivez ce que l’agent doit regarder, puis envoyez. Le message peut rester vide si le workflow se suffit. Dans une conversation déjà commencée, tapez `/` et choisissez le workflow.

minddy fournit ces workflows :

| Workflow | Ce que fait l’agent | Touche au code |
| --- | --- | --- |
| **Challenger une idée** | Lit le projet, pose jusqu’à trois questions, défend l’avis contraire et conclut : y aller, réduire ou abandonner. | Non |
| **Revue de sécurité** | Cherche les failles, essaie de réfuter chacune et corrige celles dont la correction est sûre. | Oui |
| **Passe d’interface** | Repère ce qui gêne dans un écran, puis le corrige. | Oui |
| **Chercher à casser** | Essaie les cas que personne n’a prévus et rapporte les bugs qu’il a pu reproduire. | Non |
| **Explorer une refonte** | Compare plusieurs façons de faire avant de toucher au code. | Non |
| **Expliquer le projet** | Raconte à un nouvel arrivant comment le code est organisé. | Non |
| **Trouver les lenteurs** | Mesure d’abord, puis corrige ce qui coûte le plus et mesure à nouveau. | Oui |
| **Tester ce qui compte** | Ajoute les tests des parties les plus risquées et vérifie que chacun détecte une erreur. | Oui |
| **Relire les textes** | Rend les textes de l’interface plus clairs et plus courts, dans toutes les langues du projet. | Oui |
| **Convertir des skills** | Transforme en workflows les skills de vos dépôts que vous choisissez. | Non |

Un workflow qui touche au code livre son travail dans une pull request.

![Collection de workflows du projet Aurora : le sien d’abord, puis les dix fournis par minddy.](/documentation/fr/workflows-collection.webp)

## Lire le résultat {#workflow-result}

La conversation se termine par une carte de résultat : une phrase qui donne la conclusion, puis ce qui l’appuie, comme des arguments, des constats, des options à comparer ou des mesures. Les tickets, les pages et les pull requests que l’agent a créés ou modifiés y figurent avec leur état actuel.

Les boutons sous la carte dépendent de ce qu’il reste à faire. **Créer le ticket** et **Enregistrer en page** gardent le résultat dans le projet, **Relire la pull request** ouvre les changements proposés, et **Refaire chaque mois** transforme en routine un workflow qui mérite d’être refait. Vous pouvez continuer à écrire à l’agent après la carte.

![Carte de résultat d’un workflow : un avis, deux arguments pour, un contre, une proposition, et les boutons pour créer un ticket ou enregistrer une page.](/documentation/fr/workflows-result.webp)

## Créer ou modifier un workflow {#create-workflow}

Le propriétaire et les membres du projet peuvent écrire ses workflows ; les lecteurs peuvent seulement les utiliser. Choisissez **Nouveau workflow** dans la collection et décrivez la méthode avec vos mots. L’agent regarde le projet, demande ce qui manque, puis enregistre le workflow. Il n’y a pas de formulaire à remplir. Vous pouvez aussi demander un workflow dans n’importe quelle conversation avec un agent connecté au [serveur MCP de minddy](/docs/minddy-mcp), sans ouvrir la collection.

Pour en modifier un, ouvrez sa fenêtre, choisissez **Modifier** dans le menu **…** et dites ce qui doit changer. La carte de résultat liste ce que l’agent a ajouté, changé ou retiré. **Annuler les changements** rétablit la version précédente, tant que personne n’a modifié le workflow depuis. **L’essayer** démarre une conversation avec lui. Les workflows fournis par minddy ne se modifient pas.

Un workflow peut nommer les fichiers et les commandes du projet. N’y mettez pas de secret : tous les membres peuvent le lire, et il peut être partagé.

## Convertir les skills de vos dépôts {#convert-skills}

Si vos dépôts contiennent déjà des [skills](/docs/repository-skills), utilisez **Convertir des skills**. L’agent demande quels projets sont concernés, lit leurs skills et conseille ceux qui méritent d’être convertis. Une fois votre choix fait, il réécrit chacun en workflow dans le projet de son dépôt. Il faut pour cela être propriétaire ou membre de ce projet.

Les règles qu’un agent doit appliquer pendant un autre travail, comme des conventions de code, ont plutôt leur place dans un skill. Les skills restent inchangés dans le dépôt, et leurs modifications ultérieures n’atteignent pas le workflow. Utilisez à nouveau **Convertir des skills** pour le mettre à jour.

## Partager et importer un workflow {#share-workflow}

Dans la fenêtre d’un workflow du projet, choisissez **Partager**, puis **Créer un lien**. Toute personne qui a le lien peut lire la méthode entière et votre nom, sans compte minddy, et en ajouter une copie à son projet. Vos conversations, vos résultats et le nom du projet ne sont pas affichés. **Désactiver le lien** ferme la page définitivement ; les copies déjà faites restent où elles sont. **Télécharger le fichier** donne la même méthode dans un `SKILL.md`, le format des [skills du dépôt](/docs/repository-skills).

Pour en importer un, choisissez **Importer** dans la collection, puis collez un lien minddy ou l’adresse d’un `SKILL.md` dans un dépôt GitHub public, ou déposez le fichier. Choisissez le projet, puis **Voir le workflow**. minddy affiche le texte complet sous **Les consignes que l’agent suivra**, ainsi que les skills qu’il cite et que le dépôt du projet n’a pas. Rien n’est ajouté avant votre confirmation.

Un workflow importé donne des consignes à un agent qui agit sur votre ordinateur, avec les autorisations que vous lui accordez. Lisez le texte complet avant de l’ajouter, et n’importez que depuis des personnes de confiance. La copie appartient à votre projet : les changements ultérieurs de l’original ne l’atteignent pas.

## Suivre un workflow dans une routine {#workflow-routine}

Le propriétaire d’un projet peut faire suivre un workflow à heure fixe : ouvrez le menu à côté de **Utiliser**, puis **En faire une routine**. Le reste se règle comme toute [routine qui lance un agent de code](/docs/scheduled-routines#code-agent-routines). Les workflows qui valent la peine d’être répétés sont aussi proposés sur la page **Routines** du projet, sous **Workflows**.

Personne n’est là pour répondre pendant une exécution. L’agent ne pose donc jamais de question : il retient l’option la plus prudente et note dans la carte ce qu’il vous reste à décider.

Une routine garde sa propre copie d’un workflow du projet. Quand quelqu’un modifie le workflow, la page de la routine affiche **Une nouvelle version attend votre accord**, et les exécutions continuent avec la copie jusqu’à ce que le propriétaire choisisse **Relire**, puis **Utiliser cette version**. Les workflows fournis par minddy sont toujours suivis dans leur version actuelle.

## Supprimer un workflow {#delete-workflow}

Dans la fenêtre d’un workflow du projet, ouvrez le menu **…** et choisissez **Supprimer**. Le workflow part à la [corbeille](/docs/trash-and-recovery) et son lien cesse de fonctionner. Les routines qui le suivent continuent avec leur copie.
