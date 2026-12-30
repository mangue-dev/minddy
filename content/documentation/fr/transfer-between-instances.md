---
{
  "id": "transfer-between-instances",
  "locale": "fr",
  "title": "Transfert des données du compte",
  "shareHighlights": [
    {
      "text": "Transfert",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Déplacez les données de votre compte entre instances minddy : exportez un fichier JSON privé, importez-le par ajout, puis vérifiez les conflits et reconnectez vos services.",
  "topic": "Compte et applications",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 12,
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
      "content/knowledge/settings-and-data.md",
      "components/settings/account-data-section.tsx",
      "lib/server/account-import.ts",
      "components/settings/account-settings-page.tsx",
      "lib/account-transfer.ts"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1277: secrets stay out of the export, checked against lib/server/account-export.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: project workflows are exported but not brought back by import, checked against lib/account-transfer.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: the export no longer holds home briefs; checked against lib/account-data-manifest.ts; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "choose-an-instance",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Transférer ses données entre instances"
  ],
  "figures": [
    {
      "id": "transfer-between-instances-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/transfer-between-instances-workflow.webp",
      "alt": "Réglages du transfert avec le bouton d’importation de fichier.",
      "caption": "Choisissez le JSON intact exporté depuis le compte source ; vérifiez le résultat avant de fermer.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "transfer-between-instances-export-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/transfer-between-instances-export-workflow.webp",
      "alt": "Commande d’export du compte.",
      "caption": "Commande d’export du compte. L’export exclut les clés et les jetons ; la capture montre le bouton avant téléchargement.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "transfer-between-instances-workflow",
    "transfer-between-instances-export-workflow"
  ]
}
---

## Exporter et importer {#transfer-between-instances}

Connectez-vous à l’instance source et ouvrez l’onglet **Confidentialité et données** des paramètres du compte. Choisissez **Télécharger mes données** et conservez le fichier JSON en privé : il contient des données du compte et des projets, y compris les octets des fichiers. Créez votre compte sur l’instance de destination ou connectez-vous à celui qui existe, vérifiez son adresse, ouvrez le même onglet et choisissez **Importer un fichier de transfert**. Sélectionnez le fichier exporté sans le modifier et attendez le résultat avant de fermer la page.

L’import ajoute des données au lieu de remplacer la destination. Les identifiants sont conservés lorsqu’ils peuvent être réutilisés sans risque ; les conflits reçoivent de nouveaux identifiants. Le résultat indique les identifiants remappés et les adhésions ignorées. Une adhésion du fichier n’est conservée que si vous êtes déjà membre de ce projet sur la destination ; l’import ne vous ajoute jamais à un projet. Après le rechargement de la page, vérifiez les projets, tickets, pages et données personnelles.

L’import restaure les paramètres de votre compte, vos projets avec leurs tickets, pages, objectifs, catégories, vues, routines et cycles, vos commentaires et vos fichiers, vos conversations, votre mémoire et vos préférences Numo, votre carnet de tâches, vos notifications et vos statistiques, ainsi que les projets que vous aviez masqués dans votre barre latérale. Les projets masqués ne reviennent que pour les projets qui existent sur la destination et que vous pouvez ouvrir ; les autres entrées sont abandonnées. Le fichier contient aussi des données à lire et à conserver seulement, que l’import ne restaure pas : le journal de Numo et ses surveillances, les [workflows](/docs/workflows) de vos projets (partagez ou téléchargez chacun d’eux pour l’ajouter de nouveau sur la destination), vos adhésions aux projets (le propriétaire du projet vous redonne l’accès sur la destination), les appareils de notification push, les clés API, les applications connectées, les connexions et identités Git, les clés des fournisseurs d’IA, l’état de votre abonnement et le relevé d’utilisation de l’IA. Vos identifiants de connexion et votre adresse e-mail restent ceux du compte de destination.

![Réglages du transfert avec le bouton d’importation de fichier.](/documentation/fr/transfer-between-instances-workflow.webp)

## Reconnecter les services {#exclusions}

Les mots de passe, clés API, tokens OAuth, identifiants de dépôt, [secrets](/docs/secrets) des projets et abonnements de facturation ne sont pas transférés. Configurez et autorisez de nouveau les services nécessaires sur la destination ; un projet exporté ne prouve pas que l’accès au fournisseur fonctionne. Vérifiez les ressources fichiers et leur disponibilité, plutôt que de considérer le JSON comme une sauvegarde opérationnelle de la base et des octets Storage. Un export créé par v0.11.0 ou une version antérieure peut contenir des vues enregistrées de la palette de commandes et des conversations de l’agent de code ; cette release n’a plus ces fonctionnalités et les ignore à l’import. Le fichier lisez-moi en tête du fichier indique, pour chaque section, si l’import la restaure.

Gardez l’instance d’origine jusqu’à la vérification du travail transféré. Si l’import échoue, conservez le message d’erreur et contrôlez l’état de la destination avant de répéter. Supprimez ou protégez les fichiers de transfert lorsqu’ils ne servent plus ; ne les joignez jamais à un signalement d’erreur public.

![Commande d’export du compte.](/documentation/fr/transfer-between-instances-export-workflow.webp)

Le résultat reste affiché jusqu’à ce que vous choisissiez Recharger le compte ou fermiez la boîte de dialogue. Ces deux actions rechargent le compte après consultation des compteurs.
