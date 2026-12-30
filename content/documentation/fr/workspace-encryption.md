---
{
  "id": "workspace-encryption",
  "locale": "fr",
  "title": "Chiffrement de l’espace de travail",
  "shareHighlights": [
    {
      "text": "Chiffrement",
      "tone": "sage",
      "icon": "lock"
    }
  ],
  "summary": "Choisissez le réglage de chiffrement au repos d’une instance minddy auto-hébergée, traitez les données existantes et conservez les clés nécessaires pour récupérer le contenu.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H10"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 10,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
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
      "scripts/self-hosting-encryption.mjs",
      "lib/server/encryption/data-policy.json",
      "desktop/src/local-installer.ts"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1277: project secrets are encrypted whatever the setting, checked against lib/server/project-secret-content.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the local paragraph now distinguishes the desktop app's built-in installer, which keeps the default, from a clone you prepare yourself; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "encryption-and-data-boundaries",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Configurer le chiffrement et conserver ses clés"
  ],
  "figures": [
    {
      "id": "workspace-encryption-flow",
      "kind": "diagram",
      "src": "/documentation/fr/workspace-encryption-flow.svg",
      "alt": "Schéma: Racine dédiée hors de PostgreSQL. Clés projet, utilisateur et système enveloppées. Déchiffrement autorisé sur le serveur. Restauration base + Storage + mêmes clés.",
      "caption": "Restaurer du contenu chiffré exige les données et les clés correspondantes, dont la racine conservée hors de la base.",
      "revision": 11,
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
            "title": "Racine dédiée hors de PostgreSQL"
          },
          {
            "title": "Clés projet, utilisateur et système enveloppées"
          },
          {
            "title": "Déchiffrement autorisé sur le serveur"
          },
          {
            "title": "Restauration base + Storage + mêmes clés"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "workspace-encryption-flow"
  ]
}
---

## Configurer le chiffrement et conserver ses clés {#workspace-encryption}

Les options `--encryption` de l’installateur et du bootstrap décrites ici sont livrées avec l’outillage de cette version. L’installateur et le bootstrap de la v0.11.0 ne les acceptent pas. Le runtime de cette version reconnaît `MINDDY_CONTENT_ENCRYPTION_ENABLED` ; le service Compose de référence charge le fichier protégé via `env_file`. Une modification explicite du flag nécessite donc de recréer le service de l’application avec le même environnement, puis de vérifier le schéma et le comportement réel. Une clé `MINDDY_DATA_ROOT_KEY` générée ne prouve pas que le contenu de l’espace est chiffré. Utilisez un outillage et une configuration correspondants, explicitement vérifiés pour la version choisie, avant d’accueillir des utilisateurs ou de modifier une instance existante.

Les nouvelles installations locales et serveur activent le chiffrement par défaut et génèrent une `MINDDY_DATA_ROOT_KEY` dédiée. Pour un nouveau serveur, indiquez au besoin `--encryption enabled` ou `--encryption disabled`. Les deux choix conservent le chiffrement des identifiants et produisent une racine indépendante ; l’option concerne le contenu de l’espace de travail. L’installeur local intégré à l’application desktop conserve la valeur par défaut. Pour un clone que vous préparez vous-même, enregistrez la configuration choisie avec la commande ci-dessous avant d’ouvrir le clone dans l’application. La racine aléatoire de 32 octets est encodée en exactement 64 caractères hexadécimaux et reste hors de PostgreSQL.

```bash
pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled
```


![Schéma: Racine dédiée hors de PostgreSQL. Clés projet, utilisateur et système enveloppées. Déchiffrement autorisé sur le serveur. Restauration base + Storage + mêmes clés.](/documentation/fr/workspace-encryption-flow.svg)

## Traiter les données existantes et relances {#existing-data}

Une configuration existante sans flag reste désactivée jusqu’à modification volontaire. Les relances conservent flag et racine ; un choix contradictoire échoue. Ne générez jamais une autre clé pour réparer une instance activée : retrouvez l’originale. Appliquez schéma et vérification avant tout import. La maintenance par lots avance la conversion des anciennes données et la rotation ; activer le flag ne prouve pas que tout l’historique ou les copies conservées ont été convertis. Désactiver le flag ne déchiffre pas les données protégées et n’autorise pas l’écriture en clair dans les périmètres activés.

Les [secrets](/docs/secrets#secret-protection) d’un projet sont toujours chiffrés, même quand le chiffrement du contenu est désactivé : sans `MINDDY_DATA_ROOT_KEY`, une instance ne peut pas en garder, et perdre la clé les rend illisibles.

## Préserver la récupération {#recovery}

Le serveur déchiffre pour les utilisateurs autorisés et l’IA : il s’agit d’un chiffrement au repos, pas d’un secret de bout en bout face à l’opérateur. E-mails de connexion et métadonnées de routage restent lisibles ; fournisseurs externes et exports nécessitent leur propre protection. Gardez racines actuelles et anciennes pour les sauvegardes retenues. Chiffrez et contrôlez l’accès à une sauvegarde contenant configuration et données. Répétez une restauration base plus Storage avec clés correspondantes. Changer de racine impose un réenveloppement hors ligne protégé, applications arrêtées ; remplacer simplement la variable rend le contenu illisible.
