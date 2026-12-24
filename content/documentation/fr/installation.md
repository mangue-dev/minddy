---
{
  "id": "installation",
  "locale": "fr",
  "title": "Référence d’installation",
  "shareHighlights": [
    {
      "text": "installation",
      "tone": "sage",
      "icon": "checklist"
    }
  ],
  "summary": "Choisissez une version et un profil d’installation vérifiés, installez le profil complet, géré ou depuis les sources et vérifiez ses limites d’exploitation.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H01",
    "H03",
    "H04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 22,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "deploy/self-hosted/compatibility.json",
      "docs/container-image.md",
      "docs/self-hosting-distribution.md",
      "docs/self-hosting.md",
      "scripts/self-hosting-install.mjs",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "components/documentation/documentation-navigation.tsx",
      "components/documentation/documentation-article.tsx",
      "desktop/src/local-installer.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1222: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: translated from English revision 19; see the English fact for sources); agent:claude-code (MIN-1145: backup passphrase question and daily backup at installation checked against deploy/self-hosted/minddyctl and its tests with stub commands; no server installation run; figures carried forward unchanged); agent:claude-code (MIN-1144: one-command installation checked against deploy/self-hosted/install.sh, minddyctl and scripts/self-hosting-ops.mjs, and the source procedure kept; installer and minddyctl exercised with stub commands only, no server installation run; figures carried forward unchanged, the wizard step they show did not change); agent:claude-code (MIN-1143: environment file moved to /etc/minddy/minddy.env and the Supabase CLI and psql prerequisite, checked against scripts/self-hosting-install.mjs; no screenshot in scope; no operator rehearsal); agent:claude-code (MIN-847 installer question checked against scripts/self-hosting-install.mjs and lib/desktop/local-installer.ts); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the introduction now points a private instance on your own computer to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: the full profile pin moved to Supabase self-hosted/v0.8.4 with PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: one sentence in #install-a-server (installation needs no AI key; personal keys or the instance AI), source audit against lib/managed-services.ts and .env.example; not checked on a server; no browser walkthrough; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1222 memory ceiling figure, in the locale's formal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-654 memory ceiling sentence, in the locale's formal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (fr MIN-1144 passages translated from en revision 16, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:claude-code (fr MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:claude-code (fr MIN-847 sentence; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "authentication-and-email",
    "backups-and-restoration",
    "instance-configuration",
    "first-project"
  ],
  "aliases": [
    "self-hosted-compatibility",
    "install-a-server",
    "self-hosting",
    "managed-or-source-installation"
  ],
  "tags": [
    "Choisir une version et un profil d’installation pris en charge",
    "Installer le profil serveur de référence",
    "Installer avec Supabase géré ou depuis les sources"
  ],
  "figures": [
    {
      "id": "self-hosted-compatibility-flow",
      "kind": "diagram",
      "src": "/documentation/fr/self-hosted-compatibility-flow.svg",
      "alt": "Schéma: Tag source annoté. Assets et SHA256SUMS. Signature et digest OCI officiels. Profil de compatibilité choisi.",
      "caption": "Lisez les étapes dans cet ordre. Tag source annoté. Assets et `SHA256SUMS`. Signature et digest OCI officiels. Profil de compatibilité choisi.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Tag source annoté"
          },
          {
            "title": "Assets et `SHA256SUMS`"
          },
          {
            "title": "Signature et digest OCI officiels"
          },
          {
            "title": "Profil de compatibilité choisi"
          }
        ]
      }
    },
    {
      "id": "install-a-server-flow",
      "kind": "diagram",
      "src": "/documentation/fr/install-a-server-flow.svg",
      "alt": "Schéma: Release vérifiée et environnement protégé. Installateur : profil full de référence. Supabase officiel, app, jobs. Validation compte, fichiers et récupération.",
      "caption": "Lisez les étapes dans cet ordre. Release vérifiée et environnement protégé. Installateur : profil full de référence. Supabase officiel, app, jobs. Validation compte, fichiers et récupération.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Release vérifiée et environnement protégé"
          },
          {
            "title": "Installateur : profil full de référence"
          },
          {
            "title": "Supabase officiel, app, jobs"
          },
          {
            "title": "Validation compte, fichiers et récupération"
          }
        ]
      }
    },
    {
      "id": "install-a-server-wizard",
      "kind": "screenshot",
      "src": "/documentation/fr/install-a-server-wizard.webp",
      "alt": "Assistant public d’installation avec Supabase sur le même serveur sélectionné.",
      "caption": "Le profil full conserve l’application et Supabase sur votre serveur. Dans cet exemple, leur accès par réseau privé est limité au réseau local.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        1026
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "managed-or-source-installation-flow",
      "kind": "diagram",
      "src": "/documentation/fr/managed-or-source-installation-flow.svg",
      "alt": "Schéma: Votre projet Supabase géré. PostgreSQL, Auth, Storage, Realtime. Profil OCI OU application depuis un tag. Jobs et sauvegarde propres au profil.",
      "caption": "Un backend géré peut servir les deux modes de déploiement, avec une planification et des sauvegardes adaptées au profil choisi.",
      "revision": 23,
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
            "title": "Votre projet Supabase géré"
          },
          {
            "title": "PostgreSQL, Auth, Storage, Realtime"
          },
          {
            "title": "Profil OCI OU application depuis un tag"
          },
          {
            "title": "Jobs et sauvegarde propres au profil"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "self-hosted-compatibility-flow",
    "install-a-server-flow",
    "managed-or-source-installation-flow"
  ]
}
---

