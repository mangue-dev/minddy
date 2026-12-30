---
{
  "id": "secrets",
  "locale": "fr",
  "title": "Secrets",
  "summary": "Gardez les mots de passe, tokens et fichiers dont un projet a besoin, choisissez qui peut les ouvrir et faites-en ajouter un par un agent.",
  "topic": "Projets et tickets",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "W20"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "components/settings/project-secrets-section.tsx",
      "components/settings/secret-dialogs.tsx",
      "lib/project-secrets.ts",
      "lib/server/project-secrets.ts",
      "lib/server/project-secret-content.ts",
      "lib/server/secret-uploads.ts",
      "lib/server/mcp/secret-tools.ts",
      "lib/server/mention-access.ts",
      "lib/server/code-sessions/secret-redaction.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1277: new article, checked against the listed evidence and walked through on a local build against the preview database: adding, showing, copying and downloading a secret, history, access given and removed, a mention with and without access, creation by an agent through minddy_create_secret; replacing, deleting, the ownership transfer and what other members read of an agent conversation covered by tests; figure captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (fr MIN-1277 article translated from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Partager des mots de passe et des fichiers .env"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/fr/project-secrets.webp",
      "alt": "Onglet Secrets du projet Aurora : un fichier, une clé et un token encore sans valeur, puis la liste des personnes, avec le propriétaire et un interrupteur pour chacune des deux autres.",
      "caption": "L’onglet Secrets tel que le propriétaire le voit, avec des données d’exemple.",
      "revision": 1,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        496
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-secrets"
  ]
}
---

Les secrets d’un projet sont les mots de passe, les tokens et les petits fichiers, comme `.env`, dont il a besoin. minddy les garde chiffrés dans les réglages du projet, pour le propriétaire et les personnes de son choix. Il ne les saisit pas sur les sites et ne les écrit pas sur vos ordinateurs : vous les copiez ou les téléchargez quand vous en avez besoin.

## Ajouter un secret {#secrets}

Ouvrez le projet, puis ses réglages, puis **Secrets**. Choisissez **Nouveau secret**, donnez-lui un nom, puis collez sa valeur ou sélectionnez **Choisir un fichier**. La note est facultative : indiquez-y où le secret sert ou comment le renouveler. Toutes les personnes qui ont accès aux secrets lisent le nom et la note : n’y écrivez jamais la valeur.

Un secret contient 256 Ko au maximum, et un projet 100 secrets.

Si l’onglet indique que l’instance ne peut pas garder de secrets, son administrateur doit d’abord définir `MINDDY_DATA_ROOT_KEY`. Consultez [Chiffrement de l’espace de travail](/docs/workspace-encryption).

## Ouvrir un secret {#open-secret}

Le bouton placé sur la ligne d’un secret copie sa valeur, ou la télécharge s’il s’agit d’un fichier. Le menu voisin propose **Afficher** pour un texte, **Modifier** pour le nom et la note, et **Historique**.

**Historique** indique qui a ajouté le secret, remplacé sa valeur et ouvert celle-ci, avec les dates. Afficher, copier et télécharger comptent tous les trois comme une ouverture.

## Choisir qui a accès {#secret-access}

Sous **Qui a accès**, le propriétaire active ou retire l’accès de chaque personne du projet. Cet accès couvre tous les secrets du projet, y compris ceux ajoutés plus tard ou par quelqu’un d’autre. Il n’est pas possible de partager un seul secret.

![Onglet Secrets du projet Aurora : un fichier, une clé et un token encore sans valeur, puis la liste des personnes, avec le propriétaire et un interrupteur pour chacune des deux autres.](/documentation/fr/project-secrets.webp)

| Personne | Ce qu’elle peut faire |
| --- | --- |
| Propriétaire | Ouvrir, ajouter, modifier, remplacer et supprimer les secrets, et choisir qui y a accès |
| Membre avec accès | Ouvrir, ajouter, modifier, remplacer et supprimer les secrets |
| Lecteur avec accès | Ouvrir les secrets et lire leur historique |
| Toute autre personne du projet | Voir à qui demander l’accès, mais ni les noms ni le nombre de secrets |

