---
{
  "id": "update-an-instance",
  "locale": "fr",
  "title": "Mises à jour d’instance",
  "shareHighlights": [
    {
      "text": "Mises à jour",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Mettez à jour une instance minddy auto-hébergée une version publiée à la fois : sauvegardez, appliquez les migrations, puis vérifiez la récupération avant de rouvrir.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "docs/self-hosting-distribution.md",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "components/admin/admin-instance-status.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (0.60.2 release review: translated from English revision 24; see the English fact for sources); agent:claude-code (0.60.1 release review: translated from English revision 23; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1264: translated from English revision 21; see the English fact for sources); agent:claude-code (MIN-1247: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: the first official release with the Storage signed-URL fix and the last ones with PostgreSQL 17.6 read in the upstream self-hosted/v0.8.7 Compose file and changelog; that release run on the preview server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the full profile's ES256 session signing keys, the ensureSigningKeys step and their addition by minddyctl up and update checked against deploy/self-hosted/compose.full.yml, scripts/self-hosting-install.mjs and scripts/self-hosting-ops.mjs with their unit tests; a full-profile instance installed without keys on a disposable server, then given its keys through minddy-ops render-env: sessions opened before kept working, new ES256 sessions accepted by the application, PostgREST and Realtime, forged tokens refused; the renewal after a rollback read in lib/session-revocation.ts, not exercised; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1222: the full profile's on-demand services (Studio and postgres-meta in profile studio; Supavisor, imgproxy and Edge Functions in profile supabase-unused), the removed Edge Functions bundle step and the rm line checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl with docker compose config and the minddyctl stub tests; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1191: GHSA-96wh-5j83-x95c and GHSA-3m3f-pjv4-x2fp ranges read on the GitHub advisories, storage-api v1.89.12 in self-hosted/v0.8.4 and v1.98.7 in self-hosted/v0.8.6 read in the upstream Compose files, the single-tenant JWT_JWKS fallback read in the storage-api v1.89.12 source, the JWT_JWKS merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-853: #minddyctl rewritten for minddyctl update, minddyctl rollback, the Updates section of the Instance tab and install.sh --update, with a pointer from #update-an-instance; checked against deploy/self-hosted/minddyctl, deploy/self-hosted/install.sh, scripts/self-hosting-ops.mjs, components/admin/admin-instance-status.tsx and messages/*.json with their unit tests and stub commands; no update run on a real server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: backups of a minddyctl server now point to minddyctl backup, checked against deploy/self-hosted/minddyctl; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1144: minddyctl adopt and the installer's refusal to change an installed release checked against deploy/self-hosted/minddyctl, install.sh and scripts/self-hosting-ops.mjs with their tests, stub commands only; no server adopted; figure carried forward unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-891: GHSA-2p28-q2vx-mw6w ranges read on the GitHub advisory, storage-api v1.81.0 read in the pinned self-hosted/v0.8.3 Compose file, S3_PROTOCOL_ENABLED merge checked with docker compose config against the overlay; no operator rehearsal; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-936: GHSA-fgvp-cqg6-q8h2 range and fix read on the GitHub advisory, storage-api v1.81.0 in self-hosted/v0.8.3 and v1.89.12 in self-hosted/v0.8.4 read in the upstream Compose files, token issuers checked in the installer, the overlays and the code that writes auth users; check commands not run on a self-hosted instance; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-986: CVE-2026-6460 fixed minors read in the PostgreSQL announcement, supabase/postgres:17.6.1.136 read in the self-hosted/v0.8.3 and v0.8.4 Compose files, 17.12.0.000 index digest and amd64/arm64 manifests read on Docker Hub; a 17.6.1.136 data volume restarted on 17.12.0.000 on a local Docker host, data kept and supabase_vault updated with the documented command; full profile not reinstalled; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: v0.40.0 named as the release that pins self-hosted/v0.8.4 and PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-654 changed sentences translated from en; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (fr MIN-654 changed passages translated from en; self-reviewed against the locale glossary and the formal register; agent review, not human acceptance); agent:claude-code (fr MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (fr MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (fr MIN-1144 section translated from en revision 13, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Mettre à jour une instance en conservant la récupération"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/fr/update-an-instance-flow.svg",
      "alt": "Schéma: Arrêter écritures et jobs. Sceller la sauvegarde complète avant update. Migrations cibles, puis application cible. Vérifier récupération et rouvrir.",
      "caption": "Lisez les étapes dans cet ordre. Arrêter écritures et jobs. Sceller la sauvegarde complète avant update. Migrations cibles, puis application cible. Vérifier récupération et rouvrir.",
      "revision": 24,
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
            "title": "Arrêter écritures et jobs"
          },
          {
            "title": "Sceller la sauvegarde complète avant update"
          },
          {
            "title": "Migrations cibles, puis application cible"
          },
          {
            "title": "Vérifier récupération et rouvrir"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "update-an-instance-flow"
  ]
}
---

## Mettre à jour une instance en conservant la récupération {#update-an-instance}

Sur un serveur installé avec `minddyctl`, utilisez [`minddyctl update`](#minddyctl) plutôt que les étapes ci-dessous. Mettez à jour une version publiée à la fois. Examinez notes, différences de migrations et lignes de compatibilité. Ne combinez pas une mise à jour minddy avec un changement majeur de PostgreSQL ni avec le changement d’images Supabase isolées. Quand la ligne cible épingle une nouvelle version officielle de Supabase, [déplacez la copie amont](#supabase-release) pendant la même interruption. Vérifiez code cible, sommes des assets et digest OCI, puis préparez un autre répertoire de release avec dépendances figées. Annoncez l’interruption et l’heure limite d’abandon. Confirmez sauvegarde hors serveur utilisable et restauration récente. Conservez application actuelle et environnement protégés redémarrables.

Certaines migrations suppriment définitivement les données de fonctionnalités retirées. La mise à jour de v0.11.0 vers v0.20.0 supprime les enregistrements de domaines personnalisés, les exécutions et conversations de l’agent de code avec leur historique et leurs connexions, ainsi que les vues enregistrées de la palette de commandes (favoris personnels ; les vues de tableau restent). Après ces migrations, seule la sauvegarde complète d’avant la mise à jour peut les restaurer.


![Schéma: Arrêter écritures et jobs. Sceller la sauvegarde complète avant update. Migrations cibles, puis application cible. Vérifier récupération et rouvrir.](/documentation/fr/update-an-instance-flow.svg)

## Mettre à jour le profil full {#full}

Reprenez le [contexte Compose full installé](/fr/documentation/backups-and-restoration#context). Arrêtez entrée publique, écritures, workers et planificateur, puis réalisez la sauvegarde complète scellée. Copiez l’environnement actuel en mode `0600` vers `TARGET_ENV_FILE` et changez uniquement `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` et `MINDDY_ENV_FILE` pour la cible vérifiée. Gardez URLs, identifiants, clés et choix de fonctionnalités. Supprimez `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` ainsi que les variables Vercel Sandbox `VERCEL_TOKEN`, `VERCEL_TEAM_ID` et `VERCEL_PROJECT_ID` si une release antérieure les a laissés : l’application ne les lit plus, et `--remove-orphans` retire l’ancien conteneur `agent-runner`. Exécutez la séquence ci-dessous dans le contexte installé. Elle démarre uniquement les dépendances backend, applique les migrations cibles et vérifie l’application pendant que Caddy et le planificateur restent arrêtés. Le profil full ne démarre plus Studio, postgres-meta, Supavisor, imgproxy ni Edge Functions, que minddy n’appelle pas ; la ligne `rm` qui suit le dernier `compose up` supprime les conteneurs laissés par une version précédente. Sur un serveur `minddyctl`, `sudo minddyctl studio` ouvre Studio quand vous en avez besoin.

Pour la mise à niveau de v0.10.30 vers v0.11.0, la cible introduit `MINDDY_DATA_ROOT_KEY`. Ajoutez cette clé uniquement si la configuration existante ne contient aucune racine et conservez tous les secrets existants de chiffrement des identifiants. La commande ci-dessous écrit directement une nouvelle racine de 32 octets dans le fichier cible protégé, sans l’afficher, et refuse de remplacer une valeur enregistrée invalide. Si la source est v0.11.0 ou plus récente, la racine existe normalement et la commande la vérifie seulement. La racine seule n’active pas le chiffrement du contenu : un environnement sans `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` le laisse désactivé.

Les versions publiées après v0.50.0 signent les sessions du profil full avec une paire de clés ES256 propre à l’instance : l’application vérifie elle-même chaque session au lieu d’interroger Auth à chaque requête. La clé privée, dans `JWT_KEYS`, ne parvient qu’à Auth ; la clé publique, dans `JWT_JWKS`, va à PostgREST et à Realtime. L’étape `ensureSigningKeys` ci-dessous ajoute les deux au fichier cible s’il n’en contient pas et ne remplace jamais des clés déjà définies. Les sessions ouvertes avant la mise à jour restent valides, et Storage continue de vérifier les URL signées avec le seul secret JWT.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node --input-type=module <<'NODE'
import {readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnvironment} from './scripts/self-hosting-install.mjs';
const file = process.env.TARGET_ENV_FILE;
const text = readFileSync(file, 'utf8');
const values = parseEnvironment(text);
if (Object.hasOwn(values, 'MINDDY_DATA_ROOT_KEY')) {
  if (!/^[a-f0-9]{64}$/i.test(values.MINDDY_DATA_ROOT_KEY)) {
    throw new Error('Recover the valid existing root key; do not replace it.');
  }
} else {
  writeFileSync(file, text + '\nMINDDY_DATA_ROOT_KEY=' + randomBytes(32).toString('hex') + '\n', {mode: 0o600});
  chmodSync(file, 0o600);
}
NODE
node --input-type=module -e '
  import {ensureSigningKeys} from "./scripts/self-hosting-install.mjs";
  ensureSigningKeys(process.env.TARGET_ENV_FILE);
'
SUPABASE_DB_URL="$(node --input-type=module -e '
  import {readFileSync} from "node:fs";
  import {parseEnvironment,fullBootstrapDatabaseUrl} from "./scripts/self-hosting-install.mjs";
  console.log(fullBootstrapDatabaseUrl(parseEnvironment(readFileSync(process.env.TARGET_ENV_FILE,"utf8"))));
')"
node -- scripts/bootstrap-supabase.mjs --db-url "$SUPABASE_DB_URL" \
  --env-file "$TARGET_ENV_FILE" --existing-env --supabase-url http://127.0.0.1:8001 --enable scheduler
unset SUPABASE_DB_URL
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
export MINDDY_ENV_FILE="$TARGET_ENV_FILE"
compose pull minddy
compose up -d --wait --remove-orphans minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

## Passer à une nouvelle version épinglée de Supabase {#supabase-release}

La v0.20.1 épingle Supabase officiel `self-hosted/v0.8.3` au lieu de `self-hosted/v0.7.2`, ce qui corrige les avis de sécurité Storage et Realtime d’octobre 2026. La v0.40.0 épingle `self-hosted/v0.8.4` au lieu de `self-hosted/v0.8.3` ; exécutez la même séquence en venant de la v0.30.1. La v0.60.0 épingle `self-hosted/v0.8.7` au lieu de `self-hosted/v0.8.4`, ce qui apporte les correctifs Storage et Auth décrits plus bas ; exécutez la même séquence en venant de la v0.50.0 ou d’une version antérieure. Quand la ligne cible épingle une autre version de Supabase, exécutez les commandes ci-dessous dans le profil full, après la sauvegarde scellée et avant la séquence de mise à jour ci-dessus. N’extrayez jamais le nouveau commit dans le répertoire amont existant, qui contient les fichiers de la base et de Storage. Récupérez-le dans un nouveau répertoire avec l’outillage cible, puis déplacez les données pendant que tous les services sont arrêtés. Depuis `self-hosted/v0.8.3`, Envoy remplace Kong et le service de passerelle s’appelle `api-gw` : la séquence supprime donc le conteneur arrêté `supabase-kong`. L’environnement protégé ne demande aucune nouvelle variable.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_SUPABASE_DIR=/srv/minddy/supabase-vX.Y.NEXT
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node scripts/fetch-official-supabase.mjs --destination "$TARGET_SUPABASE_DIR"
compose stop
SOURCE_VOLUMES="$SUPABASE_DIR/docker/volumes"
TARGET_VOLUMES="$TARGET_SUPABASE_DIR/docker/volumes"
test ! -e "$TARGET_VOLUMES/db/data"
sudo mv "$SOURCE_VOLUMES/db/data" "$TARGET_VOLUMES/db/data"
if [ -d "$SOURCE_VOLUMES/storage" ]; then
  sudo find "$SOURCE_VOLUMES/storage" -mindepth 1 -maxdepth 1 ! -name .gitkeep \
    -exec mv -t "$TARGET_VOLUMES/storage" {} +
fi
if [ -d "$SOURCE_VOLUMES/snippets" ]; then
  sudo mv "$SOURCE_VOLUMES/snippets" "$TARGET_VOLUMES/snippets"
fi
docker rm supabase-kong 2>/dev/null || true
export SUPABASE_DIR="$TARGET_SUPABASE_DIR"
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
```

Exécutez ensuite la séquence de mise à jour du profil full. Conservez l’ancien répertoire amont jusqu’à ce que l’instance rouverte passe ses vérifications. Pour revenir en arrière, restaurez la sauvegarde scellée avec la version précédente et son commit amont enregistré.

Les versions officielles de Supabase jusqu’à `self-hosted/v0.8.3` incluse fournissent une version de Storage touchée par GHSA-2p28-q2vx-mw6w : une requête S3 signée interceptée peut être rejouée après son expiration. minddy n’utilise pas l’endpoint S3 de Storage ; les versions publiées après v0.20.1 le désactivent donc dans le profil full et refusent `/storage/v1/s3` dans Caddy. En v0.20.1 ou antérieure, ajoutez ce bloc au `compose.full.yml` de votre répertoire de release actuel, puis lancez `compose up -d --wait storage`. Si vous exploitez votre propre Supabase pour le profil managed, passez Storage en 1.84.14 ou ultérieure, ou définissez-y `S3_PROTOCOL_ENABLED=false`. Un projet Supabase Cloud reçoit le correctif de Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

La version de Storage de `self-hosted/v0.8.3` est aussi touchée par GHSA-fgvp-cqg6-q8h2 : une requête portant un jeton valablement signé avec `role: "none"` contourne la sécurité au niveau des lignes des tables de Storage. Seul un émetteur de jetons auquel l’instance fait confiance peut signer un tel jeton, et les profils de référence n’en ont aucun : minddy ne signe que les clés `anon` et `service_role`, et Auth signe le rôle enregistré pour chaque utilisateur, que minddy ne modifie jamais. La v0.40.0 fait passer le profil full à `self-hosted/v0.8.4`, qui fournit le Storage corrigé ; ne mettez pas à jour l’image de Storage seule. En v0.30.1 ou antérieure, vérifiez que le service `auth` ne définit aucune variable `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` et que chaque utilisateur a le rôle `authenticated`. Si un hook est activé, retirez-le ou faites-lui émettre un rôle de base de données existant ; les jetons qu’il a déjà signés restent valides jusqu’à l’expiration de `JWT_EXPIRY`. Si vous exploitez votre propre Supabase pour le profil managed, passez Storage en 1.89.9 ou ultérieure. Un projet Supabase Cloud reçoit le correctif de Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

Storage avant la 1.105.1 accepte une URL signée par n’importe quelle clé du jeu de clés auquel il fait confiance (GHSA-96wh-5j83-x95c). La première version officielle de Supabase qui contient le correctif est `self-hosted/v0.8.7`. Seul le détenteur de la partie privée de l’une de ces clés peut forger une telle URL. Les profils de référence ne donnent aucun jeu de clés à Storage : il vérifie les URL signées avec le seul secret JWT, et quiconque détient ce secret contrôle déjà l’instance. Les versions publiées après v0.50.0 fixent un jeu vide sur `storage` dans le profil full, pour qu’une clé ajoutée plus tard pour un autre service n’atteigne pas Storage. En v0.50.0 ou antérieure, la commande ci-dessous doit afficher `no key set` ou `{"keys":[]}` ; sinon, ajoutez le bloc ci-dessous au `compose.full.yml` de votre répertoire de release actuel, puis lancez `compose up -d --wait storage`. Storage jusqu’à la 1.89.9 incluse permet aussi à une URL d’envoi S3 présignée de copier n’importe quel objet (GHSA-3m3f-pjv4-x2fp) ; `self-hosted/v0.8.4` fournit Storage 1.89.12 et le profil full désactive le protocole S3. Si vous exploitez votre propre Supabase pour le profil managed, passez Storage en 1.105.1 ou ultérieure, qui corrige les deux. Un projet Supabase Cloud reçoit les correctifs de Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

Auth avant la 2.200.0 accepte les jetons de son propre serveur OAuth 2.1 sur des points d’accès réservés à la session de l’utilisateur (GHSA-3vm6-7667-4q5h). Une application autorisée par l’utilisateur pouvait alors modifier les données de son compte et, dans certaines configurations, son mot de passe. La première version officielle de Supabase qui contient le correctif est `self-hosted/v0.8.7`. Une instance n’est exposée que si ce serveur OAuth est activé. Il est désactivé par défaut et minddy ne l’utilise pas : les agents connectés par MCP passent par le serveur OAuth de l’application. Les versions publiées après v0.50.0 le gardent désactivé dans le profil full et sur l’instance locale. En v0.50.0 ou antérieure, dans le profil full, la commande ci-dessous doit afficher `false` ou `not set` ; sinon, ajoutez le bloc ci-dessous au `compose.full.yml` de votre répertoire de release actuel, puis lancez `compose up -d --wait auth`. Les jetons déjà émis restent valides jusqu’à l’expiration du délai `JWT_EXPIRY`. Si vous exploitez votre propre Supabase pour le profil managed, passez Auth en 2.200.0 ou ultérieure, ou gardez son serveur OAuth désactivé. Un projet Supabase Cloud reçoit le correctif de Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

Auth avant la 2.199.0 peut livrer un compte qui a une adresse e-mail et un numéro de téléphone dont un seul est confirmé (GHSA-r7g6-jjgr-mh3q) : une inscription avec celui qui ne l’est pas ouvre le compte sans son mot de passe. La première version officielle de Supabase qui contient le correctif est `self-hosted/v0.8.6`. minddy ne crée jamais un tel compte. L’API d’administration d’Auth, Studio, une requête SQL ou la liaison manuelle de comptes peuvent le faire. La liaison manuelle est désactivée par défaut, et les versions publiées après v0.50.0 la gardent désactivée dans le profil full et sur l’instance locale. Dans le profil full, lancez les commandes ci-dessous. En v0.50.0 ou antérieure, la première doit afficher `false` ou `not set` ; sinon, ajoutez-la avec la valeur `"false"` au `compose.full.yml`, à côté de `GOTRUE_OAUTH_SERVER_ENABLED` comme ci-dessus, puis lancez `compose up -d --wait auth`. Tant qu’Auth est antérieur à la 2.199.0, la seconde doit afficher `0` ; sinon, vérifiez l’adresse ou le numéro non confirmé de chaque compte auprès de son titulaire, puis confirmez ou supprimez cette adresse ou ce numéro. Si vous exploitez votre propre Supabase pour le profil managed, passez Auth en 2.199.0 ou ultérieure. Un projet Supabase Cloud a déjà le correctif.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Les versions officielles de Supabase jusqu’à `self-hosted/v0.8.7` incluse fournissent PostgreSQL 17.6, touché par CVE-2026-6460 : un rôle de base de données capable de créer des objets peut exécuter du code sur le serveur de base de données. À partir de la v0.40.0, les versions épinglent l’image corrigée `supabase/postgres:17.12.0.000` sur `db` dans le profil full. Elle reste en PostgreSQL 17 : les données existantes démarrent telles quelles, sans conversion. En v0.30.1 ou antérieure, faites une sauvegarde scellée, ajoutez la ligne `image` ci-dessous sous `db` dans le `compose.full.yml` de votre répertoire de release actuel, puis lancez `compose up -d --wait`.

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc "select e.extname from pg_extension e join pg_available_extensions a on a.name = e.extname where a.default_version <> e.extversion"
compose exec db psql -U postgres -Atc "alter extension supabase_vault update"
```

La première commande doit afficher 17.12 ou ultérieure. La deuxième liste les extensions à mettre à jour ; depuis 17.6, elle liste `supabase_vault`, que la troisième commande met à jour. Si vous exploitez votre propre Supabase pour le profil managed, passez PostgreSQL en 17.12 ou ultérieure (15.20 en PostgreSQL 15). Un projet Supabase Cloud se met à jour depuis son tableau de bord dès que Supabase propose la 17.12.

## Distinguer les opérations managed et source {#managed-source}

OCI managed suit la même succession d’environnement cible protégé et d’image, avec accès sauvegarde/migration base et Storage contrôlé par le fournisseur plutôt que des services backend locaux. Depuis les sources, construisez le tag cible, bloquez les écritures API publiques, réalisez une sauvegarde logique/fournisseur, appliquez bootstrap avec le code cible et démarrez la production derrière la maintenance. Ne remplacez pas un serveur OCI par un processus source pour le valider. Ne démarrez pas l’ancien code sur un schéma changé sans garantie explicite de compatibilité.


Les commandes Compose locales de la procédure source suivante concernent uniquement un backend contrôlé par l’opérateur. Avec Supabase géré, remplacez arrêt/démarrage du backend et accès aux migrations par les opérations prises en charge du fournisseur ; conservez l’environnement minddy protégé et le backup fournisseur complet, puis démarrez l’application cible vérifiée.


Pour la procédure source, définissez `MINDDY_REPO` sur le dépôt source versionné, `SUPABASE_COMPOSE_DIR` sur le backend contrôlé décrit dans [le contexte de backup logique](/fr/documentation/backups-and-restoration#outage), `TO_TAG` sur le prochain tag réellement publié et vérifié, et `TARGET_RELEASE_DIR` sur son checkout distinct déjà compilé. Fournissez en privé les variables de base et API publique correspondantes. Après bootstrap et vérification, démarrez la cible avec `pnpm start` ou votre superviseur existant derrière la maintenance ; ne rouvrez qu’après les contrôles suivants.

```bash
test "$(git -C "$TARGET_RELEASE_DIR" rev-parse HEAD)" = \
  "$(git -C "$MINDDY_REPO" rev-parse "${TO_TAG}^{commit}")"
test -d "$TARGET_RELEASE_DIR/.next"
cd "$SUPABASE_COMPOSE_DIR"
docker compose up -d storage imgproxy
cd "$TARGET_RELEASE_DIR"
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
curl --fail --silent --show-error "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/health"
```

## Serveurs gérés par minddyctl {#minddyctl}

Un serveur installé avec [une seule commande](/fr/documentation/installation#one-command) garde sa configuration dans `/etc/minddy` et sa release sous `/opt/minddy/current`. Il se met à jour avec un bouton ou une commande ; les procédures ci-dessus concernent les instances que `minddyctl` ne gère pas.

Dans la [console d’administration](/fr/documentation/instance-administration#instance-health), l’onglet **Instance** a une section **Mises à jour**. Quand une release est sortie, elle affiche **Mise à jour disponible** avec un lien vers les notes de version. **Mettre à jour** demande une confirmation et votre code de double authentification, puis l’agent de l’hôte lance la mise à jour : la section affiche chaque étape, et la page revient dès que la nouvelle version répond. **Dernière mise à jour** indique ensuite comment elle s’est terminée. Sur le serveur, la même mise à jour tient en une commande ; `--check` indique seulement quelle release vient ensuite :

```bash
sudo minddyctl update --check
sudo minddyctl update
```

`minddyctl update` télécharge la release et vérifie sa signature comme le fait l’installateur, puis contrôle le passage avec la table de compatibilité de la release. Il sauvegarde le serveur avec [`minddyctl backup`](/fr/documentation/backups-and-restoration#minddyctl), écrit les nouvelles empreintes d’images dans `/etc/minddy/minddy.env`, télécharge les images, applique les migrations et démarre la nouvelle version. Il termine en vérifiant que l’application répond avec cette version.

Les releases s’installent une par une : `update` passe à la release qui suit celle installée, jamais au-delà. Relancez-le pour chaque release jusqu’à la plus récente. `--to` nomme explicitement la release suivante et refuse toute autre. Quand la release suivante déplace les fichiers Supabase officiels du profil complet, `update` s’arrête avant de changer quoi que ce soit ; les notes de cette release donnent les étapes.

Si une étape échoue avant que la nouvelle release soit en place, rien n’a changé et la version installée continue de tourner. Si la nouvelle version ne démarre pas ou ne répond pas, `minddyctl` remet les fichiers et la configuration de la release précédente et la redémarre, avec les mêmes données : les migrations de chaque release restent compatibles avec la release précédente. Pour revenir en arrière à la main après une mise à jour réussie, lancez `sudo minddyctl rollback`. Si la release précédente ne fonctionne pas non plus avec les données, restaurez la sauvegarde prise avant la mise à jour avec [`minddyctl restore`](/fr/documentation/backups-and-restoration#minddyctl-restore).

Dans le profil full, `minddyctl up` et `minddyctl update` ajoutent aussi les [clés de signature des sessions](#full) à `/etc/minddy/minddy.env` s’il n’en contient pas. Un retour arrière remet la configuration enregistrée avant la mise à jour, sans ces clés : chaque navigateur renouvelle alors sa session une fois, sans nouvelle connexion.

Sur un serveur dont `minddyctl` n’a pas encore de commande `update`, lancez l’installateur avec `--update`. Il vérifie et place la release la plus récente, ou celle que nomme `MINDDY_VERSION`, puis lance le `minddyctl update` de cette release :

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Réinstaller sans `--update` ne change jamais la release d’un serveur installé. La même commande termine une installation de la v0.60.0, dont l’installateur s’arrête avant la phrase secrète des sauvegardes, la sauvegarde quotidienne et l’agent de l’hôte : elle passe le serveur à la dernière release et les met en place.

Une instance installée depuis les sources peut passer sous la gestion de `minddyctl` sans réinstallation. Son environnement protégé doit être `/etc/minddy/minddy.env` (mode `0600`) ; déplacez-le d’abord s’il se trouve ailleurs. Lancez l’installateur avec `--adopt` : il vérifie et place les fichiers de la release, puis adopte l’instance au lieu de poser les questions d’installation. L’application garde la version que `MINDDY_IMAGE` épingle dans l’environnement. Pour le profil full, `--supabase-dir` désigne le répertoire officiel de Supabase qui contient `docker/volumes`. Redémarrez ensuite la pile depuis les fichiers de la release, puis vérifiez-la :

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

Le projet Compose garde son nom : `up` recrée donc les mêmes conteneurs et conserve leurs données. `adopt` vérifie les variables requises, écrit `minddy.env.app` et `minddyctl.conf` et ne modifie rien d’autre. Désormais, Compose lit les fichiers de cette release dans `/opt/minddy/current`.

Sur le profil full, Auth signe les sessions avec une clé propre à l’instance. Les versions publiées après v0.60.2 permettent de la remplacer ; faites-le une fois par an. L’API s’arrête environ une seconde, les mises à jour en direct quelques-unes de plus, et personne n’est déconnecté :

```bash
sudo minddyctl signing-key rotate
# Une heure plus tard, quand les jetons d’accès de l’ancienne clé ont expiré :
sudo minddyctl signing-key retire
```

`rotate` signe les nouvelles sessions avec une nouvelle clé et accepte encore celles de l’ancienne ; `retire` y met fin. Aucune des deux ne remplace `JWT_SECRET` : si `/etc/minddy/minddy.env` ou une sauvegarde déchiffrée a fuité, elles ne suffisent pas.

## Vérifier le résultat {#verify}

Exécutez doctor en maintenance avant entrée publique/jobs, puis normalement après réouverture. Connectez-vous, vérifiez identifiants de projets/tickets conservés, créez et modifiez des données de démonstration, transférez une pièce jointe et comparez son SHA-256, puis testez Realtime et un job inoffensif. Une clé d’intégration révoquée doit toujours échouer. Relevez digest d’image et historique de migrations. En cas d’échec, gardez la pile fautive arrêtée ; un rollback incompatible restaure l’ensemble antérieur sur cible vierge. Aucune migration inverse n’est générée.
