---
{
  "id": "install-locally",
  "locale": "fr",
  "title": "Instances locales",
  "summary": "Installez une instance locale privée depuis l’application desktop, ou ouvrez un clone préparé, avec Node.js 24.22.3 ou une version 24.x ultérieure, pnpm 10.28.0, Git, la CLI Supabase et un daemon Docker actif.",
  "topic": "Exploiter une instance",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 17,
  "sourceRevision": 17,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-12",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts"
    ]
  },
  "review": {
    "revision": 17,
    "fact": "agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept)",
    "language": "agent:claude-code (fr MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-12"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Lancer une instance locale depuis l’application desktop"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/fr/install-locally-flow.svg",
      "alt": "Schéma: L’app desktop sélectionne le clone. Application locale : port 6463. Supabase minimal et données durables. Quitter arrête app et backend.",
      "caption": "L’application desktop gère le démarrage et l’arrêt des services locaux, tout en conservant leurs données.",
      "revision": 17,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "L’app desktop sélectionne le clone"
          },
          {
            "title": "Application locale : port 6463"
          },
          {
            "title": "Supabase minimal et données durables"
          },
          {
            "title": "Quitter arrête app et backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/fr/install-locally-wizard.webp",
      "alt": "Assistant public d’installation avec le profil sur cet ordinateur sélectionné.",
      "caption": "Choisissez l’installation personnelle lorsque l’application de bureau doit gérer les services locaux.",
      "revision": 17,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        944,
        706
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## Installer minddy sur cet ordinateur {#install-locally}

Une instance locale fait tourner minddy avec un Supabase minimal dans Docker sur un seul ordinateur, pour une évaluation ou un usage personnel. Ses données restent sur cet ordinateur, et l’application desktop démarre et arrête ses services. Elle utilise Git, Node.js 24.22.3 ou une version 24.x ultérieure, `pnpm` 10.28.0, la CLI Supabase et un daemon Docker actif. L’application desktop installe ceux qui manquent ; un clone que vous préparez vous-même en a besoin au préalable. Prévoyez au moins 4 Go de RAM libre, deux cœurs CPU et 10 Go de SSD libre ; 8 Go, quatre cœurs et 20 Go sont recommandés. Installez d’abord l’application desktop signée depuis la page de téléchargement. Windows passe par Microsoft Store ; macOS et Linux disposent de leurs téléchargements.

L’application desktop intègre un installeur qui exécute toute la procédure pour vous :

1. Ouvrez l’application desktop. Elle démarre sur minddy Cloud : le premier lancement ouvre son écran **Connexion ou inscription**. Cliquez sur **Auto-héberger minddy**, en bas de cet écran. Une fois connecté, ouvrez le même écran avec **Connect to a Server…** dans le menu natif minddy (ce menu natif est en anglais ; sous Windows et Linux, appuyez sur Alt pour afficher la barre de menus), ou avec **Paramètres du compte** → **Préférences** → **Application de bureau** → **Serveur connecté** → **Changer…**.
2. Dans **Auto-héberger minddy**, choisissez **Installer sur cet ordinateur**.
3. Sous **Prérequis**, l’application vérifie Git, Node.js 24, pnpm, la CLI Supabase et Docker. Un outil manquant affiche **Introuvable ; sera installé**, et un Node.js plus ancien **Version … trouvée ; Node.js 24 sera installé pour minddy**. Un Docker installé mais arrêté affiche **Installé mais arrêté ; sera démarré**. Vous n’avez rien à installer au préalable : **Installer** s’en charge. **Vérifier à nouveau** relance la vérification.
4. Vérifiez le **Dossier d’installation**. Par défaut, il s’agit d’un dossier `minddy` dans votre dossier personnel ; **Choisir…** permet d’en sélectionner un autre. Si le dossier choisi contient déjà d’autres fichiers, l’application installe minddy dans un dossier `minddy` à l’intérieur.
5. Cliquez sur **Installer**. L’application ne demande aucun e-mail : une note indique que minddy crée votre compte sur cet ordinateur et vous connecte tout seul.
6. Gardez la fenêtre ouverte pendant les étapes. Les outils manquants passent en premier, chacun dans sa propre étape : **Installer Git**, **Installer Node.js 24**, **Installer pnpm**, **Installer Supabase CLI**, puis **Installer Docker** ou **Démarrer Docker**. **Télécharger minddy**, suivi du numéro de version, effectue un `git clone` superficiel de la version qu’utilise aussi le guide public d’installation. **Installer les dépendances** exécute `pnpm install --frozen-lockfile`, **Configurer l’instance** fait de votre compte local l’administrateur de l’instance, **Préparer Supabase et compiler l’app** exécute `pnpm self-host:local -- --no-open --prepare-only`, **Démarrer minddy** lance le runtime local, et **Créer votre compte local** crée votre compte sur l’instance. La première installation peut prendre plusieurs minutes, le temps que Docker télécharge les images Supabase et que l’application soit compilée.
7. Une fois minddy démarré, l’application l’ouvre avec votre compte local déjà connecté.

Le compte local est un compte ordinaire, nommé d’après votre compte utilisateur de l’ordinateur, avec l’adresse `owner@local.minddy.app`. Il administre l’instance, et les paramètres comme la propriété des projets fonctionnent normalement. L’application génère son mot de passe et le conserve chiffré dans le trousseau du système : vous ne le saisissez jamais, et la page ne reçoit qu’une session. Chaque fois que la fenêtre affiche cette instance, l’application connecte le compte d’elle-même derrière un bref écran **Ouverture de votre minddy…**. Si vous réinstallez dans un dossier dont les données Supabase ont été conservées, l’application retrouve le même compte et lui attribue un nouveau mot de passe ; vos données restent en place. Seule une instance installée par l’application fonctionne ainsi : un dossier ouvert avec **Utiliser une installation existante** › **Sur cet ordinateur** garde ses propres comptes et la connexion habituelle, et les serveurs distants utilisent toujours la connexion habituelle. L’app écrit aussi `MINDDY_CONFIG_OVERRIDES=1` dans le fichier `.env.local` du dossier : l’onglet **Instance** de l’administration modifie ainsi les variables de l’instance. Voir [modifier les variables de l’instance](/docs/instance-administration#instance-variables).

L’app y écrit aussi `MINDDY_LOCAL_OWNER_ADMIN=1` : le compte local ouvre ainsi l’administration sans double authentification, et une instance installée par une version antérieure de l’app reçoit cette valeur à son prochain démarrage. Voir [la console d’administration](/docs/instance-administration#instance-administration). Pour vous connecter à cette instance depuis un navigateur du même ordinateur, donnez un mot de passe au compte avec **Définir mon mot de passe** dans vos paramètres de sécurité ; l’app se connecte ensuite avec ce mot de passe.

Node.js, pnpm et la CLI Supabase s’installent sans droits d’administrateur dans un dossier `toolchain`, situé dans le dossier des données utilisateur de l’application. Node.js provient de l’archive officielle de nodejs.org, vérifiée avec les sommes de contrôle SHA-256 publiées ; pnpm 10.28.0 et la CLI Supabase 2.115.0 s’installent avec npm. Ce Node.js ne remplace pas celui déjà présent sur le système : l’application le place en tête du `PATH` uniquement pour son installeur et son runtime local.

Git et Docker passent par la confirmation de votre système. Sur macOS, confirmez les outils de développement en ligne de commande dans la fenêtre d’Apple pour obtenir Git. Sur Windows, l’application ajoute MinGit, la version portable de Git for Windows, au même dossier après avoir vérifié son empreinte. Sur macOS et Windows, l’application télécharge Docker Desktop, vérifie qu’il est signé par Docker Inc, l’installe puis l’ouvre. macOS peut demander un mot de passe administrateur ; Windows demande l’autorisation par le Contrôle de compte d’utilisateur et affiche l’installeur de Docker. Acceptez ensuite la licence et les demandes d’autorisation de Docker Desktop. Sur Linux, une seule demande de mot de passe système installe Git avec le gestionnaire de paquets de votre distribution et Docker Engine avec le script officiel `get.docker.com` de Docker, démarre le service Docker et vous ajoute au groupe `docker`. Déconnectez-vous puis reconnectez-vous pour que votre compte puisse utiliser Docker, puis cliquez sur **Réessayer**.

L’application mémorise ensuite le dossier et gère le démarrage comme l’arrêt des services locaux, comme décrit dans [Utiliser un clone préparé](#launch). Comme une installation manuelle, la nouvelle instance chiffre le contenu de l’espace de travail par défaut. L’application garde une copie de la clé racine de l’instance dans le trousseau du système et la réutilise si vous réinstallez sur des données Supabase conservées : le contenu chiffré auparavant reste lisible. Une instance installée avec une version antérieure de l’application a pu démarrer sans chiffrement : l’application l’active au démarrage suivant, chiffre le contenu existant en arrière-plan pendant que vous travaillez, puis affiche une notification une fois l’opération terminée. Consultez le [chiffrement de l’espace de travail](/fr/documentation/workspace-encryption#workspace-encryption).

![Schéma: L’app desktop sélectionne le clone. Application locale : port 6463. Supabase minimal et données durables. Quitter arrête app et backend.](/documentation/fr/install-locally-flow.svg)

## Utiliser un clone préparé {#launch}

Préparez le clone vous-même si vous voulez choisir la version ou examiner le dépôt avant de le lancer. Utilisez un clone dédié et positionnez-le sur la version à évaluer avant d’installer ses dépendances.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.20.0
corepack enable
corepack prepare pnpm@10.28.0 --activate
pnpm install --frozen-lockfile
```

Les nouvelles installations locales chiffrent le contenu de l’espace de travail par défaut. Pour enregistrer un choix explicite, lancez `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (ou `--encryption disabled`) dans le clone avant de l’ouvrir dans l’application ; les démarrages suivants conservent le choix enregistré.

Ouvrez l’étape **Auto-héberger minddy** comme à la première étape ci-dessus, choisissez **Utiliser une installation existante**, puis **Sur cet ordinateur**, et sélectionnez la racine du clone. L’application lance `self-host:local --no-open`, prépare Supabase minimal, applique les migrations et la configuration Storage, construit l’application si nécessaire et attend `/api/health` avant d’ouvrir l’inscription. Elle écoute uniquement sur la boucle locale, au port 6463, mémorise le dossier et gère le démarrage comme l’arrêt. Le guide public d’installation décrit la même installation personnelle.

À chaque démarrage, si le Supabase local tourne encore avec la double authentification désactivée alors que la configuration du clone l’active, comme après une mise à jour depuis une ancienne version, minddy redémarre Supabase une fois pour appliquer ce réglage. Vos données sont conservées.

Chaque installation a ses propres clés Supabase. Le premier démarrage génère un secret JWT, les clés `anon` et `service_role` signées avec lui et les clés `sb_publishable_` et `sb_secret_`, puis les écrit dans le fichier `.env.local` du clone, où le CLI Supabase les lit. Supabase tourne dans le réseau Docker `minddy_local`, qui publie ses ports sur `127.0.0.1` seulement : l’API sur le port 54321 et PostgreSQL sur le port 54322 répondent à cet ordinateur, pas à votre réseau. La base garde le mot de passe du CLI Supabase, `postgres`, que le CLI ne permet pas de changer : les programmes de cet ordinateur peuvent donc toujours l’atteindre. Une instance démarrée par une version antérieure utilisait les clés publiques du CLI Supabase, sur toutes les interfaces réseau. Le premier démarrage avec cette version lui donne ses propres clés et redémarre Supabase une fois ; vos données sont conservées. Pour une instance qu’elle a installée, l’application de bureau le fait à son prochain démarrage, même si le clone est plus ancien, et affiche une notification. Les comptes connectés à l’instance doivent se reconnecter, sauf le compte de l’application, qui se reconnecte seul.

![Assistant public d’installation avec le profil sur cet ordinateur sélectionné.](/documentation/fr/install-locally-wizard.webp)

## Tâches planifiées d’une instance locale {#scheduled-work}

Une instance locale n’exécute ses tâches planifiées que pendant que minddy tourne sur cet ordinateur : routines, travail de Numo en arrière-plan, réécriture des pages, Smart Fill, Smart Assign, index de recherche et nettoyage des fichiers orphelins. Quand l’ordinateur est en veille ou éteint, ou quand vous quittez l’application de bureau, rien ne s’exécute. Au redémarrage de minddy, chaque tâche qui a manqué son heure s’exécute une fois : le nettoyage de la nuit manqué ordinateur éteint part au démarrage, et une routine manquée à 9 h part aussitôt, marquée en retard dans ses exécutions. Les occurrences manquées ne sont jamais rejouées une à une. `pnpm self-host:local` démarre le planificateur avec l’application et l’arrête avec elle ; il génère dans `.env.local` le `CRON_SECRET` qu’utilise le planificateur. **Tâches planifiées**, dans l’onglet **Instance** de la console d’administration, montre la dernière et la prochaine exécution de chaque tâche. Pour des routines qui doivent partir à heure fixe, utilisez une instance sur un serveur qui reste allumé.

## Disponibilité du MCP et accès réseau {#mcp-network-access}

Le MCP est inclus dans minddy auto-hébergé et démarre avec l’application. Il fonctionne directement sur `/api/mcp`, à l’origine de l’instance configurée par `MINDDY_PUBLIC_APP_URL`. La découverte OAuth et l’enregistrement dynamique des clients sont inclus : aucun serveur MCP séparé, aucune application OAuth dédiée ni aucun proxy minddy Cloud n’est nécessaire. Connectez votre client MCP au point d’accès de votre instance, puis connectez-vous et accordez l’accès dans le navigateur.

La disponibilité du service ne garantit pas son accessibilité réseau. Le client MCP et le navigateur utilisé pour l’autorisation doivent tous deux pouvoir atteindre les URL MCP et OAuth annoncées. Si vous définissez explicitement `OAUTH_ISSUER`, cette origine doit aussi être accessible. Le client doit prendre en charge la connexion, le parcours OAuth et le chemin réseau choisi ; certains clients exigent HTTPS même sur un réseau privé.

Ce profil géré par l’application desktop écoute uniquement sur l’interface de boucle locale. Un client MCP compatible sur le même ordinateur peut utiliser `http://localhost:6463/api/mcp` ; `localhost` et `127.0.0.1` désignent l’ordinateur qui établit la connexion. Un autre ordinateur ou un agent hébergé dans le cloud ne peut pas accéder directement à ce profil. Pour un accès LAN/VPN, utilisez une installation serveur avec une origine configurée accessible, par exemple `http://192.168.1.50`, et autorisez son port d’application au niveau de l’adresse d’écoute, du pare-feu et du routage. Hors de ce réseau, le client doit disposer d’une origine HTTPS accessible comme `https://tickets.example.com`, ou d’un autre chemin réseau pris en charge. Une installation locale ne fournit pas automatiquement un accès depuis Internet.

[Consultez les explications sur l’accès réseau au MCP avant de connecter un client distant](/docs/minddy-mcp#network-access).

## Résoudre un échec de démarrage {#recover}

L’écran de choix du serveur est intégré à l’app de bureau : il s’ouvre sans connexion Internet, si bien qu’une instance locale peut toujours être choisie ou changée hors ligne.

Si une étape d’installation échoue, l’écran d’installation la signale et affiche la dernière ligne écrite par sa commande. Une étape d’outil en échec propose aussi **Installer manuellement**, qui ouvre la page de téléchargement de cet outil. Corrigez la cause, par exemple en acceptant les demandes de Docker Desktop, en installant l’outil vous-même ou en libérant de l’espace disque, puis cliquez sur **Réessayer**. L’installation reprend dans le même dossier ; les outils déjà installés et une version déjà téléchargée ne sont pas récupérés de nouveau. **Retour** ramène au champ du dossier. **Annuler**, sous les étapes, arrête une installation en cours, tout comme quitter cet écran ; fermer la fenêtre se contente de la masquer. Pour lire la sortie complète de l’étape de préparation, lancez `pnpm self-host:local -- --no-open --prepare-only` dans le dossier d’installation : la commande prépare Supabase et compile l’application, puis s’arrête en laissant Supabase actif.

Fermer une fenêtre laisse l’application desktop active ; utilisez la commande Quitter de l’application pour l’arrêter avec les services locaux. Vérifiez Docker, la CLI, l’espace libre et un éventuel autre processus sur le port 6463. `pnpm self-host:local` est une solution de diagnostic en terminal. Arrêtez-la avec Ctrl+C avant de rendre la main à l’application, qui refuse de prendre le contrôle d’un autre processus. Quitter l’application arrête normalement Supabase aussi ; `--keep-backend` modifie explicitement ce comportement. N’utilisez jamais `supabase db reset --local` pour récupérer des données : cette commande détruit les données d’évaluation. Vérifiez compte, projet, ticket et pièce jointe avant de vous fier à l’instance.