L’accès prend fin quand la personne quitte le projet ou en est retirée, et ne revient pas si elle le rejoint à nouveau. Après un [transfert de propriété](/docs/projects#transfer-ownership), le nouveau propriétaire a accès aux secrets, et peut rendre cet accès à l’ancien si besoin.

Retirer l’accès d’une personne ne reprend pas ce qu’elle a déjà copié ou téléchargé. Changez les mots de passe et les tokens importants auprès du service qui les a créés, puis remplacez leur valeur dans minddy.

## Faire ajouter un secret par un agent {#agent-secrets}

Un agent connecté au [MCP de minddy](/docs/minddy-mcp) peut ajouter un secret à votre demande, par exemple « Range le `.env` de ce projet dans ses secrets minddy ». Vous devez avoir accès aux secrets et un autre rôle que Lecteur.

L’agent appelle `minddy_create_secret`, qui crée le secret sans sa valeur et renvoie une adresse. Son terminal envoie ensuite le fichier à cette adresse, valable une seule fois et pendant 10 minutes. La valeur ne figure donc ni dans l’appel de l’outil ni dans sa réponse. En revanche, si l’agent ouvre ou affiche le fichier, son fournisseur d’IA en reçoit le contenu : demandez-lui de l’envoyer sans le lire.

Dans une conversation rattachée à un ticket, les autres membres du projet ne voient ni le nom ni l’adresse dans les appels de l’agent. Ils lisent en revanche ce que l’agent et vous y écrivez.

Tant que la valeur n’est pas arrivée, le secret affiche **Pas encore de valeur**. Si l’agent ne l’a pas envoyée, choisissez **Ajouter la valeur** ou demandez-lui une nouvelle adresse.

Un agent ne peut ni lister, ni lire, ni remplacer, ni supprimer les secrets. Celui qui tourne sur [un ordinateur partagé avec un projet](/docs/code-agent#code-agent-share) ne peut pas en ajouter. Numo n’a pas accès aux secrets.

## Mentionner un secret {#mention-secret}

Dans un ticket, un commentaire ou une page du projet, tapez `@` et choisissez le secret. La mention ouvre l’onglet **Secrets**. Elle ne contient pas la valeur et ne donne accès à personne.

Les personnes qui ont accès aux secrets voient le nom du secret. Les autres voient **Indisponible**. Les agents, les exports et les notifications lisent le mot « Secret » à la place du nom.

## Remplacer ou supprimer un secret {#replace-secret}

**Remplacer la valeur** supprime la valeur actuelle et conserve le nom, l’historique et les mentions du secret. **Supprimer** retire le secret, sa valeur et son historique. minddy ne garde aucune ancienne valeur, et un secret supprimé ne passe pas par la corbeille : ces deux actions sont irréversibles.

## Ce que le chiffrement protège {#secret-protection}

Le nom, la note, le nom du fichier et la valeur sont chiffrés avec la clé du projet avant d’arriver dans la base de données, même sur une instance où le chiffrement du contenu est désactivé. Une copie de la base seule n’en révèle aucun. La taille d’une valeur, les dates et la liste des personnes qui ont accès restent lisibles.

Le serveur déchiffre un secret pour les personnes qui y ont accès. Le chiffrement ne protège pas contre quelqu’un qui contrôle le serveur et sa clé racine, ni contre quelqu’un qui utilise une session que vous avez laissée ouverte.

Les secrets ne figurent ni dans l’export du compte ni dans un [transfert entre instances](/docs/transfer-between-instances) : copiez-les vous-même avant de quitter une instance. Sur une instance auto-hébergée, ils sont illisibles sans la clé racine : conservez-la avec vos sauvegardes.
