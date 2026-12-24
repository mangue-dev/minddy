---
{
  "id": "backups-and-restoration",
  "locale": "fr",
  "title": "Sauvegardes et restauration",
  "shareHighlights": [
    {
      "text": "Sauvegardes",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Sauvegarder un serveur minddyctl sans l’arrêter et le restaurer sur le même serveur ou un nouveau, ou conserver à la main base, Storage, configuration et clés et les restaurer sur une cible vierge.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H11",
    "H12",
    "H14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "content/knowledge/self-hosting-operations.md"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-654: #minddyctl-continuous and #minddyctl-restore-moment, checked against deploy/self-hosted/minddyctl, compose.continuous.yml and continuous-backup.mjs; turned on, restored to a chosen moment, restored to the last change and restored from an archive on a disposable server; no screenshot in scope); agent:claude-code (MIN-1222: the restore sequence compiles the offline main function only for a release up to 0.50 and no longer starts imgproxy, checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: new minddyctl section checked against deploy/self-hosted/minddyctl, install.sh, scripts/self-hosting-ops.mjs and scripts/self-hosting-backup.mjs, their unit tests with stub commands and the CI integration test that backs up, restores and verifies against the Supabase CLI stack; no backup or restore run on a real server; no screenshot in scope); agent:claude-code (MIN-1143: example MINDDY_ENV_FILE aligned on the installer default /etc/minddy/minddy.env from scripts/self-hosting-install.mjs; command change only; no screenshot in scope); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, translated from en in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (fr MIN-1145 new minddyctl section translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (fr MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "update-an-instance"
  ],
  "aliases": [
    "back-up-the-reference-instance",
    "self-hosting-operations",
    "logical-and-provider-backups",
    "restore-and-roll-back"
  ],
  "tags": [
    "Sauvegarder et restaurer un serveur installé avec minddyctl",
    "Sauvegarder à froid le profil full sur fichiers",
    "Créer une sauvegarde logique ou gérée par le fournisseur",
    "Restaurer un ensemble complet sur une cible vierge"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/fr/restore-and-roll-back-flow.svg",
      "alt": "Schéma: Sauvegarde complète hors serveur vérifiée. Cible vierge isolée et versions correspondantes. Restaurer ensemble base, octets et clés. Vérifier compte, contenu et fichiers avant ouverture.",
      "caption": "Lisez les étapes dans cet ordre. Sauvegarde complète hors serveur vérifiée. Cible vierge isolée et versions correspondantes. Restaurer ensemble base, octets et clés. Vérifier compte, contenu et fichiers avant ouverture.",
      "revision": 13,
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
            "title": "Sauvegarde complète hors serveur vérifiée"
          },
          {
            "title": "Cible vierge isolée et versions correspondantes"
          },
          {
            "title": "Restaurer ensemble base, octets et clés"
          },
          {
            "title": "Vérifier compte, contenu et fichiers avant ouverture"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "restore-and-roll-back-flow"
  ]
}
---

Une sauvegarde récupérable conserve ensemble la base de données, les octets bruts de Storage, la configuration, les clés de chiffrement et la release applicative. Choisissez la procédure filesystem, logique ou fournisseur adaptée au profil installé, conservez l’ensemble hors serveur et répétez sa restauration sur une cible vierge avant de vous y fier. Une restauration peut perdre les écritures postérieures à la sauvegarde.

## Sauvegarder et restaurer un serveur installé avec minddyctl {#minddyctl}

Un serveur installé avec [une seule commande](/fr/documentation/installation#one-command) se sauvegarde chaque nuit sans s’arrêter. Chaque sauvegarde est une archive chiffrée qui contient la base de données, les fichiers de Storage, la configuration de `/etc/minddy` et les clés qui ouvrent les données : `MINDDY_DATA_ROOT_KEY` et le secret JWT. La base est lue depuis un seul instantané : votre équipe continue de travailler pendant la sauvegarde, et l’archive correspond à un seul instant. Les procédures des sections suivantes restent valables pour les instances installées depuis les sources, et en dernier recours.

### Sauvegarder maintenant {#minddyctl-backup}

```bash
sudo minddyctl backup
```

L’archive est écrite dans `/var/lib/minddy/backups`. Son nom porte sa date et la release qui l’a produite, par exemple `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Définissez `MINDDY_BACKUP_DIR` dans `/etc/minddy/backup.env` pour l’écrire ailleurs. Avant de commencer, la sauvegarde vérifie l’espace libre et s’arrête si le disque ne peut pas contenir environ deux fois la base plus les fichiers de Storage. Une sauvegarde qui échoue se termine avec un code non nul, affiche la raison et l’enregistre dans `/var/lib/minddy/status/backup.json`. Les sauvegardes planifiées écrivent aussi dans `journalctl -u minddy-backup`.

Avec le profil managed, l’archive ne contient que la configuration et les clés. La base de données et les fichiers restent dans votre projet Supabase : comptez sur ses sauvegardes pour eux.

### Conserver la phrase secrète {#minddyctl-passphrase}

Les archives sont chiffrées avec une phrase secrète (AES-256-GCM, avec une clé dérivée par scrypt). L’installateur vous la demande, ou en génère une si vous appuyez sur Entrée, et l’enregistre dans `/etc/minddy/backup.passphrase` avec le mode `0600`. Gardez-en une copie hors du serveur, dans un gestionnaire de mots de passe par exemple. Personne ne peut lire une archive sans elle, et une restauration sur un nouveau serveur en a besoin. Pour la changer :

```bash
sudo minddyctl backup passphrase
```

Les nouvelles archives utilisent la nouvelle phrase secrète. Les archives plus anciennes gardent la précédente : conservez-la jusqu’à leur expiration.

### Planification, rétention et copie hors du serveur {#minddyctl-schedule}

L’installation active une sauvegarde quotidienne à 03:30 avec le minuteur systemd `minddy-backup.timer`. Elle peut démarrer jusqu’à 10 minutes plus tard, et elle s’exécute au démarrage suivant si le serveur était éteint à cette heure-là. Pour changer l’heure, la désactiver ou voir la prochaine exécution :

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

Sur un hôte sans systemd, lancez `minddyctl backup` depuis votre propre planificateur. Après chaque sauvegarde, minddy garde l’archive la plus récente de chacun des 7 derniers jours qui en ont une et de chacune des 4 dernières semaines, et supprime les autres. Définissez `MINDDY_BACKUP_KEEP_DAILY` et `MINDDY_BACKUP_KEEP_WEEKLY` dans `/etc/minddy/backup.env` pour en garder plus ou moins.

Ces archives sont sur le disque du serveur et disparaissent avec lui. Pour copier chaque archive dans un bucket compatible S3, ajoutez la destination à `/etc/minddy/backup.env` :

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

L’adresse doit utiliser `https://`. Une copie qui échoue fait échouer la sauvegarde. La rétention ne supprime que les archives du serveur : définissez une règle d’expiration sur le bucket pour les copies.

### Envoyer chaque modification dans le bucket {#minddyctl-continuous}

Avec le profil complet, minddy peut aussi envoyer les modifications dans le bucket tout au long de la journée. Si le serveur est perdu, il manque à la base environ 5 minutes de modifications au plus, au lieu d’une journée, et vous pouvez la ramener à un instant choisi. Renseignez les valeurs `MINDDY_BACKUP_S3_` ci-dessus, puis activez l’envoi :

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` télécharge WAL-G depuis GitHub, vérifie que le bucket accepte un fichier chiffré, puis redémarre la base : minddy ne répond pas pendant environ 20 secondes. Le serveur envoie ensuite les modifications de la base au moins toutes les 5 minutes, les nouveaux fichiers de Storage toutes les heures et une copie de la base chaque nuit. Tout est chiffré avant de quitter le serveur.

Lancez `sudo minddyctl backup` juste après l’activation, et conservez cette archive et sa phrase secrète hors du serveur. L’archive contient la clé qui ouvre le contenu du bucket, et une restauration sur un nouveau serveur part d’une archive : gardez donc aussi la sauvegarde quotidienne.

minddy garde au moins les 21 derniers jours et supprime ce qui est plus ancien. Pour changer cette durée, définissez `MINDDY_BACKUP_CONTINUOUS_DAYS` dans `/etc/minddy/backup.env`, de 7 à 365, puis lancez `sudo minddyctl up`. Si le bucket a une règle d’expiration, limitez-la aux archives, dont le nom commence par `minddy/minddy-` avec le préfixe ci-dessus. Une règle qui couvre aussi le dossier `continuous/` rend les restaurations impossibles.

Tant que le bucket ne répond pas, les modifications attendent sur le disque du serveur : jusqu’à 5 Go par jour sur un serveur peu actif, davantage sur un serveur très utilisé. L’onglet **Instance** de l’administration affiche **En retard** quand l’une d’elles attend depuis plus de dix minutes.

### Vérifier une archive {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

La vérification déchiffre l’archive et contrôle le SHA-256 de chaque fichier. Elle restaure la base dans un conteneur PostgreSQL jetable sans accès au réseau, compare les tables et leur nombre de lignes avec l’archive et contrôle la dernière migration. Elle ouvre ensuite un échantillon des clés de données stockées avec la `MINDDY_DATA_ROOT_KEY` archivée. L’instance en service n’est pas touchée. Le résultat est écrit dans `/var/lib/minddy/status/verify.json`. Vérifiez une archive après la première sauvegarde planifiée et après chaque changement de phrase secrète.

### Restaurer sur le même serveur {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Tapez `RESTORE` pour confirmer, ou ajoutez `--yes` dans un script. minddy s’arrête pendant la restauration, et les modifications faites après la sauvegarde sont perdues. La commande vérifie l’archive avant de changer quoi que ce soit. Elle met de côté la base et les fichiers de Storage actuels dans `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` et garde la configuration actuelle sous `/etc/minddy/minddy.env.before-restore-<date>`. Elle démarre ensuite une nouvelle base, applique les migrations jusqu’à la dernière de l’archive, charge toutes les lignes en une seule transaction et compare le nombre de lignes avec l’archive. Enfin, elle applique les migrations plus récentes, remet les fichiers de Storage en place et démarre minddy. Supprimez les dossiers `before-restore` une fois l’instance vérifiée.

La restauration refuse une archive produite par une release plus récente de minddy ou avec une autre version de Supabase. Restaurez-la avec la release indiquée dans son nom de fichier, puis mettez à jour.

### Revenir à un instant choisi {#minddyctl-restore-moment}

Avec les [sauvegardes continues](#minddyctl-continuous), indiquez une date et une heure avec leur fuseau, `Z` pour UTC ou un décalage comme `+01:00`, ou `latest` pour la dernière modification :

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Toutes les modifications de la base faites après cet instant sont perdues. minddy continue de fonctionner pendant le téléchargement et s’arrête pendant qu’il rejoue les modifications. Les fichiers de Storage supprimés depuis cet instant sont remis en place, et ceux ajoutés depuis restent. La base remplacée est mise de côté dans `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>` : supprimez ce dossier une fois l’instance vérifiée. Si les modifications ne peuvent pas être rejouées, la base actuelle revient.

Sur un nouveau serveur de même architecture de processeur, restaurez d’abord une archive, comme décrit ci-dessous. À la fin, la commande affiche la commande `minddyctl restore --to latest --from` qui rejoue les modifications faites après cette archive.

Après une restauration, les sauvegardes continuent dans un nouveau dossier sous `continuous/` dans le bucket. Supprimez vous-même le dossier précédent quand vous n’avez plus besoin de revenir à un instant qu’il couvre.

### Restaurer sur un nouveau serveur {#minddyctl-new-server}

Suivez cette procédure quand le serveur est perdu, ou pour déplacer minddy sur un autre serveur. Copiez l’archive et le fichier de la phrase secrète sur le nouveau serveur, par exemple dans `/root`. Installez ensuite la release indiquée dans le nom de l’archive avec `--restore`, au lieu de répondre aux questions d’installation :

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

L’installateur vérifie et place la release comme pour une installation, puis restaure la configuration, la base et les fichiers. La phrase secrète devient celle de ce serveur, et la sauvegarde quotidienne est activée. La configuration restaurée garde l’adresse de l’instance : faites pointer son nom DNS vers le nouveau serveur, et Caddy obtient le certificat dès que le nom est résolu. Connectez-vous et téléchargez une pièce jointe avant d’ouvrir l’instance à votre équipe.

## Sauvegarder à froid le profil full sur fichiers {#back-up-the-reference-instance}

Sur un serveur installé avec minddyctl, utilisez plutôt [`minddyctl backup`](#minddyctl-backup) : cette copie à froid n’y sert qu’en dernier recours. Cette procédure Linux concerne uniquement full avec le stockage sur fichiers du Supabase officiel épinglé. La restauration physique exige la même architecture CPU et l’image PostgreSQL exacte. Supabase géré, S3 et déploiements source utilisent la procédure logique ou fournisseur. Annoncez une interruption des écritures et arrêtez les workers externes. Gardez la destination chiffrée, assez grande et hors des données actives. N’utilisez jamais `down --volumes` sur la source. La sauvegarde réunit base, Auth, métadonnées et octets Storage, migrations, politiques, clés Vault, configuration et identités de version.

### Définir le contexte Compose installé {#context}

Remplacez les chemins et la version d’exemple par ceux de l’instance installée. Réglez `MODE=full`. Conservez tout override de restauration dans chaque commande Compose. N’utilisez pas le `docker compose` amont seul : il omet l’overlay minddy et l’environnement protégé. N’exécutez pas cet environnement comme script et ne l’affichez pas. La séquence suivante arrête tous les services avant de copier les fichiers PostgreSQL.

```bash
set -euo pipefail
export MODE=full
export CURRENT_RELEASE_DIR=/srv/minddy/releases/vX.Y.Z
export SUPABASE_DIR=/srv/minddy/supabase
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
compose() {
  local files=()
  if [ "$MODE" = full ]; then
    files+=(-f "$SUPABASE_DIR/docker/docker-compose.yml")
  fi
  files+=(-f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.$MODE.yml")
  if [ -n "${RESTORE_OVERRIDE:-}" ]; then
    files+=(-f "$RESTORE_OVERRIDE")
  fi
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
compose ps
```

### Sceller l’ensemble cohérent {#backup}

Exécutez la copie à froid ci-dessous pendant que les écritures restent arrêtées. Elle relève identités du code et des images, archive données amont et volume de clés `db-config`, puis conserve fichiers de déploiement et environnement. L’absence de `db-config` impose l’arrêt de la procédure. Gardez les assets et digests OCI et l’image de base par digest pour restaurer. Une sauvegarde regroupant racine et texte chiffré dépend de son chiffrement externe et de ses contrôles d’accès pour rester confidentielle.

```bash
export BACKUP_DIR="$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR"
compose ps --format json > "$BACKUP_DIR/services.json"
compose images --format json > "$BACKUP_DIR/images.json"
git -C "$CURRENT_RELEASE_DIR" rev-parse HEAD > "$BACKUP_DIR/source-commit.txt"
git -C "$SUPABASE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
DB_CONTAINER="$(compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
test -n "$DB_CONFIG_VOLUME"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/postgres-image-id.txt"
STORAGE_CONTAINER="$(compose ps -q storage)"
test -n "$STORAGE_CONTAINER"
STORAGE_VOLUME="$(docker inspect "$STORAGE_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/storage"}}{{.Name}}{{end}}{{end}}')"
compose stop
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
if [ -n "$STORAGE_VOLUME" ]; then
  docker run --rm --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$STORAGE_VOLUME,dst=/objects,readonly" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /objects . \
    > "$BACKUP_DIR/storage-volume.tar.gz"
fi
tar -C "$CURRENT_RELEASE_DIR" -czf "$BACKUP_DIR/deployment.tar.gz" deploy/self-hosted
if [ -n "${RESTORE_OVERRIDE:-}" ]; then
  install -m 0600 "$RESTORE_OVERRIDE" "$BACKUP_DIR/source-volume-override.yml"
fi
sudo chown "$(id -u):$(id -g)" "$BACKUP_DIR/supabase-docker.tar.gz"
(
  cd "$BACKUP_DIR"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --check SHA256SUMS
)
```

### Vérifier le résultat {#verify}

Copiez l’ensemble scellé vers un disque ou hôte indépendant et vérifiez `SHA256SUMS` sur cette destination. Une deuxième copie sur le même hôte ne protège pas contre sa perte. Conservez le stockage des certificats TLS séparément si votre politique l’exige. Pour une simple sauvegarde, redémarrez avec `compose up -d --wait` après contrôle de la copie. Avant de déclarer celle-ci utilisable, restaurez sur cible vierge isolée, connectez-vous avec MFA, inspectez les tickets conservés et téléchargez des pièces jointes avec SHA-256 identique. Gardez les clés historiques correspondantes.

La commande de sauvegarde froide détecte aussi un volume nommé de Storage filesystem et archive ses octets séparément. Un montage de dossier reste couvert par `supabase-docker.tar.gz`. Aucun des deux cas ne couvre un backend S3 ou fournisseur.

## Créer une sauvegarde logique ou gérée par le fournisseur {#logical-and-provider-backups}

Cette procédure concerne les déploiements source, bases gérées et Storage personnalisé. Les commandes de base, Storage brut et proxy doivent viser la même instance installée. `self-host:backup`, `self-host:update` et `self-host:restore` sont des contrôles préalables en lecture seule, pas des actions de sauvegarde, déploiement ou restauration. Une sauvegarde complète contient PostgreSQL avec auth, métadonnées storage et migrations, octets Storage bruts, configuration et clés protégées et identités exactes du code/Supabase à un point cohérent sans écriture.

### Supabase géré par un fournisseur {#provider}

Pour Supabase géré par un fournisseur, consignez le projet, la version de base, l’identifiant du backup ou snapshot et son point de récupération. Fermez minddy, les workers et les écritures planifiées, puis utilisez les contrôles de cohérence ou maintenance pris en charge par le fournisseur pour Auth, PostgREST et Storage directs. S’ils sont indisponibles, consignez cette limite : arrêter l’application seule ne suffit pas. Utilisez les exports SQL ci-dessous uniquement si le rôle de base et le fournisseur les permettent, avec Auth, métadonnées Storage, historique des migrations et policies gérées. Préservez séparément les octets bruts par export pris en charge ou snapshot immuable du backend. Conservez l’environnement protégé et les clés minddy ainsi que les réglages Auth/SMTP, URL, proxy et jobs sous votre contrôle. Les rôles de plateforme et clés `pgsodium` peuvent appartenir au fournisseur : ne les présentez pas comme des fichiers locaux. Les blocs `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` et tar filesystem suivants concernent uniquement un backend Supabase contrôlé par l’opérateur. Validez la restauration complète chez le fournisseur sur un projet vide distinct avant de vous fier à la copie. Aucun backup/restore fournisseur n’a été exécuté pour cette révision.

### Bloquer les écritures et exporter SQL {#outage}

Fermez application, workers, planificateur et API publique Supabase. Les écritures directes PostgREST et Storage restent possibles si seule l’application s’arrête. Définissez `SUPABASE_DB_URL` en privé, `FROM_TAG` sur le tag de la release actuellement installée et `BACKUP_DIR` sur une nouvelle destination chiffrée. Lancez les exports SQL avec les outils de la version choisie. Vérifiez que chaque fichier SQL est non vide et `data.sql` contient les sections `COPY` de `auth.users`, `storage.objects` et tables applicatives. L’export de schéma ordinaire omet les migrations : ses deux exports séparés sont obligatoires. Gardez les politiques Storage et Realtime gérées.

```bash
set -euo pipefail
export MINDDY_REPO=/srv/minddy/source
export MINDDY_CURRENT_DIR=/srv/minddy/current
export SUPABASE_COMPOSE_DIR=/srv/supabase/docker
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
export FROM_TAG=v0.11.0
```

```bash
export BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)-${FROM_TAG}"
export BACKUP_DIR="$BACKUP_ROOT/$BACKUP_ID"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR/database" "$BACKUP_DIR/config"
git -C "$MINDDY_CURRENT_DIR" rev-parse HEAD > "$BACKUP_DIR/minddy-commit.txt"
git -C "$MINDDY_CURRENT_DIR" describe --tags --always --dirty > "$BACKUP_DIR/minddy-version.txt"
cd "$SUPABASE_COMPOSE_DIR"
git -C "$SUPABASE_COMPOSE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
docker compose images > "$BACKUP_DIR/supabase-images.txt"
docker compose ps > "$BACKUP_DIR/supabase-services.txt"
```

```bash
cd "$MINDDY_REPO"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/data.sql" --use-copy --data-only \
  -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_data.sql" --use-copy --data-only \
  --schema supabase_migrations
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At \
  -f scripts/export-managed-policies.sql \
  > "$BACKUP_DIR/database/managed_policies.sql"
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc "
  select jsonb_build_object(
    'auth.users', (select count(*) from auth.users),
    'public.projects', (select count(*) from public.projects),
    'public.issues', (select count(*) from public.issues),
    'public.attachments', (select count(*) from public.attachments),
    'storage.buckets', (select count(*) from storage.buckets),
    'storage.objects', (select count(*) from storage.objects)
  )::text
" > "$BACKUP_DIR/database/counts.json"
```

### Conserver les octets et la configuration {#bytes}

Pour Storage sur fichiers sous votre contrôle, arrêtez storage et `imgproxy` après l’export SQL et archivez le répertoire brut avec propriétaires numériques, ACL et attributs étendus. Pour S3, créez un snapshot ou une version brute immuable. Ne restaurez jamais via `/storage/v1/s3` : les métadonnées entreraient en conflit. Les fournisseurs gérés contrôlent rôles et fichiers de plateforme ; employez leur procédure officielle et relevez sa portée. Copiez en privé configurations applicative/Supabase, proxies, jobs, modèles Auth, SMTP et éventuelle racine `pgsodium`. Incluez `MINDDY_DATA_ROOT_KEY` et secrets conservés. Le SQL ne contient pas les octets des pièces jointes.

Pour le backend épinglé contrôlé par l’opérateur, conservez le volume `db-config` complet plutôt que le seul fichier `pgsodium_root.key`. Le helper ci-dessous préserve propriétaires numériques, permissions, ACL et attributs étendus ; gardez son image PostgreSQL exacte pour la récupération. Un autre montage de clés exige une procédure propre au backend et vérifiée. N’omettez pas les clés et ne supposez pas qu’une nouvelle racine permet de lire les données Vault restaurées.

```bash
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/config/minddy.env"
install -m 0600 "$SUPABASE_COMPOSE_DIR/.env" "$BACKUP_DIR/config/supabase.env"
tar --exclude='./volumes' --exclude='./.git' \
  -C "$SUPABASE_COMPOSE_DIR" \
  -czf "$BACKUP_DIR/config/supabase-compose.tar.gz" .
cd "$SUPABASE_COMPOSE_DIR"
DB_CONTAINER="$(docker compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/config/postgres-image-id.txt"
if [ -z "$DB_CONFIG_VOLUME" ]; then
  echo "This key mount needs a verified backend-specific backup and restore procedure." >&2
  exit 1
fi
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /keys . \
  > "$BACKUP_DIR/config/db-config.tar.gz"
```

```bash
cd "$SUPABASE_COMPOSE_DIR"
docker compose stop storage imgproxy
test -d "$SUPABASE_COMPOSE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$SUPABASE_COMPOSE_DIR/volumes" \
  -czf "$BACKUP_DIR/storage-files.tar.gz" storage
tar -tzf "$BACKUP_DIR/storage-files.tar.gz" > "$BACKUP_DIR/storage-files.list"
cd "$BACKUP_DIR"
find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
```

### Vérifier le résultat {#logical-and-provider-backups-verify}

Générez et vérifiez `SHA256SUMS` sur l’ensemble complet, chiffrez-le, copiez-le hors serveur et vérifiez à nouveau. Relevez versions, images, nombre d’objets et empreintes de fichiers témoins. Réussir l’export ne prouve pas la restauration. Répétez celle-ci sur cible vierge avec les versions et configurations sauvegardées avant de vous fier à l’ensemble ; indiquez explicitement les limites du fournisseur.

## Restaurer un ensemble complet sur une cible vierge {#restore-and-roll-back}

Restaurez une archive produite par `minddyctl backup` avec [`minddyctl restore`](#minddyctl-restore), sur le même serveur ou [sur un nouveau](#minddyctl-new-server). La restauration détruit les données de sa cible et ne fusionne rien. Récupérez la sauvegarde scellée hors serveur, vérifiez `SHA256SUMS` et gardez la source intacte. Arrêtez entrée publique cible, planificateur et workers externes. Le full physique exige architecture sauvegardée et image PostgreSQL exacte. Récupérez tag source et Supabase épinglé dans de nouveaux dossiers et installez les dépendances figées. Vérifiez l’absence de répertoire de données de base, objets Storage et volume `db-config` cibles. Ne lancez ni installation ordinaire ni bootstrap sur cette cible physique vide.


![Schéma: Sauvegarde complète hors serveur vérifiée. Cible vierge isolée et versions correspondantes. Restaurer ensemble base, octets et clés. Vérifier compte, contenu et fichiers avant ouverture.](/documentation/fr/restore-and-roll-back-flow.svg)

### Restaurer les fichiers du profil full {#physical}

Utilisez la séquence physique complète avec chemins et noms de volumes nouveaux. Elle retire les conteneurs source arrêtés sans effacer leurs volumes, restaure PostgreSQL froid et Storage ensemble, récupère `db-config` avec l’image sauvegardée et compare cette image avant démarrage. Modifiez uniquement chemins cibles, origines publiques et redirections Auth dans l’environnement restauré protégé. Gardez JWT, mots de passe, Vault, clés applicatives et identité de version/image. Conservez `RESTORE_OVERRIDE` pour chaque opération : l’omettre peut sélectionner les volumes source. Pour une version jusqu’à la 0.50, recompilez d’abord la fonction principale hors ligne ; démarrez ensuite dépendances et application, puis vérifiez la maintenance avant ouverture.


Avant le premier `compose down`, définissez [le contexte Compose installé de l’instance source](/fr/documentation/backups-and-restoration#context), avec son éventuel override existant.

Si `storage-volume.tar.gz` existe, restaurez-le dans un nouveau volume Linux nommé et raccordez ce volume précis avec l’override de restauration persistant avant de démarrer Storage. La protection de cible vide s’applique aussi à ce volume.

```bash
compose down
export CURRENT_RELEASE_DIR=/srv/minddy/releases/saved-source
export SUPABASE_DIR=/srv/minddy/supabase-restored
export MINDDY_ENV_FILE=/etc/minddy/restored.env
export RESTORE_OVERRIDE=/etc/minddy/restore-volumes.yml
export RESTORE_DB_CONFIG=minddy-restored-db-config
(cd "$BACKUP_DIR"; sha256sum --check SHA256SUMS)
test ! -d "$SUPABASE_DIR/docker/volumes/db/data"
test -z "$(find "$SUPABASE_DIR/docker/volumes/storage" -type f -print -quit 2>/dev/null)"
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing restore volume." >&2
  exit 1
fi
sudo tar --numeric-owner --acls --xattrs -xzf "$BACKUP_DIR/supabase-docker.tar.gz" \
  -C "$SUPABASE_DIR"
install -m 0600 "$BACKUP_DIR/instance.env" "$MINDDY_ENV_FILE"
cat > "$RESTORE_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
  deno-cache:
    name: minddy-restored-deno-cache
  caddy_data:
    name: minddy-restored-caddy-data
  caddy_config:
    name: minddy-restored-caddy-config
EOF
compose() {
  local files=(
    -f "$SUPABASE_DIR/docker/docker-compose.yml"
    -f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.full.yml"
    -f "$RESTORE_OVERRIDE"
  )
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" -xzf - -C /keys < "$BACKUP_DIR/db-config.tar.gz"
if [ -f "$BACKUP_DIR/storage-volume.tar.gz" ]; then
  export RESTORE_STORAGE_VOLUME=minddy-restored-filesystem-storage
  if docker volume inspect "$RESTORE_STORAGE_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to overwrite an existing Storage restore volume." >&2
    exit 1
  fi
  docker volume create "$RESTORE_STORAGE_VOLUME"
  docker run --rm -i --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$RESTORE_STORAGE_VOLUME,dst=/objects" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /objects \
    < "$BACKUP_DIR/storage-volume.tar.gz"
  cat >> "$RESTORE_OVERRIDE" <<EOF
  $RESTORE_STORAGE_VOLUME:
    external: true
services:
  storage:
    volumes:
      - $RESTORE_STORAGE_VOLUME:/var/lib/storage
EOF
fi
compose create db
test "$(docker inspect "$(compose ps --all -q db)" --format '{{.Image}}')" = \
  "$BACKUP_HELPER_IMAGE"
cd "$CURRENT_RELEASE_DIR"
pnpm install --frozen-lockfile
if [ -f scripts/prepare-self-hosted-functions.mjs ]; then
  node -- scripts/prepare-self-hosted-functions.mjs --supabase-dir "$SUPABASE_DIR" \
    --env-file "$MINDDY_ENV_FILE"
fi
compose up -d --wait db database-access api-gw auth rest storage
compose up -d --wait minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

### Restaurer un ensemble logique {#logical}

Pour une restauration logique, préparez une pile vierge avec versions PostgreSQL/Supabase et configuration/clés conservées. Vérifiez base et Storage brut cibles avant SQL. Restaurez rôles, schéma et données en transaction, puis migrations et politiques gérées. Arrêtez Storage cible et restaurez les fichiers bruts ou le snapshot S3 dans un backend neuf vide. N’utilisez pas l’API Storage pour téléverser. En géré, suivez le processus fournisseur plutôt que les commandes de fichiers. Reprenez le commit applicatif sauvegardé et ses clés, en changeant uniquement les origines isolées.


Les commandes d’extraction logique, `run.sh` et Storage filesystem suivantes concernent uniquement un backend contrôlé par l’opérateur. Pour Supabase géré, restaurez base et octets bruts sur une cible fournisseur vide avec son processus pris en charge, puis configurez et démarrez minddy avec [la procédure d’installation source](/fr/documentation/installation#source). N’exécutez pas de Compose local pour un projet supabase.com.

Avant le premier démarrage de la base, la séquence ci-dessous restaure l’archive des clés dans un nouveau volume et ajoute un fichier unique `docker-compose.restore-keys.*.yml` à la liste Compose installée. Conservez cet override pour chaque opération ultérieure. Les anciennes sauvegardes contenant uniquement `pgsodium_root.key` exigent une procédure vérifiée qui rétablit propriétaires, permissions et montage d’origine avant le démarrage ; la séquence s’arrête au lieu de produire des clés de remplacement.

Préparez d’abord le checkout Supabase amont sauvegardé avec ses fichiers statiques d’origine sous `volumes/`, puis définissez `RESTORE_SUPABASE_DIR` sur son répertoire `docker`. L’archive de configuration exclut volontairement `volumes/` et ne suffit donc pas à préparer ce checkout. Les contrôles ci-dessous exigent le commit sauvegardé et les fichiers d’initialisation ; ils refusent une base ou un Storage déjà rempli. Gardez l’entrée publique fermée et exécutez la séquence Bash avec `set -euo pipefail` pour arrêter avant le démarrage si un contrôle ou une extraction échoue.

```bash
set -euo pipefail
export RESTORE_DB_URL='postgresql://postgres:...@restore-db:5432/postgres'
export RESTORE_SUPABASE_URL='https://restore-supabase.example.test'
export RESTORE_APP_URL='https://restore-tickets.example.test'
export RESTORE_ANON_KEY='...'
export RESTORE_SERVICE_ROLE_KEY='...'
export RESTORE_SUPABASE_DIR=/srv/restore/supabase/docker
test "$(git -C "$RESTORE_SUPABASE_DIR" rev-parse HEAD)" = \
  "$(cat "$BACKUP_DIR/supabase-commit.txt")"
for file in volumes/db/realtime.sql volumes/db/webhooks.sql volumes/db/roles.sql \
  volumes/db/jwt.sql volumes/db/_supabase.sql volumes/db/logs.sql \
  volumes/db/pooler.sql volumes/api/envoy/envoy.yaml volumes/api/envoy/cds.yaml \
  volumes/api/envoy/lds.template.yaml volumes/api/envoy/docker-entrypoint.sh \
  volumes/pooler/pooler.exs; do
  test -f "$RESTORE_SUPABASE_DIR/$file"
done
test ! -d "$RESTORE_SUPABASE_DIR/volumes/db/data"
if [ -e "$RESTORE_SUPABASE_DIR/volumes/storage" ]; then
  STORAGE_FIRST_OBJECT="$(find "$RESTORE_SUPABASE_DIR/volumes/storage" -type f -print -quit)"
  test -z "$STORAGE_FIRST_OBJECT"
fi
tar -C "$RESTORE_SUPABASE_DIR" \
  -xzf "$BACKUP_DIR/config/supabase-compose.tar.gz"
install -m 0600 "$BACKUP_DIR/config/supabase.env" "$RESTORE_SUPABASE_DIR/.env"
cd "$RESTORE_SUPABASE_DIR"
if [ -f "$BACKUP_DIR/config/pgsodium_root.key" ] && \
   [ ! -f "$BACKUP_DIR/config/db-config.tar.gz" ]; then
  echo "Legacy standalone key backup: restore its original ownership and mount before startup." >&2
  exit 1
fi
test -f "$BACKUP_DIR/config/db-config.tar.gz"
test -f "$BACKUP_DIR/config/postgres-image-id.txt"
export RESTORE_DB_CONFIG=minddy-logical-restored-db-config
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing key restore volume." >&2
  exit 1
fi
RESTORE_KEYS_OVERRIDE="$(mktemp docker-compose.restore-keys.XXXXXX.yml)"
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/config/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /keys \
  < "$BACKUP_DIR/config/db-config.tar.gz"
cat > "$RESTORE_KEYS_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
EOF
sh run.sh config add "$RESTORE_KEYS_OVERRIDE"
sh run.sh start
psql "$RESTORE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc \
  'select current_database(), inet_server_addr(), version()'
```

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/history_schema.sql" \
  --file "$BACKUP_DIR/database/history_data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/managed_policies.sql" \
  --dbname "$RESTORE_DB_URL"
```

```bash
cd "$RESTORE_SUPABASE_DIR"
docker compose stop storage imgproxy
test -d "$RESTORE_SUPABASE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$RESTORE_SUPABASE_DIR/volumes" \
  -xzf "$BACKUP_DIR/storage-files.tar.gz"
docker compose up -d storage imgproxy
```

```bash
export RESTORE_RELEASE_DIR="/srv/restore/minddy/releases/$BACKUP_ID"
git -C "$MINDDY_REPO" worktree add --detach "$RESTORE_RELEASE_DIR" \
  "$(cat "$BACKUP_DIR/minddy-commit.txt")"
cd "$RESTORE_RELEASE_DIR"
install -m 0600 "$BACKUP_DIR/config/minddy.env" .env.local
export MINDDY_PUBLIC_SUPABASE_URL="$RESTORE_SUPABASE_URL"
export MINDDY_PUBLIC_SUPABASE_ANON_KEY="$RESTORE_ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$RESTORE_SERVICE_ROLE_KEY"
export MINDDY_PUBLIC_APP_URL="$RESTORE_APP_URL"
pnpm install --frozen-lockfile
pnpm build
pnpm verify:supabase --db-url "$RESTORE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```


Après le build source et la vérification ci-dessus, démarrez l’application récupérée avec `pnpm start` ou le superviseur enregistré dans [la procédure source](/fr/documentation/installation#source). Gardez ingress public et jobs fermés jusqu’aux contrôles suivants.

### Vérifier le résultat {#restore-and-roll-back-verify}

Comparez nombres d’enregistrements et d’objets relevés. Connectez-vous au compte restauré avec MFA, lisez projets, tickets et pages chiffrés et téléchargez des fichiers de chaque bucket avec SHA-256 identique. Vérifiez intégrations restaurées, clés révoquées, Realtime, jobs, OAuth/MCP et origines callbacks. Relevez chemins, volumes, versions, durée et fenêtre de perte observée. Après une migration échouée, utilisez l’ensemble antérieur pour revenir. Rouvrir les écritures après sauvegarde crée des changements qu’un rollback peut perdre. N’inventez pas de migrations inverses et ne déclarez pas la récupération réussie à partir de conteneurs sains seulement.
