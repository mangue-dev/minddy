---
{
  "id": "storage-and-attachments",
  "locale": "fr",
  "title": "Stockage et pièces jointes",
  "shareHighlights": [
    {
      "text": "Stockage",
      "tone": "sky",
      "icon": "database"
    },
    {
      "text": "pièces jointes",
      "tone": "lavender",
      "icon": "upload"
    }
  ],
  "summary": "Comment une instance minddy auto-hébergée stocke les pièces jointes : objets enregistrés dans PostgreSQL, octets dans le backend Storage, contrôles d’accès et récupération.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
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
      "docs/self-hosting.md",
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "lib/server/page-files.ts",
      "lib/server/page-publication.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Conserver Storage durable et diagnostiquer les pièces jointes"
  ],
  "figures": [
    {
      "id": "storage-and-attachments-flow",
      "kind": "diagram",
      "src": "/documentation/fr/storage-and-attachments-flow.svg",
      "alt": "Schéma: Accès fichier autorisé par l’application. Métadonnées d’objets PostgreSQL. Octets bruts sur fichiers ou S3. Configuration et clés correspondantes.",
      "caption": "Restaurer un fichier exige de réunir son enregistrement en base, ses octets stockés et les clés correspondantes.",
      "revision": 7,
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
            "title": "Accès fichier autorisé par l’application"
          },
          {
            "title": "Métadonnées d’objets PostgreSQL"
          },
          {
            "title": "Octets bruts sur fichiers ou S3"
          },
          {
            "title": "Configuration et clés correspondantes"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "storage-and-attachments-flow"
  ]
}
---

## Conserver Storage durable et diagnostiquer les pièces jointes {#storage-and-attachments}

PostgreSQL conserve les métadonnées des objets Storage et les références applicatives. Le backend Storage conserve les octets. Les deux appartiennent à la même instance et au même point de sauvegarde. Le profil full sur fichiers persiste les octets dans `docker/volumes/storage` du Supabase amont épinglé ; un backend S3 compatible exige un snapshot brut distinct. Les fichiers éphémères des conteneurs ne sont pas durables. Surveillez la capacité de la base, des pièces jointes et des sauvegardes, en gardant celles-ci hors du disque Storage actif.


![Schéma: Accès fichier autorisé par l’application. Métadonnées d’objets PostgreSQL. Octets bruts sur fichiers ou S3. Configuration et clés correspondantes.](/documentation/fr/storage-and-attachments-flow.svg)

## Vérifier les accès autorisés {#access}

Les fichiers privés de pages et tickets passent par l’autorisation applicative avant qu’un téléchargement soit généré. Publier une page expose uniquement les fichiers de l’ensemble publié au moyen d’URLs signées ; cela ne rend pas le bucket public ni la route privée anonyme. Un objet présent sur disque ne prouve pas que métadonnées, politiques, clé et permissions sont correctes. Avec un compte de démonstration, téléversez puis téléchargez un fichier et comparez son SHA-256. Recommencez après restauration dans chaque bucket utilisé.

## Résoudre une panne de fichier {#recover}

Lancez le vérificateur Supabase, vérifiez pile et clé service-role, puis comparez enregistrements des objets, octets du backend et clés conservées. Corrigez la panne de service, politique ou configuration avant de réessayer. Ne supprimez jamais un bucket `avatars` non vide pour éliminer un avertissement. Restaurer les enregistrements SQL seuls ne restaure pas les octets. Pour S3, restaurez le snapshot brut du backend, sans passer par `/storage/v1/s3` qui peut produire des métadonnées contradictoires.

```bash
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```

## Stockage filesystem avec Docker Desktop {#docker-desktop}

Sur le profil macOS Docker Desktop testé, un montage de dossier hôte a renvoyé `ENOTSUP` lors de l’écriture des attributs étendus par Storage. Un nouveau volume Linux nommé a évité cet échec. Pour une nouvelle installation sans octets d’objets, l’override persistant suivant remplace uniquement le montage Storage. Conservez `RESTORE_OVERRIDE` dans le contexte Compose installé. Ne remplacez pas un montage déjà rempli par un volume vide et n’écrasez pas un override de restauration existant : arrêtez les écritures et préservez d’abord ses octets avec les procédures de sauvegarde et de restauration.

```bash
: "${RESTORE_OVERRIDE:=/etc/minddy/storage-volume.yml}"
export RESTORE_OVERRIDE
test ! -e "$RESTORE_OVERRIDE"
export STORAGE_VOLUME=minddy-filesystem-storage
if docker volume inspect "$STORAGE_VOLUME" >/dev/null 2>&1; then
  echo "Refusing to replace an existing Storage volume." >&2
  exit 1
fi
cat > "$RESTORE_OVERRIDE" <<EOF
services:
  storage:
    volumes:
      - $STORAGE_VOLUME:/var/lib/storage
volumes:
  $STORAGE_VOLUME:
EOF
# Apply this overlay with the installed Compose context before the first start.
```
