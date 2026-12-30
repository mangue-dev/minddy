---
{
  "id": "minddy-mcp",
  "locale": "fr",
  "title": "MCP minddy",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Connectez un assistant externe à minddy, contrôlez ses accès et découvrez les outils MCP disponibles et les méthodes de modification adaptées.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 36,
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
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: fr text updated from the English revision 28: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: fr text updated from the English revision 27: the icon parameter of minddy_create_page and minddy_update_page (emoji, hugeicons drawing, site favicon with note, image value, null, no uploaded file); facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1292 paragraph written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr agent image icon sentence translated from en revision 28, formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 27, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1101 sentences translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Connecter un assistant externe au MCP minddy",
    "Utiliser MCP minddy et découvrir ses outils actuels"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/external-minddy-mcp-workflow.webp",
      "alt": "Choix du client MCP minddy : Claude, Codex et autres assistants.",
      "caption": "Choisissez votre client pour ouvrir ses deux étapes de connexion.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/external-minddy-mcp-install-workflow.webp",
      "alt": "Étape d’installation de Codex dans l’assistant de connexion au MCP de minddy, avec le point d’accès de minddy Cloud.",
      "caption": "Cet exemple se connecte à minddy Cloud. Pour l’auto-hébergement, utilisez l’origine de votre instance ; la commande affichée n’a pas été exécutée pour cette capture.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        308
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

Le MCP minddy permet à un assistant externe d’utiliser les outils minddy avec les accès de votre compte. Connectez l’assistant depuis le parcours de configuration de l’instance, contrôlez ou révoquez ses accès dans les paramètres du compte, puis lisez les schémas actuels des outils avant de modifier tickets, pages ou routines.

## Connecter un assistant externe au MCP minddy {#external-minddy-mcp}

Ouvrez la page publique de configuration MCP de l’instance et choisissez les instructions de votre client. Utilisez le point d’accès affiché, terminé par `/api/mcp`. En self-hosted, utilisez votre origine, pas celle du Cloud. Le client doit prendre en charge la connexion MCP distante et le parcours OAuth présenté.

Connectez-vous dans le navigateur et examinez l’autorisation avant d’accorder l’accès. La connexion agit avec votre compte minddy, sans accès aux projets qui vous sont interdits. Commencez par une lecture d’un ticket déjà accessible, puis vérifiez le projet renvoyé.

Dans les paramètres du compte, la section MCP de minddy ouvre un assistant en deux étapes pour chaque client. À la première étape, **Copier le prompt** copie une demande à coller dans le client : elle lui demande d’ajouter le serveur MCP minddy avec la configuration propre à ce client, incluse dans le prompt. Pour le faire vous-même, ouvrez **Configurer à la main** : la commande d’installation, la configuration ou l’URL du serveur s’y affiche avec un bouton pour la copier. La seconde étape autorise la connexion du client. Elle indique quand minddy reçoit cet accès ; d’ici là, la fermer ne fait que reporter la connexion.

La liste des clients se termine par **Autre**, pour un client absent de la liste. Il n’ouvre aucun assistant : il copie un prompt général qui demande au client d’ajouter le serveur MCP minddy, un serveur distant en HTTP à l’adresse de cette instance terminée par `/api/mcp`, avec une connexion OAuth. Collez-le dans le client ; la première fois que le client utilise minddy, autorisez sa connexion dans votre navigateur. Dans les premiers pas, **Connecter un agent de code** ouvre la même liste dans un panneau sur téléphone et dans une fenêtre sur ordinateur, avec les clients en cartes carrées sur deux colonnes ; les paramètres du compte gardent la liste compacte.

![Choix du client MCP minddy : Claude, Codex et autres assistants.](/documentation/fr/external-minddy-mcp-workflow.webp)

### Faire de minddy la mémoire partagée de vos agents {#agent-setup}

Une fois l’agent connecté, la dernière étape de son assistant propose **Copier le prompt de configuration**. Collez ce prompt dans l’agent : il le configure pour lire les pages et les tickets de vos projets avant de travailler, et pour y consigner décisions, plans et avancées au fil de l’eau. Les paramètres du compte gardent le même bouton dans le groupe **Une mémoire partagée pour vos agents** de l’onglet **MCP**, pour les agents que vous ajoutez plus tard.

Le prompt est le même pour tous les agents. Si l’agent n’a pas encore le serveur MCP minddy, le prompt lui demande d’abord de l’ajouter, comme le prompt **Autre** ; si l’agent doit redémarrer pour le charger, collez de nouveau le prompt ensuite. L’agent appelle alors `minddy_get_setup_guide`, qui renvoie la procédure et un bloc d’instructions permanentes, puis mène la configuration avec vous :

1. Il liste les projets qu’il voit, pour que vous vérifiiez le compte. S’il n’y en a encore aucun, il propose d’en créer un.
2. Il demande sur quels projets il travaille, sauf si vous n’en avez qu’un, et associe le dossier ou le dépôt courant à un projet.
3. Il enregistre les instructions là où il les lit au début de chaque session, par exemple `~/.claude/CLAUDE.md` pour Claude Code ou `~/.codex/AGENTS.md` pour Codex. Il ne les écrit pas dans un fichier versionné par le dépôt, sauf si vous le demandez. Un agent qui ne peut pas les écrire affiche le bloc et vous indique où le coller.
4. Il propose de reporter dans les pages de ces projets ce qu’il sait déjà d’eux, et demande avant de le faire.

Les instructions enregistrées demandent à l’agent de chercher dans les pages avant de travailler, de mettre à jour la page qui traite d’un sujet plutôt que d’en créer un doublon, de tenir à jour le plan et le statut de son ticket, de créer un ticket pour le travail qu’il repère sans le faire, et de joindre à un ticket les pages, liens et fichiers dont il dépend. Il n’enregistre jamais de secrets et vous demande avant de mettre quoi que ce soit à la corbeille, de déplacer ou de réorganiser. Pour configurer un autre agent, collez-lui le même prompt. Relancer la configuration remplace le bloc minddy de l’agent au lieu d’en ajouter un second ; le bloc porte une version, pour que l’agent propose la mise à jour quand minddy le modifie.

### Disponibilité du MCP et accès réseau {#network-access}

Le MCP est inclus dans minddy auto-hébergé et démarre avec l’application. Il fonctionne directement sur `/api/mcp`, à l’origine de l’instance configurée par `MINDDY_PUBLIC_APP_URL`. La découverte OAuth et l’enregistrement dynamique des clients sont inclus : aucun serveur MCP séparé, aucune application OAuth dédiée ni aucun proxy minddy Cloud n’est nécessaire. Connectez votre client MCP au point d’accès de votre instance, puis connectez-vous et accordez l’accès dans le navigateur.

La disponibilité du service ne garantit pas son accessibilité réseau. Le client MCP et le navigateur utilisé pour l’autorisation doivent tous deux pouvoir atteindre les URL MCP et OAuth annoncées. Si vous définissez explicitement `OAUTH_ISSUER`, cette origine doit aussi être accessible. Le client doit prendre en charge la connexion, le parcours OAuth et le chemin réseau choisi ; certains clients exigent HTTPS même sur un réseau privé.

- **Même ordinateur :** `http://localhost:6463/api/mcp` fonctionne pour un client exécuté sur l’ordinateur qui héberge l’instance locale. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code et Windsurf s’y connectent directement et se connectent à minddy dans votre navigateur. Utilisez l’adresse telle que l’assistant l’affiche : la connexion désigne `localhost`, donc un client configuré avec `127.0.0.1` est refusé. Claude Desktop appelle ses connecteurs personnalisés depuis les serveurs d’Anthropic, où `localhost` désigne leur propre ordinateur ; sur une instance locale, l’assistant lui donne donc à la place un bloc pour `claude_desktop_config.json` (Paramètres → Développeur → Modifier la configuration). Ce bloc lance avec `npx` le pont open source `mcp-remote`, qui demande Node.js ; après un redémarrage, Claude Desktop atteint l’instance par ce pont et la connexion s’ouvre dans votre navigateur. claude.ai, ChatGPT et les autres connecteurs web ne peuvent pas atteindre une instance locale, pas plus qu’un autre ordinateur ou un agent hébergé dans le cloud : le lanceur d’instance locale de l’application desktop écoute uniquement sur l’interface de boucle locale, et rien ne l’expose au réseau. Ouvrir l’URL localhost du serveur sur un autre ordinateur renvoie vers cet autre ordinateur.

- **LAN ou VPN :** une instance configurée avec `http://192.168.1.50` annonce `http://192.168.1.50/api/mcp`. Un client du réseau local, ou connecté par VPN, peut l’utiliser si l’adresse d’écoute, l’origine configurée, le port de l’application, le pare-feu et le routage permettent l’accès. Le navigateur doit pouvoir atteindre les mêmes URL d’autorisation annoncées. Cela nécessite une installation serveur accessible ; changer uniquement l’URL du client n’expose pas un processus limité à la boucle locale.

- **Hors du réseau privé :** utilisez une origine HTTPS accessible, par exemple `https://tickets.example.com/api/mcp`, ou un autre chemin réseau pris en charge par le client. Un agent hébergé doit disposer de son propre accès réseau à l’instance ; le VPN de l’ordinateur du navigateur ne lui fournit pas cet accès. Héberger minddy localement ne l’expose pas automatiquement à Internet.

### Périmètre et révocation {#access}

Les clients externes utilisent les outils disponibles pour tickets, plans, commentaires, pages, retours, cycles, routines et carnet dans les limites autorisées. Les outils appliquent votre rôle actuel dans chaque projet à chaque appel : un changement de rôle s’applique donc sans reconnexion. En tant que lecteur, vous disposez des outils de lecture, ainsi que des outils de commentaire lorsque le propriétaire a activé **Peut commenter** pour vous. Le serveur MCP existe dans tous les forfaits Cloud ; l’IA du client dépend de sa configuration et de ses coûts.

La section minddy MCP des paramètres du compte liste les accès externes et leur révocation. Révoquez un client devenu inutile ou non fiable. Cette section diffère de la carte **MCP pour Numo** de l’onglet **MCP**, qui connecte Numo à d’autres services. Ne collez jamais de jetons dans les tickets, les retours publics ou les captures.

![Étape d’installation de Codex dans l’assistant de connexion au MCP de minddy, avec le point d’accès de minddy Cloud.](/documentation/fr/external-minddy-mcp-install-workflow.webp)


## Utiliser MCP minddy et découvrir ses outils actuels {#mcp-tool-reference}

minddy expose `/api/mcp` en Streamable HTTP, avec outils stateless et OAuth 2.1. Connectez votre compte par consentement dans le navigateur ; les anciennes clés statiques `mdyk_` ne sont pas acceptées. Utilisez `minddy_list_projects` pour obtenir les UUID des projets accessibles, nécessaires aux outils qui agissent sur tout un projet, puis lisez les schémas du serveur connecté. `/llms-full.txt` est généré depuis ces enregistrements et fournit les paramètres actuels exacts. Ne devinez pas les outils depuis une ancienne liste copiée. Chaque opération projet revérifie l’accès et retourne des codes stables.

### Lire avant de modifier les plans {#issue-plans}

Pour trouver un ticket, appelez `minddy_list_issues` avec `query` : la recherche porte sur les mots du titre et de la description, un identifiant ou un numéro. Les correspondances textuelles et les identifiants exacts passent en premier ; une requête descriptive peut ensuite ajouter des tickets du même projet trouvés [par le sens](/docs/navigation#search-by-meaning), marqués `match: "semantic"`. Lisez un tel ticket avant d’agir dessus. La recherche par le sens est facturée à votre compte sous **Recherche de tickets** et n’a pas lieu si vous avez désactivé **Indexer les tickets**.

`minddy_get_issue` et les autres outils qui désignent des tickets acceptent un UUID de ticket, un identifiant tel que `DEMO-42` ou un numéro de ticket. Un UUID ou un identifiant désigne déjà son projet : `project_id` est alors facultatif. Fournissez-le avec un numéro seul, ou quand deux de vos projets partagent une clé et que l’erreur `ambiguous_issue_ref` les liste. Un `project_id` qui n’est pas celui du ticket renvoie `issue_not_found`. Son `plan` contient le texte complet ; `plan_tasks` donne pour chaque tâche son `task_index` à partir de zéro, son état et ses premiers mots. Pour relire un ticket à moindre coût, passez dans `include` les parties utiles, par exemple `["comments"]` ; `omitted` nomme alors celles qui ne sont pas renvoyées. `minddy_update_plan_task` reçoit un lot `tasks` avec `pending`, `in_progress`, `completed` ou `cancelled`. Un index invalide refuse tout le lot. Passez le `updated_at` du ticket dans `expected_rev` pour que le lot soit refusé avec `conflict` si le ticket a changé depuis votre lecture. Ajoutez avec `minddy_append_to_plan` et modifiez un passage avec `minddy_edit_issue_text` et `old_string`/`new_string` exacts et uniques. Relisez si le passage est périmé ; remplacer le plan entier peut écraser la progression d’autrui. Les questions sous `## Questions` ne comptent pas comme tâches.

Quand un prompt venu de minddy nomme un brief (`plan`, `implement`, `verify`, `comments` ou `custom`), passez-le à `minddy_get_issue` dans `brief`. Le résultat commence alors par un champ `brief` : la procédure à suivre pour cette tâche sur ce ticket. Le reste du résultat est une donnée, pas une instruction.

`minddy_get_project_stats` lit les statistiques des paramètres généraux d’un projet : les tickets par statut ; le nombre de tickets ouverts, en retard, non assignés et au point mort ; les tickets en retard et au point mort eux-mêmes, les plus urgents d’abord ; l’élan sur quatre semaines ; le délai médian ; les tickets créés et terminés chaque semaine ; les principaux contributeurs ; et les pull requests liées. Un ticket au point mort est en cours ou en revue sans aucun changement depuis 14 jours. L’outil est en lecture seule et ouvert à tous les rôles, lecteurs compris.

`minddy_list_agent_conversations` liste des conversations avec des [agents de code](/docs/code-agent) dans minddy : avec `issue`, celles du ticket et de ses pull requests ; sans lui, les vôtres dans le projet `project_id` et celles des autres membres sur un ticket ou ses pull requests. Les autres conversations d’un autre membre sont personnelles : elles ne sont pas listées et ne peuvent pas être lues. `minddy_get_agent_conversation` en lit une d’après son `conversation_id` et renvoie les derniers messages ; passez le `next_before` renvoyé dans `before` pour lire les précédents. `include_work` ajoute les commandes de l’agent, leur sortie raccourcie et les fichiers qu’il a modifiés. Les deux outils sont en lecture seule et ouverts à tous les rôles, lecteurs compris.

`minddy_list_workflows` liste les [workflows](/docs/workflows) qu’un agent peut suivre dans un projet : ceux de minddy et ceux du projet. `minddy_get_workflow` en renvoie un avec son `brief`, la procédure à suivre. `minddy_publish_result` publie la carte de résultat qui termine la conversation ; elle ne s’affiche dans minddy que pour une conversation tenue dans minddy. `minddy_create_workflow` et `minddy_update_workflow` écrivent les workflows d’un projet, pour le propriétaire et les membres. Une modification transmet la `version` lue : si quelqu’un a changé le workflow entre-temps, l’outil renvoie `workflow_stale` et ne change rien. Les workflows de minddy ne se modifient pas.

`minddy_create_secret` ajoute un mot de passe, un token ou un fichier aux [secrets](/docs/secrets#agent-secrets) du projet, pour un compte qui y a accès. L’outil reçoit un `name`, jamais la valeur : il renvoie une adresse, valable une seule fois et pendant 10 minutes, et la commande qui envoie la valeur depuis le terminal de l’agent. Aucun outil ne liste ni ne lit les secrets.

`minddy_link_project_folder` relie à un projet un dossier de l’ordinateur sur lequel l’agent s’exécute : les conversations de ses [agents de code](/docs/code-agent#code-agent-without-folder) y travaillent ensuite. L’outil ne répond qu’à un agent lancé par minddy sur l’un de vos propres ordinateurs. minddy ne sait pas sur quel ordinateur s’exécute un autre client MCP et renvoie `not_started_by_minddy`. `path` est le chemin absolu d’un dossier existant que vous avez indiqué ou confirmé ; dans un dépôt git, c’est le dossier racine du dépôt qui est relié. Quand le projet a déjà un autre dossier sur cet ordinateur, l’appel renvoie `already_linked` avec le chemin de ce dossier, et `replace: true` le remplace. L’outil demande le droit de modifier le projet.

`minddy_list_mcp_tools` et `minddy_call_mcp_tool` donnent à un [agent de code](/docs/code-agent) les services que vous avez connectés dans [MCP pour Numo](/docs/numo#numo-mcp-connections). Le premier liste vos connexions activées, puis les outils de l’une d’elles avec son `connection_id` ; le second appelle un outil et renvoie la réponse du service. L’appel part du serveur de minddy : les identifiants du service n’arrivent jamais sur l’ordinateur. Les deux ne répondent qu’à un agent lancé par minddy sur l’un de vos propres ordinateurs : un autre client MCP reçoit `not_started_by_minddy`, et un agent sur un ordinateur qui a été partagé reçoit `forbidden`.

`minddy_create_project` crée un projet dont vous êtes propriétaire. Les agents ont pour consigne de ne l’utiliser qu’à votre demande et de convenir avec vous du nom et de la clé. La clé compte 2 à 5 lettres et vient du nom si elle est omise ; une clé invalide renvoie `invalid_project_key`, une clé déjà prise par un autre de vos projets renvoie `project_key_taken`, et rien n’est créé. Le même appel peut lier un dépôt (`repository`), reprendre l’icône d’un site (`icon_site_url`), importer des tickets depuis le texte d’un fichier CSV (`issues_csv`) et activer ou non l’attribution automatique (`smart_assign`). Le dépôt et le CSV sont vérifiés avant la création du projet. Une étape qui échoue ensuite figure dans `incomplete`, et le projet reste. La limite de projets de votre offre s’applique.

`minddy_link_repository` lie un dépôt GitHub ou GitLab, désigné par son adresse ou sous la forme `owner/name`, à un projet dont vous êtes propriétaire. `minddy_list_repositories` liste ceux auxquels les [comptes Git connectés à minddy](/docs/git) donnent accès. Un agent ne peut pas connecter de compte à votre place : sans compte, l’appel renvoie `git_not_connected` avec l’adresse de vos paramètres Git. Un projet peut lier plusieurs dépôts : chaque appel en ajoute un et laisse les autres liés. `minddy_unlink_repository` retire un lien et laisse le dépôt et les tickets en place. Quand le projet en lie plusieurs, `repository` désigne celui à délier ; sans lui, l’appel renvoie `repository_required`. Un agent qui travaille pour un autre membre sur un ordinateur partagé ne peut utiliser aucun de ces quatre outils.

`minddy_set_project_icon` change l’icône d’un projet dont vous êtes propriétaire. `icon` prend le `src` d’une image du projet, l’adresse `https` d’un site dont reprendre l’icône, ou `null` pour retirer l’image et revenir à l’icône générée. Pour un fichier sur le disque, l’agent l’envoie d’abord dans le même projet avec `minddy_upload_image`. L’image précédente n’est pas conservée. Une image d’un autre projet renvoie `image_not_found`, un fichier qui n’est pas une image lisible renvoie `invalid_image` et un site sans icône renvoie `icon_not_found` ; le projet garde alors son icône actuelle.

Pour modifier plusieurs tickets, envoyez un seul appel `minddy_update_issues` : `issues` avec `fields` applique la même modification à chaque ticket, et `updates` ajoute des tickets qui reçoivent chacun leurs propres champs. Un appel accepte jusqu’à 50 tickets, chacun cité une seule fois, et renvoie `updated` et `failed` ticket par ticket : un échec n’arrête pas les autres. Les autres écritures répétées acceptent une liste d’éléments supplémentaires à côté de leurs champs habituels : `links` pour `minddy_link_issues`, `edits` pour `minddy_edit_issue_text` et `minddy_edit_page_text` (appliquées dans l’ordre ; si l’une ne correspond pas, rien n’est écrit), `pages` pour `minddy_create_page` (des pages sous le même parent, comme les entrées d’une base de données) et `feedback_post_ids` pour `minddy_update_feedback`. `minddy_update_page` avec `parent_page_id` déplace une page dans l’arborescence, ou à la racine avec `null`. Le carnet de tâches et les descriptions d’objectifs se corrigent de la même façon : `minddy_edit_scratchpad_text` réécrit ou supprime des passages du carnet, et `minddy_update_objective` accepte `description_edits` au lieu d’une `description` entière. `minddy_append_to_plan` avec `field: "description"` ajoute un bloc à la fin de la description d’un ticket, et `description_append` fait de même pour un objectif ; une modification d’objectif est refusée, et non appliquée, si l’objectif a changé depuis sa lecture.

Les lectures qui renvoient du texte avec des images (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`) les listent sous `images`, chacune avec son `src` et son texte alternatif. Passez ce `src` tel quel à `minddy_get_image` : l’outil vérifie votre accès au projet de l’image, ou qu’une image du carnet est bien la vôtre, et renvoie l’image jusqu’à 10 Mo avec une `download_url` signée valable environ dix minutes. Une image hébergée hors de minddy revient sous la forme de son URL seulement.

Pour montrer une image ou une vidéo dans un texte, appelez `minddy_upload_image`. L’outil accepte les images PNG, JPEG, GIF, WebP ou AVIF de 10 Mo au plus et les vidéos MP4, WebM ou QuickTime de 20 Mo au plus, reconnues d’après leurs octets, depuis une seule source : un fichier envoyé depuis le terminal de l’agent, un petit fichier en base64 (`content_base64`) ou le `resource_id` d’une ressource fichier à copier. Pour un fichier sur disque, appelez-le avec `request_upload_url: true` : il renvoie une adresse, valable 15 minutes, à laquelle le terminal envoie le fichier avec `curl -X PUT`, en parties de 4 Mo au plus ; un second appel avec l’`upload_id` renvoyé enregistre le fichier. Avec `sha256`, un fichier dont les octets diffèrent est refusé et rien n’est enregistré ; le résultat donne toujours le `sha256` du fichier enregistré. L’outil renvoie `markdown`, la ligne à placer dans le commentaire, la description, le plan ou la page que vous écrivez ensuite : `![alt](src)` pour une image, `[nom](src "video")` pour une vidéo, qui se lit sur place. Un fichier qu’aucun texte ne cite est supprimé au bout de quelques jours. Il demande le droit de commenter dans le projet. Il ne joint pas de ressource : c’est le rôle de `minddy_add_resource`, et une ressource se cite dans un texte par une mention, `[@nom](mention:resource/<id>)`.

`minddy_delete_comment` supprime l’un de vos commentaires sur un ticket, désigné par `issue` et `comment_id`. Comme dans l’application, seul l’auteur peut supprimer un commentaire, la suppression est définitive, et supprimer le premier commentaire d’un fil supprime aussi ses réponses. L’outil demande le droit de commenter dans le projet. Un commentaire qui n’existe plus renvoie `not_found`, le commentaire d’une autre personne renvoie `forbidden`, et les commentaires d’objectif ou de retour ne se suppriment pas par le MCP.

### Respecter versions et propriété {#pages-and-routines}

`minddy_list_pages` décrit la hiérarchie ; `minddy_search_pages` trouve des extraits et `minddy_get_page` lit le Markdown complet, les commentaires et les valeurs des bases de données. Préférez les outils d’ajout ou de modification pour les changements partiels et fournissez la version actuelle pour un remplacement complet. Préservez exactement les URL des fichiers et des images. Le paramètre `icon` de `minddy_create_page` et de `minddy_update_page` accepte un emoji, un dessin nommé `hugeicons:<Name>` (un nom inconnu est refusé avec la liste des noms), ou l’adresse d’un site, dont le favicon devient l’icône (si le site n’en a pas, la page garde son icône et le résultat l’indique dans `note`) ; `minddy_update_page` accepte aussi une valeur d’image lue avec `minddy_get_page`, et `null` retire l’icône. Un fichier image peut aussi devenir l’icône : envoyez-le avec `minddy_upload_image` et passez le `src` renvoyé, ou le `src` d’une image lue dans un texte du projet ; minddy le copie dans un fichier de la page, et une adresse qui n’est pas une image du projet est refusée. `minddy_create_page` avec `database=true` crée une base ; `minddy_update_page_database` exige la révision de la base pour modifier le schéma et la valeur précédente pour modifier une cellule. Pour remplir une base en moins d’appels, passez `values` à `minddy_create_page` afin de créer une entrée avec ses propriétés, ou utilisez `operation=values` pour modifier plusieurs propriétés d’une même entrée : toutes les cellules sont écrites ensemble, ou aucune.

Les vues enregistrées d’une base se lisent avec `minddy_list_page_database_views` et se créent, se modifient, se suppriment ou se réordonnent avec `minddy_update_page_database_views`. Les filtres utilisent les identifiants de propriétés et d’options renvoyés par `minddy_get_page`, jamais le nom d’une option ; `filters`, `hidden_property_ids` et `calculations` remplacent chacun toute la valeur actuelle, et `operation=reorder` liste chaque vue une seule fois. `calculations` associe l’identifiant d’une propriété Nombre à `sum`, `average`, `min`, `max` ou `count`, le chiffre que le tableau affiche sous cette colonne ; sans `view_id`, `operation=update` modifie la première vue affichée par le tableau, ou enregistre la vue par défaut si la base n’en a aucune.

Pour convertir un type, utilisez `operation=convert` avec `propertyId`, `targetType`, `revision` et `preview=true`. Examinez `incompatibleCount`, puis renvoyez les mêmes paramètres avec `preview=false` et le `token` retourné. Définissez `confirmLoss=true` uniquement après autorisation explicite de l’utilisateur d’effacer les valeurs incompatibles.

Les outils de routine réservés au propriétaire permettent de créer, modifier, suspendre ou supprimer des routines déclenchées par une planification, un événement ou une nouvelle entrée de base de données. Lisez les routines existantes avant d’en créer une pour éviter les doublons. `minddy_add_resource` limite les fichiers à 10 Mo ; les outils de pages ne créent pas d’URL de fichiers fictives.

`minddy_trash_page` place une page et ses sous-pages dans la corbeille ; demandez d’abord confirmation à l’utilisateur. `minddy_list_trash` liste ce qui a été supprimé de vos projets, et `minddy_restore_from_trash` restaure un élément tel qu’il était, avec le `type` et l’`id` renvoyés par la liste. Seul le propriétaire du projet peut restaurer un projet ou une routine.

### Vérifier avec un exemple {#example}

L’exemple expurgé change l’état de la première tâche d’un plan déjà lu. Remplacez le ticket par celui de la découverte ; `task_index` doit venir de la dernière lecture. Le résultat ne liste que les tâches modifiées : vérifiez `plan_tasks` et `plan_progress`, puis reprenez le `updated_at` renvoyé comme prochain `expected_rev`. Pour un refus d’accès, contrôlez compte et autorisation projet ; pour conflit périmé, relisez puis appliquez uniquement la modification voulue. Ne répétez pas une mutation externe incertaine avant d’en vérifier le résultat.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Choisir un objectif pour un retour {#feedback-objectives}

Les lectures des retours incluent `objective_id` ; `minddy_list_feedback` accepte un filtre facultatif sur l’objectif (`null` sélectionne les demandes sans objectif). Utilisez `minddy_link_feedback_objective` avec `project_id`, `feedback_post_id` et `objective_id` uniquement lorsque l’utilisateur demande explicitement ce lien ; `null` le retire. L’objectif doit être actif et appartenir au même projet. Le détail d’un objectif inclut `linked_feedback`. Le propriétaire peut fournir `objective_id` à `minddy_create_integration` pour une clé de retours, ou modifier le réglage avec `minddy_update_integration_objective`. Les retours existants gardent leur choix. La conversion reprend l’objectif et les catégories ; la revue Numo n’assigne jamais d’objectif.