Installez une instance auto-hébergée à partir d’une release vérifiée et du profil correspondant : full, Supabase géré ou sources. Sur un serveur Linux avec Docker, [une seule commande](#one-command) suffit. Vérifiez d’abord la compatibilité, puis suivez la procédure choisie et ses contrôles avant d’accueillir les utilisateurs. Pour exécuter plutôt une instance privée sur votre propre ordinateur, utilisez l’installeur de l’application desktop décrit dans [Instances locales](/fr/documentation/install-locally#install-locally).

## Disponibilité du MCP et accès réseau {#mcp-network-access}

Le MCP est inclus dans minddy auto-hébergé et démarre avec l’application. Il fonctionne directement sur `/api/mcp`, à l’origine de l’instance configurée par `MINDDY_PUBLIC_APP_URL`. La découverte OAuth et l’enregistrement dynamique des clients sont inclus : aucun serveur MCP séparé, aucune application OAuth dédiée ni aucun proxy minddy Cloud n’est nécessaire. Connectez votre client MCP au point d’accès de votre instance, puis connectez-vous et accordez l’accès dans le navigateur.

La disponibilité du service ne garantit pas son accessibilité réseau. Le client MCP et le navigateur utilisé pour l’autorisation doivent tous deux pouvoir atteindre les URL MCP et OAuth annoncées. Si vous définissez explicitement `OAUTH_ISSUER`, cette origine doit aussi être accessible. Le client doit prendre en charge la connexion, le parcours OAuth et le chemin réseau choisi ; certains clients exigent HTTPS même sur un réseau privé.

Choisissez une origine accessible au client MCP et à son navigateur d’autorisation. Sur le même ordinateur, un client compatible peut utiliser `http://localhost:6463/api/mcp`. Depuis un autre ordinateur du LAN/VPN, utilisez l’adresse configurée du serveur, par exemple `http://192.168.1.50/api/mcp`, avec une adresse d’écoute, un port d’application, un pare-feu et un routage permettant l’accès. `localhost` et `127.0.0.1` désignent toujours l’ordinateur qui établit la connexion : l’URL localhost du serveur n’y fonctionne donc pas. Un processus limité à la boucle locale reste inaccessible directement. Hors du réseau privé, utilisez une URL HTTPS accessible comme `https://tickets.example.com/api/mcp` ou un chemin réseau pris en charge, selon les exigences du client. Un agent hébergé a lui aussi besoin de cet accès ; l’hébergement local n’expose pas automatiquement l’instance à Internet.

[Consultez les explications sur l’accès réseau au MCP avant de connecter un client distant](/docs/minddy-mcp#network-access).

## Choisir une version et un profil d’installation pris en charge {#self-hosted-compatibility}

Utilisez une version immuable du dépôt public `mangue-dev/minddy` et lisez ses exigences dans la ligne de `deploy/self-hosted/compatibility.json` dont `minddyRelease` lui correspond. Une version de package sans ligne propre n’est pas une release auto-hébergée prise en charge. Chaque ligne publiée prend en charge les serveurs Linux amd64 et arm64, Node.js 24, `pnpm` 10.34.10 (10.28.0 jusqu’à la v0.50.0), Docker Engine à partir de 27.0.0 et le plugin Compose à partir de 2.29.0. À partir de la v0.60.0, le profil full utilise Supabase officiel `self-hosted/v0.8.7`, au commit `9a003b4ac08434d9b2cdce9d024ebf3785f653ca`, et remplace son image `db` par `supabase/postgres:17.12.0.000` ; les versions v0.40.0 à v0.50.0 utilisent `self-hosted/v0.8.4` avec la même image `db`, et les versions v0.20.1 à v0.30.1 `self-hosted/v0.8.3`. Conservez l’ensemble de ses images : mettre à jour un service isolément produit une variante gérée par l’opérateur.

Le profil managed se connecte à un projet Supabase sur supabase.com. Celui-ci doit fournir PostgreSQL, Auth, Storage et Realtime et réussir la vérification de la version. PostgreSQL seul ne suffit pas. La pile locale de la CLI Supabase sert au développement et à l’évaluation, pas à un service public de production.


![Schéma: Tag source annoté. Assets et SHA256SUMS. Signature et digest OCI officiels. Profil de compatibilité choisi.](/documentation/fr/self-hosted-compatibility-flow.svg)

### Vérifier la release {#verify-release}

Vérifiez le tag annoté, les fichiers de la release, `SHA256SUMS` et la signature OCI officielle avant d’installer des dépendances ou d’exécuter la version. Les commandes Bash suivantes partent du dépôt positionné sur le tag choisi et définissent `IMAGE` avec le digest vérifié. Arrêtez-vous dès qu’un contrôle échoue. Installez d’abord Cosign en suivant ses instructions officielles. Ce contrôle établit l’identité du code et de l’image, pas le bon fonctionnement du déploiement.

```bash
set -euo pipefail
export SOURCE_DIR="$PWD"
export RELEASE_TAG="$(git describe --tags --exact-match)"
git rev-parse "$RELEASE_TAG^{tag}"
export RELEASE_ASSETS="$(mktemp -d)"
ASSET_BASE="https://github.com/mangue-dev/minddy/releases/download/$RELEASE_TAG"
for ASSET in SHA256SUMS RELEASE_NOTES.md UPDATE.md release-manifest.json \
  "minddy-$RELEASE_TAG-container.txt" "minddy-$RELEASE_TAG-source.tar.gz" \
  "minddy-$RELEASE_TAG-migrations.tar.gz"; do
  curl --fail --show-error --location "$ASSET_BASE/$ASSET" --output "$RELEASE_ASSETS/$ASSET"
done
cd "$RELEASE_ASSETS"
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum --check SHA256SUMS
else
  shasum -a 256 --check SHA256SUMS
fi
test "$(node -p 'require("./release-manifest.json").release.tag')" = "$RELEASE_TAG"
test "$(node -p 'require("./release-manifest.json").release.commit')" = \
  "$(git -C "$SOURCE_DIR" rev-parse "$RELEASE_TAG^{commit}")"
export IMAGE="$(node -p 'require("./release-manifest.json").container.reference')"
test "$IMAGE" = "$(sed -n 's/^reference=//p' "minddy-$RELEASE_TAG-container.txt")"
printf '%s\n' "$IMAGE" | LC_ALL=C grep -Eq '^ghcr\.io/mangue-dev/minddy@sha256:[a-f0-9]{64}$'
cosign verify \
  --certificate-identity 'https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  "$IMAGE"
cd "$SOURCE_DIR"
```

```bash
gh attestation verify "oci://$IMAGE" --repo mangue-dev/minddy
docker buildx imagetools inspect "$IMAGE" \
  --format '{{ json .SBOM }}' > minddy.sbom.spdx.json
test -s minddy.sbom.spdx.json
```

### Préparer exploitation et mises à jour {#support}

Installez les versions publiées une par une. Les migrations vont uniquement vers l’avant ; un retour incompatible restaure ensemble la base, Storage, la configuration et l’application correspondantes. minddy maintient les outils de release et aide au diagnostic des défauts reproductibles du cœur, sans garantie de résultat. Vous gérez DNS, TLS, capacité, sauvegardes, exercices de restauration et fournisseurs optionnels. Un tag d’image mouvant ou une pile Supabase dérivée ne bénéficie pas du contrat de support de la release.

Les profils publiés en v0.11.0 démarrent aussi un service `agent-runner` qui échoue avant que l’application devienne saine. Les releases suivantes suppriment entièrement ce runner et ses sandboxes de code : Numo n’exécute pas de code et aucun service ne reçoit le socket Docker. Installez une telle release plutôt que d’adapter v0.11.0.


## Installer le profil serveur de référence {#install-a-server}

Installez avec [une seule commande](#one-command), ou partez d’un tag vérifié et du digest immuable de son image. Linux amd64 et arm64 sont pris en charge. Prévoyez 4 Go de RAM, deux cœurs et 20 Go de SSD avec Supabase géré ; 8 Go, quatre cœurs et 60 Go si Supabase partage le serveur. Les profils de référence plafonnent la mémoire de chaque conteneur : 2 Go pour minddy, 1 Go au plus pour les autres services, aucun plafond pour PostgreSQL. Un service à court de mémoire s’arrête ainsi seul. Un service public exige DNS et HTTPS sur vos propres origines. HTTP n’est accepté que sur `localhost` ou une IPv4 privée. Limitez-le à un réseau local de confiance et ne redirigez aucun port du routeur. Dans ce mode, le profil full expose l’application sur le port 80 et l’API sur 8000. L’installation ne demande aucune clé d’IA : chaque personne ajoute sa propre clé de fournisseur dans **Paramètres du compte** → **IA**, ou vous partagez une clé OpenRouter avec tous les comptes comme [IA de l’instance](/docs/instance-configuration#instance-ai).


![Schéma: Release vérifiée et environnement protégé. Installateur : profil full de référence. Supabase officiel, app, jobs. Validation compte, fichiers et récupération.](/documentation/fr/install-a-server-flow.svg)


![Assistant public d’installation avec Supabase sur le même serveur sélectionné.](/documentation/fr/install-a-server-wizard.webp)

### Installer avec une seule commande {#one-command}

Sur un serveur Linux avec Docker Engine à partir de 27.0.0 et le plugin Compose à partir de 2.29.0, exécutez la commande ci-dessous en root. Git, Node.js, `pnpm`, le CLI Supabase et `psql` ne sont pas nécessaires. Le script télécharge l’archive de la dernière release, vérifie sa signature Sigstore par rapport au workflow de release de minddy avant de la décompresser, la place sous `/opt/minddy/releases/` et crée le lien `/usr/local/bin/minddyctl`. Il pose ensuite trois questions : l’adresse, le profil (`full` ou `managed`) et l’e-mail de l’administrateur. Pour le profil managed, il demande aussi l’URL du projet Supabase, ses clés et l’URL PostgreSQL.

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh
```

Si Docker manque sur Debian ou Ubuntu, le script propose d’installer Docker Engine depuis le dépôt de Docker, après avoir comparé la clé de signature de ce dépôt à l’empreinte publiée par Docker ; `--install-docker` accepte sans poser la question. Sur une autre distribution, installez d’abord Docker.

Pour vérifier d’abord l’installateur lui-même, téléchargez-le depuis la release, vérifiez-le avec Cosign (ici dans un conteneur), puis exécutez-le. Donnez à `VERSION` le tag de la release que vous installez ; avec `MINDDY_VERSION`, l’installateur télécharge cette release :

```bash
VERSION=vX.Y.Z
curl -fsSLO "https://github.com/mangue-dev/minddy/releases/download/$VERSION/install.sh"
curl -fsSLO "https://github.com/mangue-dev/minddy/releases/download/$VERSION/install.sh.sigstore.json"
sudo docker run --rm --user "$(id -u):$(id -g)" --tmpfs /tmp --env HOME=/tmp -v "$PWD:/work:ro" \
  ghcr.io/sigstore/cosign/cosign:v3.1.6@sha256:7d08ec40d6f6fd9ced81a498c367ee6d4dd90d73218f58a791f78661bdbef769 \
  verify-blob --bundle /work/install.sh.sigstore.json \
  --certificate-identity https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com /work/install.sh
sudo MINDDY_VERSION=$VERSION sh install.sh
```

Toutes les options de l’installateur peuvent suivre la commande, par exemple `--mode full --app-url https://tickets.example.com --admin-email ops@example.com`. Le chiffrement de l’espace de travail et les [variables de l’instance modifiables depuis l’administration](/fr/documentation/instance-administration#instance-variables) sont activés ; `--encryption disabled` ou `--config-overrides disabled` les désactive à l’installation.

Les questions, les secrets et les migrations s’exécutent dans l’image `minddy-ops`, épinglée par digest dans la release, qui ne reçoit jamais le socket Docker. La configuration est écrite dans `/etc/minddy` : `minddy.env` avec les secrets générés, `minddy.env.app` avec les seules variables que lit l’application, et `minddyctl.conf`. Avec le profil full, les fichiers officiels de Supabase et leurs données se trouvent dans `/var/lib/minddy/supabase`. L’installateur récupère ensuite les images, démarre la pile, applique les migrations et affiche l’adresse. Juste avant, il demande la phrase secrète des sauvegardes, ou en génère une si vous appuyez sur Entrée, et active une sauvegarde quotidienne. Inscrivez-vous avec l’e-mail de l’administrateur : ce compte devient l’administrateur de l’instance.

Gérez l’instance avec `minddyctl` : `status`, `logs`, `doctor`, `migrate`, `up` après modification de `/etc/minddy/minddy.env`, et `down`. Pour sauvegarder et restaurer le serveur, voir [Sauvegardes et restauration](/fr/documentation/backups-and-restoration#minddyctl). L’installateur ne fait pas passer un serveur installé à une autre release ; voir [Mises à jour d’instance](/fr/documentation/update-an-instance#minddyctl).

### Installer depuis les sources {#install}

Cette procédure nécessite Node.js 24, `pnpm`, le CLI Supabase et `psql` sur le serveur. Exécutez `pnpm self-host:install` depuis le répertoire de la release. Choisissez managed ou full, l’origine de l’application et l’adresse de l’administrateur. Pour full, récupérez d’abord la version épinglée de Supabase. L’installateur crée un environnement de mode `0600`, génère les secrets distincts manquants, récupère les images, démarre le profil et lance le bootstrap idempotent. Il conserve l’image épinglée et les secrets existants. L’installateur demande aussi s’il faut chiffrer le contenu de l’espace de travail : `--encryption enabled` (par défaut) ou `--encryption disabled` y répond sans interaction, et il écrit `MINDDY_CONTENT_ENCRYPTION_ENABLED` avec une `MINDDY_DATA_ROOT_KEY` indépendante. Une relance conserve le choix enregistré et refuse un choix contraire ; consultez le [chiffrement de l’espace de travail](/fr/documentation/workspace-encryption#workspace-encryption) avant de le modifier. Il demande aussi si les administrateurs peuvent modifier les variables de l’instance depuis l’administration ; `--config-overrides enabled` (par défaut) ou `--config-overrides disabled` répond sans interaction et écrit `MINDDY_CONFIG_OVERRIDES`. Voir [modifier les variables de l’instance](/docs/instance-administration#instance-variables). L’exemple utilise `IMAGE` [vérifié dans la section de compatibilité](#verify-release). Pour les e-mails Auth réels, ajoutez d’abord `--skip-start`, renseignez `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_ADMIN_EMAIL` et `SMTP_SENDER_NAME` dans le fichier protégé, puis relancez. Gardez `ENABLE_EMAIL_AUTOCONFIRM=false`. `supabase-mail` est un exemple, pas une boîte de production.


Avant le démarrage, comparez `MINDDY_RELEASE` et `MINDDY_IMAGE` du fichier protégé avec la ligne de compatibilité choisie et l’asset conteneur vérifié. L’installateur copie `MINDDY_RELEASE` depuis le modèle de déploiement de la release, et `--image` change seulement la référence d’image ; aucun argument `--release` n’existe. Le modèle v0.11.0, par exemple, indique encore 0.10.30. Si la valeur diffère de la release installée, préparez le fichier avec `--skip-start`, définissez explicitement `MINDDY_RELEASE` sur cette release et conservez le digest immuable vérifié. Ne remplacez ni les identifiants générés ni les clés de chiffrement.

```bash
sudo install -d -m 0700 -o "$(id -un)" /etc/minddy
node scripts/fetch-official-supabase.mjs --destination /srv/minddy/supabase
pnpm self-host:install -- --non-interactive --mode full \
  --app-url http://192.168.1.50 --admin-email ops@example.com \
  --supabase-dir /srv/minddy/supabase --image "$IMAGE" --skip-start
```


La commande précédente crée `/etc/minddy/minddy.env` hors du répertoire de la release, pour que les releases suivantes lisent le même fichier ; la première ligne crée son dossier une fois pour toutes. Avant d’écrire quoi que ce soit, l’installateur vérifie la présence du CLI Supabase et de `psql`, nécessaires au bootstrap. Modifiez ce fichier protégé, puis relancez la même commande sans `--skip-start` pour démarrer le profil et exécuter le bootstrap. Les origines, l’image et les secrets existants restent dans le fichier protégé.

Si vous exécutez ce profil full sur macOS avec Docker Desktop, appliquez l’[override de volume pour Storage filesystem](/fr/documentation/storage-and-attachments#docker-desktop) avant le premier démarrage et conservez `RESTORE_OVERRIDE` pour chaque opération Compose ultérieure. Le montage de dossier sur hôte Linux et ce profil avec volume nommé nécessitent des archives d’octets différentes ; utilisez la procédure de sauvegarde et de restauration correspondante.

### Vérifier avant l’accueil des utilisateurs {#accept}

Les profils de référence incluent le planificateur ; ils ne contiennent aucun runner de code et ne montent aucun socket Docker. N’exposez jamais PostgreSQL ni les ports des services internes sur Internet. Lancez le doctor avec l’environnement installé et le Compose amont du profil full. Testez confirmation, connexion, MFA, réinitialisation, création de projet et ticket, transfert de pièce jointe et Realtime dans deux sessions. Un 200 de `/api/health` prouve seulement que l’application tourne. Après interruption, relancez l’installateur avec le même contexte Compose et le fichier d’environnement protégé, sans effacer les données. Préparez une sauvegarde hors serveur et une restauration sur cible vierge avant d’accueillir une équipe.




## Installer avec Supabase géré ou depuis les sources {#managed-or-source-installation}

Supabase géré décrit l’exploitation du backend. Il peut accompagner le profil applicatif OCI officiel ou un serveur construit depuis les sources. Distinguez ces déploiements dans les relevés d’installation et de validation. Le backend doit fournir PostgreSQL, Auth, Storage et Realtime. Pour le profil OCI managed guidé, fournissez un projet sur supabase.com, son URL publique, les clés anon et service-role et une connexion PostgreSQL accessible aux outils de bootstrap. Utilisez votre propre projet ; les identifiants minddy Cloud ne sont pas des paramètres d’installation.


![Schéma: Votre projet Supabase géré. PostgreSQL, Auth, Storage, Realtime. Profil OCI OU application depuis un tag. Jobs et sauvegarde propres au profil.](/documentation/fr/managed-or-source-installation-flow.svg)

### Configurer Supabase géré {#managed}

Depuis le répertoire de la release vérifiée, lancez la commande ci-dessous. `IMAGE` est le digest [contrôlé dans la section de compatibilité](#verify-release). Les valeurs contenant ... sont des exemples inutilisables. Récupérez les vraies valeurs en privé et évitez les secrets dans l’historique ou les journaux partagés. L’installateur conserve l’environnement protégé existant, inclut son planificateur et laisse les services optionnels inactifs tant qu’ils ne sont pas configurés. Configurez séparément SMTP Auth et les redirections exactes dans votre projet Supabase.

Le profil OCI `managed` publié en v0.11.0 contient le même runner défaillant que le profil `full` : son installateur inchangé ne peut donc pas terminer le démarrage. Utilisez une release ultérieure, sans runner. La commande ci-dessous prépare la configuration avec `--skip-start`. Relisez ce fichier protégé en conservant l’image vérifiée et les secrets générés, puis relancez la commande sans `--skip-start`. Vérifiez le profil `managed` avant d’accueillir des utilisateurs. N’exécutez pas les commandes de backend local du profil full sur un projet fournisseur.

```bash
pnpm self-host:install -- --non-interactive --mode managed \
  --app-url https://tickets.example.com --admin-email ops@example.com \
  --supabase-url https://project.supabase.co --anon-key '...' \
  --service-role-key '...' --db-url 'postgresql://postgres:...@db.example.com:5432/postgres' \
  --image "$IMAGE" --skip-start
```

### Déployer depuis les sources {#source}

Depuis les sources, installez les dépendances figées du tag, fournissez l’environnement de l’application et de Supabase, lancez le bootstrap, construisez puis démarrez le serveur de production derrière votre proxy. Définissez `MINDDY_PUBLIC_*` avant le démarrage. Vous devez fournir un planificateur durable avec les appels authentifiés décrits dans la [section des tâches planifiées](/fr/documentation/instance-configuration#schedules) ; une compilation seule n’exécute aucun job. Vérifiez migrations et Storage, puis testez Auth, création de tickets, octets des fichiers et Realtime. Sauvegardez cette instance avec la procédure logique ou fournisseur. Ne validez pas une installation OCI en la remplaçant par un serveur issu des sources.

```bash
pnpm install --frozen-lockfile
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm build
pnpm start
```
