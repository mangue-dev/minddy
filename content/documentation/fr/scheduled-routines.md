---
{
  "id": "scheduled-routines",
  "locale": "fr",
  "title": "Routines",
  "shareHighlights": [
    {
      "text": "Routines",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Déclenchez Numo par planning, événement de ticket, retour reçu ou nouvelle entrée de base : créez une routine, ajoutez des conditions et contrôlez ses exécutions.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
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
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-983 passages, UI labels checked against messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Planifier et suivre une routine Numo"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/scheduled-routines-workflow.webp",
      "alt": "Modes « Programmé » et « Événement », un seul groupe de conditions, icônes de l’application et boutons d’information discrets.",
      "caption": "Démonstration locale du véritable éditeur de déclencheurs. Aucune routine n’a été enregistrée ou exécutée.",
      "revision": 24,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Créer une routine {#scheduled-routines}

Seul le propriétaire du projet peut créer, modifier ou activer une routine. Les routines appartiennent à un projet : ouvrez le projet, puis **Routines** dans sa barre latérale. Sans routine sélectionnée, la page affiche le champ de saisie de Numo et des exemples de routines ; le **+** en haut de la liste y mène aussi. Décrivez la routine dans le champ de saisie, ce que Numo doit faire et quand, puis envoyez : la conversation avec Numo occupe la page, Numo demande ce qui manque, puis met la routine en place dans ce projet. Un exemple sous **À la une**, **Tri**, **Relances**, **Comptes rendus** ou **Planification** remplit le champ avec ses instructions, que vous pouvez ajuster avant d’envoyer. Les exemples qui travaillent sur le code, sous **Code** et en partie sous **À la une**, et ceux de **Workflows** [lancent plutôt un agent de code](#code-agent-routines). Pour la configurer vous-même, choisissez **Partir de zéro** et rédigez les instructions pour Numo. Mentionnez les tickets, pages ou objectifs utiles. Sans fournisseur d’IA, la page n’a pas de champ de saisie et un exemple ouvre **Partir de zéro** avec ses instructions. Chaque occurrence possède une conversation Numo privée, un historique et les outils minddy. Les routines organisent et suivent le travail, par exemple un tri hebdomadaire, une revue des tickets inactifs ou un résumé hebdomadaire. Numo ne modifie pas le code du dépôt : pour cela, [lancez un agent de code](#code-agent-routines).

Dans **Partir de zéro**, gardez **Chat** pour une routine exécutée par Numo, puis choisissez **Programmé** ou **Événement**. L’arrivée dans une base est un choix de la liste des événements.

- **Programmé :** choisissez une fréquence quotidienne, hebdomadaire ou mensuelle, une heure et votre fuseau. Vérifiez l’aperçu de la première exécution.
- **Événement :** choisissez la création d’un ticket, son entrée dans un statut cible, une colonne du tableau qui devient vide, une affectation, un commentaire sur un ticket suivi, la réception d’un retour ou une nouvelle entrée dans une base. Sélectionnez le statut, la personne ou le ticket demandé. Le déclencheur de statut inclut les tickets créés directement dans ce statut. Une affectation exige un changement réel de personne assignée. Un commentaire écrit par un lecteur ne déclenche pas de routine de commentaire.

Pour agir quand une colonne n’a plus de tickets, choisissez **Colonne devient vide**, puis la **Colonne** à surveiller : par exemple À faire, avec une instruction qui remonte cinq tickets du backlog. La routine se lance quand le dernier ticket du projet quitte ce statut, y compris pour la corbeille. Elle compte tous les tickets du projet, quels que soient les filtres de votre tableau. Sortir plusieurs tickets ensemble la lance une seule fois. Créer ou rouvrir un ticket dans la colonne, ou modifier un ticket d’une autre colonne, ne la lance pas ; une colonne déjà vide à la création de la routine non plus. Les conditions portent sur le dernier ticket sorti. Si un ticket entre dans la colonne pendant le délai ou l’attente des conditions, l’attente est annulée.

Pour une arrivée dans une base, choisissez **Nouvelle entrée de base de données** dans la liste des événements, puis une base de pages de ce projet. Une création, duplication, import de base ou déplacement vers cette base compte comme une arrivée. Restaurer une entrée ne crée pas une nouvelle arrivée.

Les **Conditions** sont facultatives : sans filtre, chaque événement correspondant peut lancer la routine. Réglez le délai séparément dans **Délai de lancement**. Les petits boutons d’information expliquent le comportement d’attente et le délai. Les sélecteurs reprennent les indicateurs de statut, de priorité, de catégorie et de personne de minddy. Utilisez les flèches et Entrée ; les listes longues disposent d’une recherche.

Réglez si nécessaire le délai après l’événement, de 0 à 120 minutes. Conservez votre fuseau pour le contexte de Numo. Les routines d’événement et de base écoutent les prochaines arrivées sans date planifiée. Le traitement automatique nécessite le scheduler de l’instance ; une exécution manuelle reste possible. Sans scheduler, le projet ne propose pas **Nouvelle routine** et une routine en pause ne peut pas être reprise.

## Construire des conditions qui peuvent attendre {#conditions}

Utilisez **Ajouter une condition** pour construire un seul groupe de 16 conditions maximum. Choisissez **Toutes les conditions** (ET) ou **Au moins une condition** (OU) pour tout le groupe. Sélectionnez le statut, la personne assignée, la catégorie, la priorité ou l’effort ; pour une base, choisissez sa propriété typée. Sélectionnez un opérateur compatible et une valeur. Les personnes, catégories et bases doivent appartenir à ce projet. Aucun groupe imbriqué ne peut être ajouté. Les anciennes règles imbriquées conservent leur logique ; si elles ne peuvent pas être affichées dans un seul groupe équivalent, **Remplacer les conditions** les efface pour créer un nouveau groupe.

Exemple : entrée en Triage, avec toutes les conditions exigeant la catégorie Backend et la priorité Haute. Un ticket arrivant sans catégorie reste en attente. Ajouter Backend ensuite peut lancer l’occurrence. Une fois utilisée, cette attente ne peut pas lancer une seconde occurrence. Sortir du statut cible l’annule ; y entrer de nouveau crée une nouvelle attente. Une réaffectation remplace également l’attente précédente.

Une entrée créée sans sa propriété requise attend qu’une modification satisfasse le filtre. Supprimer une propriété référencée ou changer son type affiche une erreur de filtre : corrigez les conditions de la routine avant de poursuivre. Le délai reste respecté lorsqu’un filtre devient vrai. La réception d’un retour inclut les retours privés et en attente ; Numo ne les publie pas et ne contourne pas leur modération.

![Modes « Programmé » et « Événement », un seul groupe de conditions, icônes de l’application et boutons d’information discrets.](/documentation/fr/scheduled-routines-workflow.webp)

## Lancer un agent de code à heure fixe {#code-agent-routines}

Une routine peut démarrer [Claude Code, Codex, Antigravity ou un autre agent de code](/docs/code-agent) sur l’un de vos ordinateurs à la place de Numo, pour travailler sur le code lui-même : par exemple mettre à jour les dépendances chaque lundi, ou corriger les tests qui ont échoué dans la semaine. Dans **Partir de zéro**, choisissez **Code** et rédigez les instructions. Choisissez ensuite l’ordinateur, le dossier, l’agent, son [compte](/docs/code-agent#code-agent-accounts) s’il en a plusieurs, son modèle et son raisonnement. **Worktree** est activé au départ : une exécution ne touche donc pas à ce que vous avez en cours dans le dossier du projet. Sur une routine existante, le propriétaire passe de **Chat** à **Code** à côté de **Ce qui exécute cette routine**, et modifie ces choix sous **Agent et ordinateur**.

Pour partir d’un exemple, choisissez **Code** sur la page **Routines** du projet : une carte ouvre **Partir de zéro** avec les instructions, le jour et l’heure déjà remplis, et vous pouvez tout modifier. **Workflows** présente les workflows qui valent la peine d’être répétés, ceux du projet et ceux de minddy. Ouvrez-en un pour lire ses étapes, puis choisissez **En faire une routine**.

- **Déclencheur :** un agent de code ne se lance qu’à heure fixe. Choisir **Code** sur une routine lancée par un événement remplace ce déclencheur par son horaire.
- **Ordinateur :** l’un des vôtres, avec minddy ou son runner en version 0.60.3 ou ultérieure. Un ordinateur qu’un membre partage avec vous ne peut pas exécuter vos routines.
- **Workflow suivi :** facultatif. L’agent suit alors [l’un de vos workflows](/docs/workflows#workflow-routine) à chaque exécution, et l’instruction peut rester vide.
- **Usage :** chaque exécution utilise votre propre abonnement à l’agent, pas l’IA de minddy. Il n’y a donc pas de **Plafond de dépense**.
- **Configuration :** vous la faites vous-même. Numo et les connexions MCP ne peuvent ni créer une telle routine, ni changer ses instructions ou son déclencheur.

L’agent a un accès complet à l’ordinateur et personne n’est là pour lui répondre. Il n’attend jamais d’autorisation ni de réponse : il retient l’option la plus raisonnable et le dit à la fin. Ne programmez que des instructions que vous laisseriez s’exécuter sans surveillance, sur un dépôt en qui vous avez confiance. Voir [Limiter ce que l’agent peut atteindre](/docs/code-runner#runner-limit-access).

Une exécution ne démarre que si l’ordinateur est allumé, avec l’application de bureau ouverte ou le runner actif. Sinon, elle indique **En attente de l’ordinateur** et démarre à son retour. Si plusieurs ont été manquées, seule la dernière s’exécute. Après 7 jours, ou aussitôt quand **Rattraper une exécution manquée** est désactivé, elle indique **Manquée : l’ordinateur était éteint**. **Lancer maintenant** demande que l’ordinateur soit en ligne.

Ouvrez une exécution dans l’historique de la routine pour lire sa conversation et la poursuivre. Vous seul pouvez l’ouvrir, et elle n’apparaît ni sur la page **Agents** ni dans l’assistant. Les autres membres voient quand la routine s’est exécutée et comment cela s’est terminé. Vous n’êtes prévenu que si une exécution échoue : pour avoir des nouvelles des autres, demandez à l’agent d’ouvrir une pull request ou de commenter un ticket.

## Gérer et vérifier les exécutions {#runs}

Ouvrez la routine pour consulter ses attentes, modifier ses instructions ou son déclencheur, la mettre en pause ou lire ses occurrences. Sur sa page, le propriétaire écrit l’instruction directement (elle est enregistrée au fil de la frappe et reste identique dans vos onglets et appareils ouverts, même quand Numo la réécrit), déplie **Déclencheur** pour le modifier, choisit le **Plafond de dépense** et passe de **Active** à **En pause** depuis le badge d’état en haut. La pause, la suppression ou une modification de configuration invalide les attentes. La réactivation écoute les futurs événements sans rejouer les anciennes arrivées. Une exécution manuelle peut lancer chaque type de routine sans attendre son événement et consomme également du budget.

Faites un clic droit sur une routine de la liste pour ouvrir sa dernière exécution sans la sélectionner d’abord ; **Ouvrir la dernière exécution** reste indisponible si la routine n’a jamais été exécutée. Le propriétaire du projet peut aussi choisir **Lancer maintenant**, **Mettre en pause** ou **Réactiver**, **Modifier** ou **Déplacer vers la corbeille** depuis le même menu. **Réactiver** est indisponible lorsque l’instance ne peut pas planifier de routines. Les autres membres ne voient que les entrées qui ne modifient pas la routine. Pour créer une routine, faites un clic droit sur **Routines** dans la barre latérale du projet et choisissez **Nouvelle routine** : la page s’ouvre sur le champ de saisie.

Maintenez Maj et cliquez sur des routines de la liste pour en sélectionner plusieurs ; un clic dans l’espace vide de la liste vide la sélection. **Actions** dans la barre flottante, ou Command+K sur macOS ou Ctrl+K ailleurs, lance maintenant les routines sélectionnées dont vous êtes propriétaire, les met en pause ou les réactive, ou les déplace vers la corbeille après confirmation ; les routines des projets qui ne vous appartiennent pas restent inchangées, et chaque exécution consomme de l’usage. **Demander à Numo** ouvre Numo avec toutes les routines sélectionnées dans son contexte.

Chaque occurrence utilise le budget IA du propriétaire, avec un plafond par défaut de 15 % du budget mensuel, qui inclut chaque appel à Numo de cette occurrence. Ouvrez sa conversation pour lire la source et le résultat. Une occurrence s’exécute sans vous et ne pose jamais de question : quand un choix ne revient pas à Numo, comme mettre à la corbeille ou fusionner, elle vous le laisse dans un message. Rédigez des consignes qui n’attendent pas votre réponse. Une occurrence planifiée ou lancée avec **Lancer maintenant** peut appeler vos [connexions MCP](/docs/numo#numo-mcp-connections) ; une occurrence déclenchée par un événement ou une nouvelle entrée de base ne le peut pas, car n’importe quelle action dans le projet peut la déclencher. Quand une étape ne peut pas être faite, par exemple parce qu’une connexion échoue, l’occurrence nomme les vérifications qu’elle n’a pas faites et vous laisse un message. Consultez les résultats enregistrés avant de modifier un plafond ou de réessayer. Lorsque la propriété est [transférée](/docs/projects#transfer-ownership), les routines de l’ancien propriétaire dans le projet sont mises en pause et ne peuvent plus démarrer de travail ; le nouveau propriétaire crée les routines qui doivent continuer.

Une occurrence qui se termine normalement ne vous prévient pas. Lorsqu’elle trouve un point qui demande votre action, Numo vous laisse un [message](/docs/notifications-and-inbox#notifications-and-inbox) qui ouvre l’élément concerné. Chaque occurrence lit ce qu’ont trouvé les cinq occurrences précédentes de la routine et les messages qu’elles vous ont laissés : un même constat ne vous parvient qu’une fois, puis seulement s’il change. Vous êtes prévenu automatiquement lorsqu’une occurrence échoue, est arrêtée ou épuise son budget, et lorsqu’une occurrence planifiée ou déclenchée par un événement ne peut pas démarrer. L’interrupteur **Routines** de vos [paramètres de notification](/docs/notifications-and-inbox#notification-preferences) règle ces notifications, et **Messages de Numo** règle les messages.

Une occurrence programmée ne démarre que pendant que le planificateur de l’instance tourne. Si l’instance était arrêtée à l’heure prévue, ou si l’ordinateur d’une instance locale était en veille, l’occurrence s’exécute une fois au retour de l’instance, et son exécution indique **Exécutée en retard : l’instance ne tournait pas à l’heure prévue**. Plusieurs occurrences manquées donnent une seule exécution en retard, pas une chacune. Sur une instance qui tourne sur votre propre ordinateur, les champs de cadence d’une routine le rappellent.

Les automatisations de projet des versions précédentes ne s’exécutent plus et ne sont pas converties en routines. Lisez le [guide de transition](/docs/automation-settings) pour recréer un workflow sous forme de routine.

Ce plafond s’applique lorsqu’un budget mensuel inclus est disponible ; un mode sans plafond utilisant une clé personnelle ne reçoit pas de budget mensuel artificiel. Une instance auto-hébergée n’a pas de budget inclus : ses routines n’affichent pas de **Plafond de dépense**.
