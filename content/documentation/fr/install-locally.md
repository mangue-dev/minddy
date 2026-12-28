---
{
  "id": "install-locally",
  "locale": "fr",
  "title": "Instances locales",
  "shareHighlights": [
    {
      "text": "locales",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Installez une instance locale privée que l’application de bureau fait tourner dans Docker, met à jour et sauvegarde, ou ouvrez un clone préparé.",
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
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "lib/scheduled-jobs.ts",
      "lib/desktop/local-instance.ts",
      "lib/desktop/local-docker.ts",
      "desktop/src/local-runtime.ts",
      "desktop/src/local-backend.ts",
      "desktop/src/local-instance-store.ts",
      "scripts/desktop-self-host-kit.mjs",
      "scripts/local-instance.mjs",
      "lib/mcp-agents.ts",
      "components/settings/mcp-connect-panel.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "lib/managed-services.ts",
      "lib/instance-variables.ts",
      "app/api/account/mfa/route.ts",
      "components/settings/account-security-section.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/auth/desktop-local-sign-in.tsx",
      "lib/desktop/local-sign-out.ts",
      "app/api/auth/signup/route.ts",
      "components/desktop/install-progress.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/desktop/recovery-copy.ts",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: translated from English revision 36; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 35; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/fr.json); agent:claude-code (MIN-1178 lot: translated from English revision 32; see the English fact for sources); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1178 passages with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-858 second-instance passage, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1162 passages on the loopback ports and View log, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1174 loopback sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1166 invitations passage with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1164 two-factor sentence translated from the English revision, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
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
      "alt": "Schéma : L’app installe et met à jour minddy. Application locale : port 6463. Supabase minimal et données durables. Quitter arrête app et backend.",
      "caption": "L’application de bureau installe, démarre, met à jour et arrête l’instance locale ; ses données restent dans des volumes Docker.",
      "revision": 39,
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
            "title": "L’app installe et met à jour minddy"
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
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        660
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

Une instance locale fait tourner minddy dans Docker sur un seul ordinateur, avec sa propre base de données, pour une évaluation ou un usage personnel. Ses données restent sur cet ordinateur. L’application de bureau l’installe, la démarre et l’arrête, la met à jour et la sauvegarde : vous n’installez aucun outil à la main et ne tapez aucune commande Docker. Elle a besoin de Docker et de la CLI Supabase, que l’application installe ou met à jour s’ils manquent ou sont trop anciens. Prévoyez au moins 4 Go de RAM libre, deux cœurs CPU et 10 Go de SSD libre ; 8 Go, quatre cœurs et 20 Go sont recommandés. Installez d’abord l’application de bureau signée depuis la page de téléchargement. Windows passe par Microsoft Store ; macOS et Linux disposent de leurs téléchargements.

1. Ouvrez l’application de bureau. Elle démarre sur minddy Cloud : le premier lancement ouvre son écran **Connexion ou inscription**. Cliquez sur **Auto-héberger minddy**, en bas de cet écran. Une fois connecté, ouvrez le même écran avec **Connect to a Server…** dans le menu natif minddy (ce menu natif est en anglais ; sous Windows et Linux, appuyez sur Alt pour afficher la barre de menus), ou avec **Paramètres du compte** → **Préférences** → **Application de bureau** → **Serveur connecté** → **Changer…**.
2. Dans **Auto-héberger minddy**, choisissez **Installer sur cet ordinateur**.
3. Sous **Prérequis**, l’application vérifie la CLI Supabase et Docker. Un outil manquant affiche **Introuvable ; sera installé**. Une CLI Supabase autre que la version 2.115.0 affiche **Version … trouvée ; sera mise à jour**. Un Docker Engine antérieur à la version 27.0.0 affiche **Version … trouvée ; 27.0.0 ou plus récente requise**, et la note sous la liste indique que la mise à jour redémarre Docker, ce qui arrête vos autres conteneurs jusqu’à son retour ; **Installer** le met alors à jour. Un Docker installé mais arrêté affiche **Installé mais arrêté ; sera démarré**, et un Docker encore en train de démarrer affiche **Installé mais ne répond pas encore ; minddy l’attendra**. Un Docker déjà installé n’est jamais réinstallé. Sous Linux, un Docker que votre compte ne peut pas encore utiliser affiche **Votre compte ne peut pas encore l’utiliser ; l’accès lui sera donné**. Vous n’avez rien à installer au préalable : **Installer** s’en charge. **Vérifier à nouveau** relance la vérification. Quand Docker doit être installé ou mis à jour, **Ce que votre ordinateur va vous demander**, sous la liste, annonce les fenêtres qui attendront votre réponse.
4. Cliquez sur **Installer**. Il n’y a ni dossier à choisir ni e-mail à donner : une note indique que minddy crée votre compte sur cet ordinateur et vous connecte tout seul.
5. Gardez la fenêtre ouverte pendant les quatre phases. La phase en cours affiche ses étapes. **Préparer Docker** télécharge, installe, met à jour ou démarre Docker, selon ce qu’il faut à cet ordinateur, et se coche aussitôt quand Docker est prêt. **Télécharger minddy**, suivi du numéro de version, télécharge l’image du serveur minddy de la version avec laquelle l’application a été construite. L’application connaît cette image par son empreinte : Docker n’en accepte aucune autre. **Préparer la base de données** installe la CLI Supabase si elle manque, télécharge la base de données, fait de votre compte local l’administrateur de l’instance, démarre Supabase dans Docker et applique les migrations et la configuration Storage de la version. **Ouvrir minddy** lance le serveur et son planificateur, attend que le serveur réponde et crée votre compte sur l’instance. Une étape en cours affiche le temps écoulé, et un téléchargement la quantité déjà reçue. Après une minute sans nouvelle, l’étape indique qu’elle est toujours en cours. **À vous** signale qu’une fenêtre du système attend votre réponse ; si vous ne la voyez pas, cherchez-la derrière vos autres fenêtres. La première installation peut prendre plusieurs minutes, le temps que Docker télécharge les images.
6. Une fois minddy démarré, l’application l’ouvre avec votre compte local déjà connecté.

L’instance se trouve dans le dossier `instances/default` du dossier des données utilisateur de l’application : ses réglages (`.env.local`), sa configuration Supabase, ses journaux et ses sauvegardes. Sa base de données et ses fichiers sont dans des volumes Docker qui portent le nom du projet Supabase propre à l’instance (`minddy_desktop_` suivi de huit caractères) : un projet Supabase que vous développez sur le même ordinateur n’est jamais touché. Le serveur répond sur le port 6463. Supabase prend les ports 54321 et 54322, ou la paire libre suivante (54421 et 54422, et ainsi de suite) si un autre programme les utilise ; l’application note les ports choisis et les garde. Les clés qui ouvrent les données, comme la clé racine de chiffrement, sont aussi conservées chiffrées dans le trousseau du système : une réinstallation les retrouve.

Le compte local est un compte ordinaire, nommé d’après votre compte utilisateur de l’ordinateur, avec l’adresse `owner@local.minddy.app`. Il administre l’instance, et les paramètres comme la propriété des projets fonctionnent normalement. L’application génère son mot de passe et le conserve chiffré dans le trousseau du système : vous ne le saisissez jamais, et la page ne reçoit qu’une session. Chaque fois que la fenêtre affiche cette instance, l’application connecte le compte d’elle-même derrière un bref écran **Ouverture de votre minddy…**. Si vous installez de nouveau après une désinstallation qui a gardé les données, l’application reprend ces données, retrouve le même compte et lui attribue un nouveau mot de passe. Seule une instance installée par l’application fonctionne ainsi : un dossier ouvert avec **Utiliser une installation existante** › **Sur cet ordinateur** garde ses propres comptes et la connexion habituelle, et les serveurs distants utilisent toujours la connexion habituelle. L’application écrit aussi `MINDDY_CONFIG_OVERRIDES=1` dans le fichier `.env.local` de l’instance : l’onglet **Variables** de l’administration modifie ainsi les variables de l’instance. Voir [modifier les variables de l’instance](/docs/instance-administration#instance-variables).

L’application y écrit aussi `MINDDY_LOCAL_OWNER_ADMIN=1` : le compte local ouvre ainsi l’administration sans double authentification. La section Sécurité ne propose pas la double authentification sur cette instance. Voir [la console d’administration](/docs/instance-administration#instance-administration). Pour vous connecter à cette instance depuis un navigateur du même ordinateur, donnez un mot de passe au compte avec **Définir mon mot de passe** dans vos paramètres de sécurité ; l’application se connecte ensuite avec ce mot de passe.

**Se déconnecter** laisse cette instance sur **Vous êtes déconnecté**, et l’application ne vous reconnecte plus d’elle-même tant que vous ne cliquez pas sur **Se connecter en tant que** suivi de votre nom, ou jusqu’au prochain démarrage de l’application. Aucune adresse ni aucun mot de passe ne vous est demandé, et les inscriptions sont fermées : l’instance n’a qu’un compte, le vôtre. **Changer de serveur** ouvre **Auto-héberger minddy**, où la carte **minddy Cloud** ramène à Cloud ; depuis Cloud, **Ouvrir minddy en local** dans **Auto-héberger minddy** redémarre cette instance et vous connecte. Si l’application ne répond pas en 30 secondes, **minddy n’a pas pu vous connecter** propose **Réessayer** et **Voir le journal**, qui ouvre le dossier des journaux de l’instance. Vous pouvez aussi passer à Cloud avec **Utiliser minddy Cloud**, dans **Paramètres du compte** → **Préférences** → **Application de bureau**.

La CLI Supabase s’installe sans droits d’administrateur dans un dossier `toolchain`, situé dans le dossier des données utilisateur de l’application. Elle provient de la publication GitHub de la CLI Supabase elle-même, vérifiée avec l’empreinte SHA-256 que porte l’application, et ne remplace pas une CLI Supabase déjà présente sur le système : l’application la place en tête du `PATH` uniquement pour ses propres processus.

Docker passe par la confirmation de votre système. Sur macOS et Windows, l’application télécharge Docker Desktop, vérifie qu’il est signé par Docker Inc, l’installe puis le démarre en arrière-plan. Installer Docker Desktop accepte le Docker Subscription Service Agreement, comme l’indique la note des prérequis : Docker Desktop ne la redemande donc pas. Il peut tout de même poser ses propres questions à son premier démarrage. macOS demande un mot de passe administrateur dans une fenêtre qui indique « minddy a besoin de votre mot de passe pour installer Docker. » ; Windows demande l’autorisation par le Contrôle de compte d’utilisateur. Un Docker Desktop trop ancien est mis à jour de la même façon : il s’arrête, est remplacé puis redémarre. Sur Linux, une seule demande de mot de passe système installe ou met à jour Docker Engine avec le script officiel `get.docker.com` de Docker, démarre le service Docker et vous ajoute au groupe `docker`. Déconnectez-vous puis reconnectez-vous pour que votre compte puisse utiliser Docker, puis cliquez sur **Réessayer**. Si Docker Desktop pour Linux est installé, l’application le démarre sans cette demande.

Chaque fois que l’application a besoin de Docker et le trouve arrêté, elle le démarre en arrière-plan et l’attend. Un Docker déjà en train de démarrer est seulement attendu. Docker Desktop n’ouvre pas son tableau de bord : l’application désactive son réglage d’ouverture du tableau de bord au démarrage, sauf si vous l’avez modifié vous-même, et ne relance jamais Docker Desktop tant qu’il tourne. Le journal d’exécution de l’application, inclus dans **Export Diagnostic…**, consigne ce que Docker a répondu et ce que l’application a fait. Quitter l’application arrête minddy et sa pile Supabase, mais laisse Docker tourner pour vos autres programmes. Tant que l’application tourne, Docker redémarre lui-même les conteneurs de minddy après un plantage ou après un redémarrage de Docker.

Comme une installation manuelle, la nouvelle instance chiffre le contenu de l’espace de travail par défaut. Consultez le [chiffrement de l’espace de travail](/fr/documentation/workspace-encryption#workspace-encryption).

La nouvelle instance n’a pas d’IA partagée. Ajoutez votre propre clé de fournisseur dans **Paramètres du compte** → **IA**, ou ajoutez un fournisseur sous **Fournisseurs** dans l’onglet **IA** du tableau de bord d’administration pour le partager avec tous les comptes de cette instance ([partager une IA de l’instance](/fr/documentation/instance-configuration#instance-ai)). Après votre profil, les premiers pas s’ouvrent sur **Configurer votre instance**, où **Configurer** à côté de l’IA ajoute un tel fournisseur sans les quitter ([configurer l’instance depuis les premiers pas](/fr/documentation/instance-administration#instance-setup)).

![Schéma : L’app installe et met à jour minddy. Application locale : port 6463. Supabase minimal et données durables. Quitter arrête app et backend.](/documentation/fr/install-locally-flow.svg)

## Mises à jour d’une instance locale {#local-updates}

Chaque version de l’application de bureau porte la version de minddy qu’elle installe. Quand une instance tourne sur une version plus ancienne que celle que porte l’application, celle-ci vous pose la question avant de la démarrer, sur un écran qui indique les deux versions :

- **Mettre à jour** installe la nouvelle version, puis ouvre votre instance.
- **Plus tard** démarre l’instance sur sa version actuelle. L’application vous repose la question à sa prochaine ouverture.
- **Ignorer cette version** démarre aussi l’instance sur sa version actuelle. L’application vous repose la question quand elle porte une version plus récente.

Une instance que vous gardez sur sa version fonctionne comme avant. Pour la mettre à jour ensuite, choisissez **Local Instance** › **Update to minddy**, suivi du numéro de version, dans le menu natif minddy.

La mise à jour se déroule derrière un écran **Mise à jour de votre instance** qui affiche ses étapes :

1. **Sauvegarder vos données** écrit une archive de sauvegarde de la base de données et des fichiers dans le dossier `backups` de l’instance. Si la sauvegarde échoue, rien d’autre ne se passe : l’instance continue de tourner sur la version précédente.
2. **Télécharger minddy**, suivi du nouveau numéro de version, télécharge la nouvelle image du serveur.
3. **Mettre à jour la base de données** applique les migrations de la nouvelle version. La version majeure de PostgreSQL d’une instance existante ne change jamais lors d’une mise à jour.
4. **Démarrer minddy** lance le nouveau serveur, et **Vérifier que minddy répond** attend son contrôle de santé.

Si la nouvelle version ne répond pas, l’application relance la précédente et vous le dit : vos données ont été sauvegardées avant la mise à jour, et les migrations restent compatibles avec la version précédente. L’application vous repose la question à son démarrage suivant.

Une instance qu’une version antérieure de l’application avait installée dans un dossier de votre choix est reprise à son premier démarrage avec cette version : l’application copie ses réglages dans `instances/default` et garde son projet Supabase, ses ports et ses clés ; ses données restent où elles sont. Ce premier démarrage passe par les étapes de mise à jour ci-dessus, sauvegarde comprise, sans vous poser la question : l’application n’a pas d’image de l’ancienne version à faire tourner. Le dossier reste tel quel ; une fois l’instance démarrée, vous pouvez le supprimer.

Tant que l’instance tourne, l’application vérifie chaque minute que minddy répond. Après deux vérifications sans réponse, elle redémarre le serveur, en attendant un peu plus avant chaque tentative, jusqu’à cinq fois de suite. Au-delà, elle laisse l’instance en l’état jusqu’à ce que vous la redémarriez.

## Le menu Local Instance {#local-instance-menu}

Quand l’application de bureau affiche une instance qu’elle a installée, le menu natif minddy contient un sous-menu **Local Instance**. Ses libellés sont en anglais.

- **Update to minddy**, suivi d’un numéro de version, apparaît tant qu’une mise à jour de l’instance est en attente. Après confirmation, il lance la [mise à jour](#local-updates).
- **Restart** arrête puis démarre l’instance.
- **Back Up Now** écrit une archive de sauvegarde dans le dossier `backups` de l’instance, au même format que les sauvegardes d’une installation serveur ; voir [sauvegardes et restauration](/docs/backups-and-restoration#minddyctl). **Show Backups** ouvre ce dossier.
- **Restore a Backup…** remplace les données de l’instance par une archive, après confirmation. Une archive venant d’une autre installation de minddy demande aussi le fichier de phrase secrète de ce serveur, `backup.passphrase`. Les données actuelles ne sont pas supprimées : elles restent dans leurs volumes Docker, à côté des données restaurées. Si la restauration échoue, l’instance redémarre sur ses données actuelles. Quand une mise à jour de l’instance est en attente, restaurer une sauvegarde l’installe aussi, et la confirmation vous le signale.
- **Export Diagnostic…** enregistre un fichier texte avec l’état de l’instance, la version de Docker, ses conteneurs et ses journaux récents, sans les clés ni les mots de passe. Joignez-le quand vous signalez un problème.
- **Uninstall…** arrête l’instance et supprime ses conteneurs et les images téléchargées. **Supprimer et garder mes données** garde la base de données, les fichiers et les clés, pour qu’une installation ultérieure les reprenne. **Tout supprimer** supprime aussi la base de données, les fichiers et les sauvegardes de cet ordinateur, de façon irréversible. Dans les deux cas, Docker et la CLI Supabase restent installés. Vous pouvez aussi partir de **Supprimer l’instance locale**, dans **Paramètres du compte** → **Préférences** → **Application de bureau** ou sous les choix d’**Auto-héberger minddy**. Si Docker ne peut pas tout supprimer, l’application l’indique et garde l’instance, pour que vous puissiez réessayer.

## Utiliser un clone préparé {#launch}

Préparez le clone vous-même si vous voulez choisir la version ou examiner le dépôt avant de le lancer. Utilisez un clone dédié et positionnez-le sur la version à évaluer avant d’installer ses dépendances.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

Les nouvelles installations locales chiffrent le contenu de l’espace de travail par défaut. Pour enregistrer un choix explicite, lancez `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (ou `--encryption disabled`) dans le clone avant de l’ouvrir dans l’application ; les démarrages suivants conservent le choix enregistré.

Ouvrez l’étape **Auto-héberger minddy** comme à la première étape ci-dessus, choisissez **Utiliser une installation existante**, puis **Sur cet ordinateur**, et sélectionnez la racine du clone. L’application lance `self-host:local --no-open`, prépare Supabase minimal, applique les migrations et la configuration Storage, construit l’application si nécessaire et attend `/api/health` avant d’ouvrir l’inscription. Elle écoute uniquement sur la boucle locale, au port 6463, mémorise le dossier et gère le démarrage comme l’arrêt. Le guide public d’installation décrit la même installation personnelle.

À chaque démarrage, si le Supabase local tourne encore avec la double authentification désactivée alors que la configuration du clone l’active, comme après une mise à jour depuis une ancienne version, minddy redémarre Supabase une fois pour appliquer ce réglage. Vos données sont conservées.

Chaque installation a ses propres clés Supabase. Le premier démarrage génère un secret JWT, les clés `anon` et `service_role` signées avec lui et les clés `sb_publishable_` et `sb_secret_`, puis les écrit dans le fichier `.env.local` du clone, où le CLI Supabase les lit. Supabase tourne dans le réseau Docker `minddy_local`, et ses ports sont publiés sur `127.0.0.1` seulement : l’API sur le port 54321 et PostgreSQL sur le port 54322 répondent à cet ordinateur, pas à votre réseau. Docker Desktop ignore le réglage de bouclage du réseau lui-même : minddy donne donc cette adresse à chaque port quand le CLI Supabase crée les conteneurs. Si Docker publie quand même un port au-delà de cet ordinateur, minddy arrête Supabase et l’explique plutôt que de laisser la base sur votre réseau. La base garde le mot de passe du CLI Supabase, `postgres`, que le CLI ne permet pas de changer : les programmes de cet ordinateur peuvent donc toujours l’atteindre. Une instance démarrée par une version antérieure utilisait les clés publiques du CLI Supabase, sur toutes les interfaces réseau. Le premier démarrage avec cette version lui donne ses propres clés et redémarre Supabase une fois ; vos données sont conservées. Pour une instance qu’elle a installée, l’application de bureau le fait à son prochain démarrage, même si le clone est plus ancien, et affiche une notification. Les comptes connectés à l’instance doivent se reconnecter, sauf le compte de l’application, qui se reconnecte seul.

![Assistant public d’installation avec le profil sur cet ordinateur sélectionné.](/documentation/fr/install-locally-wizard.webp)

## Faire tourner une deuxième instance à côté de la première {#second-instance}

Pour essayer une version ou une branche sans toucher à l’instance que vous utilisez au quotidien, lancez-en une deuxième depuis un clone que vous avez préparé, en lui donnant un nom :

```bash
pnpm self-host:local -- --instance test
```

Elle a son propre projet Supabase (`minddy-test`), donc ses propres comptes et données, et ses propres ports, choisis à son premier démarrage puis conservés. Le terminal affiche son adresse, par exemple `http://localhost:6481` ; `--port` la change. Ses réglages et son `.env.local` sont rangés dans le dossier `.minddy/instances/test/` du clone ; le `supabase/config.toml` et le `.env.local` du clone ne sont pas modifiés. L’instance que gère l’application de bureau continue de fonctionner à côté.

Ctrl+C arrête l’instance et son Supabase ; les données restent pour le prochain démarrage. Si vous l’avez lancée avec `--keep-backend`, `pnpm self-host:local -- --instance test --stop` arrête son Supabase. Pour supprimer l’instance avec ses comptes, ses données et son dossier, lancez `pnpm self-host:local -- --instance test --destroy` et tapez son nom pour confirmer.

## Tâches planifiées d’une instance locale {#scheduled-work}

Une instance locale n’exécute ses tâches planifiées que pendant que minddy tourne sur cet ordinateur : routines, travail de Numo en arrière-plan, réécriture des pages, Smart Fill, attribution automatique, index de recherche et nettoyage des fichiers orphelins. Quand l’ordinateur est en veille ou éteint, ou quand vous quittez l’application de bureau, rien ne s’exécute. Au redémarrage de minddy, chaque tâche qui a manqué son heure s’exécute une fois : le nettoyage de la nuit manqué ordinateur éteint part au démarrage, et une routine manquée à 9 h part aussitôt, marquée en retard dans ses exécutions. Les occurrences manquées ne sont jamais rejouées une à une. Sur une instance installée par l’application, un conteneur de planification démarre et s’arrête avec le serveur ; `pnpm self-host:local` fait de même pour un clone. Tous deux utilisent le `CRON_SECRET` écrit dans `.env.local`. **Tâches planifiées**, dans l’onglet **Instance** de la console d’administration, montre la dernière et la prochaine exécution de chaque tâche. Pour des routines qui doivent partir à heure fixe, utilisez une instance sur un serveur qui reste allumé.

## Disponibilité du MCP et accès réseau {#mcp-network-access}

Le MCP est inclus dans minddy auto-hébergé et démarre avec l’application. Il fonctionne directement sur `/api/mcp`, à l’origine de l’instance configurée par `MINDDY_PUBLIC_APP_URL`. La découverte OAuth et l’enregistrement dynamique des clients sont inclus : aucun serveur MCP séparé, aucune application OAuth dédiée ni aucun proxy minddy Cloud n’est nécessaire. Connectez votre client MCP au point d’accès de votre instance, puis connectez-vous et accordez l’accès dans le navigateur.

La disponibilité du service ne garantit pas son accessibilité réseau. Le client MCP et le navigateur utilisé pour l’autorisation doivent tous deux pouvoir atteindre les URL MCP et OAuth annoncées. Si vous définissez explicitement `OAUTH_ISSUER`, cette origine doit aussi être accessible. Le client doit prendre en charge la connexion, le parcours OAuth et le chemin réseau choisi ; certains clients exigent HTTPS même sur un réseau privé.

Ce profil géré par l’application desktop écoute uniquement sur l’interface de boucle locale. Les clients exécutés sur le même ordinateur, comme Claude Code, Codex ou Cursor, se connectent à `http://localhost:6463/api/mcp`, écrit exactement ainsi : la connexion désigne `localhost` et refuse `127.0.0.1`. Claude Desktop passe par le pont local que l’assistant de connexion configure. Un autre ordinateur, un agent hébergé dans le cloud et les connecteurs web comme claude.ai ou ChatGPT ne peuvent pas atteindre ce profil. Pour un accès LAN/VPN, utilisez une installation serveur avec une origine configurée accessible, par exemple `http://192.168.1.50`, et autorisez son port d’application au niveau de l’adresse d’écoute, du pare-feu et du routage. Hors de ce réseau, le client doit disposer d’une origine HTTPS accessible comme `https://tickets.example.com`, ou d’un autre chemin réseau pris en charge. Une installation locale ne fournit pas automatiquement un accès depuis Internet.

[Consultez les explications sur l’accès réseau au MCP avant de connecter un client distant](/docs/minddy-mcp#network-access).

## Ce qu’une instance locale ne peut pas recevoir {#inbound-reachability}

Une instance locale ne répond que sur cet ordinateur, à `http://localhost:6463`. Tout ce qui doit joindre minddy depuis ailleurs s’arrête là :

- **Les intégrations.** Du code qui tourne sur cet ordinateur, comme votre app en développement, peut appeler l’API d’intégration. Une app déployée, un navigateur sur un autre appareil ou un service en ligne ne le peut pas. L’assistant **Nouvelle intégration** le dit dès sa première étape, et les notes d’usage de la clé comme le prompt généré le disent à votre agent de code.
- **Les invitations.** Personne d’autre ne peut ouvrir l’instance : minddy ne propose donc ni d’inviter quelqu’un, ni de rejoindre un projet. Les premiers pas n’ont pas d’étape **Inviter quelqu'un**, l’assistant de projet n’affiche pas **Je souhaite rejoindre un projet**, et aucun écran n’affiche **Partager**.
- **Le tableau de collaboration et les liens partagés.** Un lien vers une page, une base de données ou une vue ne s’ouvrirait que sur cet ordinateur : minddy ne propose donc pas d’en créer, ni d’ouvrir un tableau de collaboration. Ce qui était déjà partagé reste listé dans **Paramètres du projet** → **Partage**, où vous pouvez l’ouvrir ou le désactiver. Cet onglet disparaît quand plus rien n’est partagé. Un lien de réinitialisation du mot de passe ne s’ouvre aussi que sur cet ordinateur.

Ce qui sort de l’instance fonctionne toujours : les webhooks sortants vers une adresse que votre app expose, et les connexions de Numo aux services en ligne.

Pour recevoir des intégrations ou ouvrir le tableau depuis d’autres appareils, installez minddy sur un serveur et donnez à `MINDDY_PUBLIC_APP_URL` une adresse qu’ils peuvent joindre. Sur une adresse de réseau privé ou de VPN comme `http://192.168.1.50`, minddy indique que seuls les appareils qui y sont connectés peuvent ouvrir ses liens. Derrière une adresse HTTPS publique, par exemple un reverse proxy devant le serveur, ces mentions disparaissent. L’application de bureau n’ouvre pas de tunnel vers une instance locale.

## Résoudre un échec de démarrage {#recover}

L’écran de choix du serveur est intégré à l’application de bureau : il s’ouvre sans connexion Internet, si bien qu’une instance locale peut toujours être choisie ou changée hors ligne.

Si une étape d’installation échoue, l’écran d’installation la signale et en donne la raison en termes simples lorsqu’il la reconnaît : Docker arrêté, disque plein, WSL 2 absent sous Windows, port utilisé par un autre programme, compte non autorisé à utiliser Docker sous Linux, Docker trop ancien ou image impossible à télécharger. Sinon, il indique que minddy n’a pas pu démarrer, et **Voir le journal** ouvre les détails. Si vous annulez ou refusez une fenêtre du système, l’écran affiche **Installation non terminée** et rien n’est perdu : **Réessayer** repose la question. Une étape d’outil en échec propose aussi **Installer manuellement**, qui ouvre la page de téléchargement de cet outil. Corrigez la cause, par exemple en acceptant les demandes de Docker Desktop ou en libérant de l’espace disque, puis cliquez sur **Réessayer**. L’installation reprend : les outils déjà installés et les images déjà téléchargées ne sont pas récupérés de nouveau. **Retour** ramène aux prérequis. **Annuler**, sous les étapes, arrête une installation en cours, tout comme quitter cet écran ; fermer la fenêtre se contente de la masquer.

Si l’instance ne démarre pas, l’application affiche **minddy n’a pas pu démarrer** avec la cause et, quand elle en a un, le bouton qui la corrige, comme **Démarrer Docker**, ou **Réessayer**. Sous une étape d’installation en échec et sur cet écran, **Voir le journal** ouvre le dossier des journaux de l’instance, avec ce que chaque commande a affiché. **Autres options** mène au choix du serveur, par exemple pour utiliser minddy Cloud en attendant. Pour signaler le problème, choisissez **Local Instance** › **Export Diagnostic…** et joignez le fichier.

Fermer une fenêtre laisse l’application de bureau active ; utilisez la commande Quitter de l’application pour l’arrêter avec l’instance locale. La fenêtre affiche alors **Fermeture de minddy** et se ferme d’elle-même une fois l’instance arrêtée. Pour un clone que vous avez préparé, `pnpm self-host:local` est une solution de diagnostic en terminal. Arrêtez-la avec Ctrl+C avant de rendre la main à l’application, qui refuse de prendre le contrôle d’un autre processus. Quitter l’application arrête normalement Supabase aussi ; `--keep-backend` modifie explicitement ce comportement. N’utilisez jamais `supabase db reset --local` pour récupérer des données : cette commande détruit les données d’évaluation. Vérifiez compte, projet, ticket et pièce jointe avant de vous fier à l’instance.
