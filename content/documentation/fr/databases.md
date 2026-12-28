---
{
  "id": "databases",
  "locale": "fr",
  "title": "Bases de données",
  "shareHighlights": [
    {
      "text": "Bases de données",
      "tone": "sky",
      "icon": "database"
    }
  ],
  "summary": "Créez une base de données dans un projet minddy, modifiez ses valeurs et ses pages d’entrée, changez son schéma en tenant compte des risques et importez une base complète.",
  "topic": "Pages et bases de données",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "P08",
    "P09",
    "P10",
    "P11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 29,
  "sourceRevision": 29,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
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
      "components/view-name-dialog.tsx",
      "lib/use-generating-views.ts",
      "components/pages/database-pages-cell.tsx",
      "lib/server/page-database-pages.ts",
      "lib/database-text-mentions.ts",
      "content/knowledge/pages.md",
      "components/pages/database-setup-banner.tsx",
      "components/pages/database-property-dialogs.tsx",
      "lib/page-creation-settlement.ts",
      "components/pages/page-database-view.tsx",
      "components/pages/database-cell-editor.tsx",
      "components/pages/database-column-name.tsx",
      "components/pages/database-import-dialog.tsx",
      "lib/server/database-import.ts",
      "lib/database-import/types.ts",
      "lib/database-import/archive.ts",
      "lib/database-import/dates.ts",
      "lib/database-import/mapping.ts",
      "lib/database-import/prepare.ts",
      "components/pages/page-database-properties.tsx",
      "components/date-time-picker.tsx",
      "lib/page-databases.ts",
      "scripts/page-database-date-times.integration.test.mjs",
      "components/pages/page-promotion-context.tsx",
      "components/pages/page-promotion-context.test.tsx",
      "components/pages/database-view-strip.tsx",
      "lib/use-page-database-views.ts",
      "lib/server/page-database-views.ts",
      "components/pages/database-table-scroll.tsx",
      "components/ui/checkbox.tsx",
      "lib/server/database-view-tools.ts",
      "lib/page-database-filters.ts",
      "components/pages/database-filter-editor.tsx",
      "supabase/migrations/20270109200092_page_database_views_realtime.sql",
      "components/pages/page-peek-panel.tsx",
      "components/pages/pages-shell.tsx",
      "components/global-page-panel.tsx",
      "lib/page-database-number.ts",
      "lib/page-database-schema-patch.ts",
      "lib/use-page-database.ts",
      "lib/undo/undo-context.tsx",
      "components/pages/database-choice.tsx",
      "components/pages/page-document-actions.tsx",
      "lib/server/database-tool-schema.ts",
      "supabase/migrations/20270109200126_page_database_metadata_recurrence_formats.sql",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/view-shares.ts"
    ]
  },
  "review": {
    "revision": 29,
    "fact": "agent:claude-code (MIN-1374: the import reads times with a space or without a zone, in the device zone when none is written, lists the values a column type cannot hold before leaving their cells empty, and reads slashed dates in one order per column, asked when the values leave it open; checked against lib/database-import/dates.ts, lib/database-import/mapping.ts, lib/database-import/prepare.ts and components/pages/database-import-dialog.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1255: a new database view can be described to Numo, checked against components/view-name-dialog.tsx, components/pages/database-view-strip.tsx, components/pages/page-database-view.tsx, lib/use-page-database-views.ts and messages/en.json, with a component test; not exercised in a browser with a live Numo; no figure shows the New view window); agent:claude-code (MIN-1186: the Linked pages column type, up to 100 pages per cell from any project the writer can open, the pill per linked page and its Unavailable form, linking limited to pages the writer can open, publications and exports naming only included pages, the Linked pages filter conditions, archive import keeping links to imported pages and conversions clearing the values, checked against lib/page-databases.ts, lib/page-database-filters.ts, lib/page-database-document.ts, lib/server/page-database-pages.ts, lib/server/database-import.ts, lib/server/page-database-conversion-protected.ts, components/pages/database-pages-cell.tsx and messages/en.json, with their unit tests; not exercised in a browser; figure database-property-types (database-property-types.webp) predates the new type and needs a recapture, its alt text kept to match the current image); agent:claude-code (MIN-1187: mentions in text cells, the @ menu, the pill opened by a click, the unavailable pill, the 2,000-character limit and search and filters reading the text around mentions, checked against components/pages/database-cell-editor.tsx, components/pages/database-cell-text.tsx, lib/database-text-mentions.ts and lib/page-database-filters.ts and their tests; not exercised in a browser; no figure shows a mention in a cell, existing figures kept); agent:claude-code (relative date filters: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1088: recurring dates with a step of several units through Custom, the typed date field linked to the issues article, and agents writing such a step, checked against lib/page-databases.ts, components/pages/page-database-properties.tsx, components/date-time-picker.tsx, lib/server/database-tool-schema.ts, lib/server/mcp/page-tools.ts and messages/fr.json; figure database-date-time-preview (database-date-time.png) recaptured with the typed field on a local candidate against the preview database, its alt text updated); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest always reads a database; a guest on a Can edit link editing values, entries and columns, the guest named as last editor, the read-only table kept for Can read and Can comment links and for Readers, and no bulk selection for guests, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/fr.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share… label checked against messages/fr.json; a guest always reading a database and the strict read-only table for anyone without write access (cells that do not open, no New button, no column settings, sort, filter and search kept, entries opened in the side panel first) written from the ticket's change description and the canWrite guards of components/pages/page-database-view.tsx; not exercised in a browser for this review; no figure affected); agent:claude-code (MIN-1065: a published database always shares its entries and stays read-only for a guest with edit access, checked against components/pages/page-publish-dialog.tsx, components/pages/page-database-view.tsx, lib/server/view-shares.ts and docs/security/project-roles.md section 8; labels checked against messages/fr.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows a published database, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-990 changes mirrored from en revision 20; labels checked against messages/fr.json; agent review, not human acceptance); agent:claude-code (MIN-1012 changes mirrored from en revision 21; agent review, not human acceptance); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (view dropdown sentence mirrored from en revision 23; labels checked against messages/fr.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1374 import passages, written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1255 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1186 passages on linked pages, written from the English source with the catalog label and the locale's mention-pill wording; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1187 paragraph, written from the English source with the locale's glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr relative date filter passage, translated from the English revision in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1088 recurrence step and typed date passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels and examples checked against the parser; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 paragraph on publishing a database and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr translation of the changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr translation of the MIN-1012 views sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr translation of the view dropdown sentence; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "pages"
  ],
  "aliases": [
    "create-a-database",
    "database-cells-and-entries",
    "change-a-database-schema",
    "import-a-database"
  ],
  "tags": [
    "Créer une base et ses colonnes",
    "Modifier les cellules et pages d’une base",
    "Modifier le schéma d’une base",
    "Importer une base et le contenu de ses entrées"
  ],
  "figures": [
    {
      "id": "database-setup-cards-preview",
      "kind": "screenshot",
      "src": "/documentation/fr/database-setup-cards.webp",
      "alt": "Aperçu du composant proposant la création d’une base avec Numo ou l’import d’une base existante.",
      "caption": "Suggestions pour une nouvelle base, présentées avec des données de démonstration. Choisissez Numo ou l’import, ou masquez les cartes pour continuer manuellement.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-11",
      "viewport": [
        712,
        240
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    },
    {
      "id": "create-a-database-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/database-property-types.webp",
      "alt": "Sélecteur de type de colonne avec un champ de recherche : texte, nombre, sélections, date, personnes, case à cocher et les quatre types en lecture seule.",
      "caption": "Choisissez un type adapté aux valeurs à conserver.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-11-14",
      "viewport": [
        448,
        453
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "database-cells-and-entries-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/database-entry.webp",
      "alt": "Entrée de démonstration avec description, durée 2.5, case cochée et sélection vide.",
      "caption": "Ouvrez une entrée pour lire son texte complet et modifier les valeurs typées.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1178,
        429
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "change-a-database-schema-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/database-conversion-warning.webp",
      "alt": "Avertissement de conversion : passer de Texte à Nombre efface une cellule incompatible, avec boutons Annuler et confirmation.",
      "caption": "Vérifiez le nombre réel de cellules incompatibles avant de confirmer. Annuler conserve les valeurs actuelles.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        456,
        306
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "import-a-database-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/database-import-review.webp",
      "alt": "Vérification d’un CSV local : deux pages d’entrées et deux colonnes, avec le bouton Importer la base.",
      "caption": "Vérifiez les entrées analysées et le nombre de colonnes avant l’import dans la base vide.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        744,
        511
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "database-options-preview",
      "kind": "screenshot",
      "src": "/documentation/fr/database-options.webp",
      "alt": "Aperçu du composant Modifier les options avec des statuts en français, des poignées de déplacement, des corbeilles et l’explication de la suppression.",
      "caption": "Modifiez ensemble les noms, les couleurs et l’ordre des options. Faites glisser une poignée pour réordonner ; la corbeille retire une option des modifications en cours ; Enregistrer applique les changements. Données de démonstration.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-11-14",
      "viewport": [
        560,
        448
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    },
    {
      "id": "database-date-time-preview",
      "kind": "screenshot",
      "src": "/documentation/fr/database-date-time.webp",
      "alt": "Aperçu du sélecteur de date, avec le champ de saisie d’une date au-dessus du 24 juillet 2026 sélectionné, Préciser l’heure activé et Heure réglée sur 02:00 AM.",
      "caption": "Activez Préciser l’heure pour saisir une heure. Cet aperçu du composant utilise des données de démonstration et le fuseau horaire de l’appareil.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-12-08",
      "viewport": [
        324,
        576
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    }
  ],
  "requiredFigures": [
    "create-a-database-steps",
    "database-cells-and-entries-steps",
    "change-a-database-schema-steps",
    "import-a-database-steps"
  ]
}
---

Une base de données associe un tableau de propriétés typées à une page complète pour chaque entrée. Créez les colonnes et modifiez les entrées manuellement, ou importez une base existante dans une destination vide. Avant de changer le type d’une propriété ou de supprimer une colonne, vérifiez quelles valeurs seront remplacées ou perdues.

## Créer une base et ses colonnes {#create-a-database}

La zone de configuration d’une nouvelle base propose deux cartes : **Créer avec Numo** pour préparer la structure, et **Importer une base existante**. Son bouton de fermeture, intitulé **Masquer l’aide à la création**, masque ces suggestions ; la modification manuelle reste disponible.

Comme propriétaire ou Membre du projet, ouvrez les pages, utilisez + et choisissez une base de données. Elle commence avec le nom des entrées, sans colonne optionnelle. Sa bannière propose une création avec Numo ou l’import d’une base existante. La configuration manuelle reste disponible sans IA. Choisir **Créer avec Numo** ouvre une demande préparée avec cette base comme contexte de page, après confirmation de sa création. Relisez et envoyez la demande pour décrire la structure souhaitée ; ouvrir la conversation ne termine pas la configuration. Le travail IA nécessite un fournisseur configuré et un budget disponible ou une clé personnelle compatible. Inspectez le schéma et les entrées obtenus avant de vous y fier.

Ouvrez Colonnes et ajoutez une colonne, ou utilisez + à droite du tableau. Nommez-la et choisissez Texte, Nombre, Sélection, Sélection multiple, Date, Personnes, Pages liées, Case à cocher, Date de création, Dernière modification, Créé par ou Dernière modification par. Utilisez la recherche du sélecteur pour retrouver un type. Enregistrez, ajoutez une entrée et vérifiez la colonne dans la liste et la page d’entrée.


![Aperçu du composant proposant la création d’une base avec Numo ou l’import d’une base existante.](/documentation/fr/database-setup-cards.webp)

### Types et limites {#database-types}

Une base accepte 30 colonnes de propriétés en plus du nom. Sélection autorise une option, Sélection multiple plusieurs, avec 100 options maximum par colonne. Une cellule texte accepte 2 000 caractères. Nombre accepte un nombre écrit avec un point ou une virgule, avec des séparateurs de milliers, un symbole monétaire ou un signe pour cent, et refuse les lettres. Il accepte aussi un calcul : saisissez `14 + 2` et la cellule enregistre 16. Les calculs acceptent `+`, `-`, `*`, `/`, `^` et les parenthèses, et un pourcentage dans un calcul s’applique à ce qui le précède : `80 + 20 %` donne donc 96.

Une colonne Nombre adapte son affichage à ce que vous saisissez. Saisissez un montant avec un symbole ou un code de devise, par exemple `12 €`, `$40` ou `40 CHF`, et toute la colonne affiche des montants dans cette devise. Saisissez un nombre suivi du signe pour cent, par exemple `25 %`, et la colonne affiche des pourcentages. Un nombre simple ou un calcul laisse la colonne telle quelle. Pour revenir aux nombres simples, ouvrez le menu de l’en-tête de la colonne et choisissez **Afficher comme nombre simple**. Le format change l’affichage des valeurs, jamais le nombre enregistré. Un nombre simple s’affiche avec des séparateurs de milliers à partir de cinq chiffres : une année se lit donc toujours 2026.

Quatre types de colonne se remplissent d’eux-mêmes à partir de chaque entrée et ne se modifient pas : Date de création et Dernière modification indiquent quand l’entrée a été créée et modifiée pour la dernière fois, Créé par et Dernière modification par indiquent qui l’a fait. Une modification faite par Numo ou par un agent MCP est présentée comme faite par minddy.

Personnes sélectionne les membres du projet, pas des e-mails arbitraires. Les membres nouvellement mentionnés peuvent être notifiés. Chaque entrée est aussi une page avec contenu, commentaires et pièces jointes.

Pages liées relie une entrée à d’autres pages minddy, de ce projet ou de tout autre projet que vous pouvez ouvrir, jusqu’à 100 par cellule. Cliquez sur la cellule, recherchez des pages et cochez celles à lier. Chaque page liée s’affiche en pastille de mention avec son titre actuel, et un clic sur la pastille ouvre la page. Vous ne pouvez lier que des pages que vous pouvez ouvrir ; une personne qui ne peut pas ouvrir une page liée la voit **Indisponible**. Une base publiée ou exportée ne nomme que les pages liées qu’elle contient.

Formules avancées et automatisations ne sont pas disponibles. Utilisez une propriété texte ou un document lié si les données ne correspondent pas à un type proposé ; ne présentez pas une formule non prise en charge comme une colonne fonctionnelle.


![Sélecteur de type de colonne avec un champ de recherche : texte, nombre, sélections, date, personnes, case à cocher et les quatre types en lecture seule.](/documentation/fr/database-property-types.webp)

## Modifier les cellules et pages d’une base {#database-cells-and-entries}

Dans l’éditeur d’options, ajoutez une option sous les lignes existantes, même si la liste est vide. Donnez à chaque option un nom distinct et non vide, puis enregistrez. Cela fonctionne pour la sélection simple comme pour la sélection multiple.

Cliquez dans une cellule ou sur une propriété au-dessus du corps de l’entrée. Entrée enregistre, Échap annule, Maj+Entrée ajoute une ligne au texte. Quitter l’éditeur enregistre. Un nombre invalide le garde ouvert jusqu’à correction ; un échec de sauvegarde rétablit la valeur et affiche une erreur.

Dans une cellule de texte, tapez `@` pour mentionner une personne, un projet, un ticket, un objectif, une page ou une autre cible, comme dans le texte d’une page ; les dates relèvent d’une colonne Date et ne sont pas proposées. Pendant la saisie, une mention s’écrit `@` suivi de son nom. Une fois enregistrée, elle s’affiche comme une pastille au nom actuel de la cible, et un clic sur la pastille ouvre la cible. Une personne qui ne peut pas voir la cible voit à la place une pastille indisponible. Chaque mention occupe une partie des 2 000 caractères de la cellule, et la recherche comme les filtres lisent le texte autour d’une mention, pas son nom.

Pendant qu’une autre personne modifie une cellule, dans le tableau ou dans les propriétés d’une entrée, la cellule porte un cadre à la couleur de cette personne, avec son nom dans un coin : c’est la couleur de son curseur dans le texte d’une page. L’invité d’un lien de partage y figure sous la forme « Nom (invité) ». Le cadre disparaît dès que la personne quitte la cellule, et seules les personnes qui peuvent modifier la base en affichent un, jamais les lecteurs. Les valeurs des cellules, les entrées ajoutées ou supprimées et les changements de colonnes faits par d’autres apparaissent sans recharger la page : tout de suite pour les membres du projet, en une ou deux secondes pour l’invité d’un lien de partage.

Le champ Sélection permet de choisir une option ; Sélection multiple permet d’en choisir plusieurs. Recherchez une option ou créez-la dans le menu. Ouvrez Modifier les options depuis une cellule, ou depuis le menu de l’en-tête d’une colonne Sélection ou Sélection multiple (cliquez sur le nom de la colonne), pour renommer ou recolorer, puis enregistrez ensemble ou annulez. Les champs Date, Personnes, Pages liées et Case à cocher ont leurs propres commandes ; Date de création, Dernière modification, Créé par et Dernière modification par restent en lecture seule.

Les nouvelles options reçoivent une couleur aléatoire de la palette qui n’est pas encore utilisée dans la colonne, qu’elles soient créées depuis une cellule ou dans le dialogue d’options. Lorsque les dix couleurs sont utilisées, elles peuvent se répéter. Vous pouvez toujours choisir la couleur manuellement.

Dans Modifier les options, faites glisser la poignée au début d’une ligne pour réordonner les options. Au clavier, placez le focus sur la poignée, appuyez sur Espace, déplacez l’option avec les flèches Haut et Bas, puis appuyez de nouveau sur Espace pour la déposer ; Échap annule. Utilisez la corbeille de la ligne pour supprimer une option. Enregistrer applique ensemble les noms, les couleurs, l’ordre et les suppressions ; si vous avez supprimé des options, il les liste d’abord et demande de confirmer avec **Supprimer et enregistrer**. Une notification propose alors **Annuler**, ce qui rétablit les options avec les valeurs qui les utilisaient. Une option supprimée est retirée de toutes les entrées qui l’utilisent, y compris celles dans la corbeille ; les autres options sélectionnées sont conservées. Annuler abandonne les modifications en cours.

Choisissez un jour dans Date. Pour ajouter une heure, activez Préciser l’heure et remplissez Heure. La valeur s’enregistre pendant la modification et le sélecteur reste ouvert. Les valeurs avec heure s’affichent dans le fuseau horaire de votre appareil, y compris minuit. Désactiver Préciser l’heure conserve le jour affiché comme date sans heure. Les filtres de date correspondent au jour affiché.

Une date peut se répéter, comme l’échéance d’un ticket. Dans le sélecteur de date, choisissez **Récurrent** au lieu de **Une fois**, puis un rythme : chaque jour, semaine, mois ou année, ou **Personnalisé** pour un pas de plusieurs unités, par exemple toutes les 2 semaines ou tous les 3 mois. Vous pouvez aussi taper la date ou le rythme dans le champ en haut du sélecteur, comme [pour une échéance](/docs/issues#typed-dates). La cellule affiche une icône de répétition et la prochaine occurrence, qui avance d’elle-même une fois le jour passé ; le tri et les filtres utilisent cette occurrence. Choisissez **Une fois** pour revenir à une date unique.

![Aperçu du composant Modifier les options avec des statuts en français, des poignées de déplacement, des corbeilles et l’explication de la suppression.](/documentation/fr/database-options.webp)

![Aperçu du sélecteur de date, avec le champ de saisie d’une date au-dessus du 24 juillet 2026 sélectionné, Préciser l’heure activé et Heure réglée sur 02:00 AM.](/documentation/fr/database-date-time.webp)

### Ouvrir, sélectionner et insérer {#entry-actions}

Le contenu d’une entrée vide affiche un texte indicatif pour repérer la zone de rédaction. Depuis les actions d’une ligne ou une sélection de plusieurs lignes, la duplication demande confirmation avant de créer les copies. Le déplacement vers la corbeille demande aussi confirmation et conserve le fonctionnement récupérable de la corbeille, sans suppression définitive.

Ouvrez une entrée dans le panneau flottant. Agrandir l’ouvre en page entière une fois les sauvegardes en attente terminées. Sur un téléphone, ce bouton s’intitule **Ouvrir**. En cas d’échec, le panneau reste ouvert pour permettre la correction. L’en-tête du panneau comporte aussi le menu **Options de la page** (`…`) de l’entrée, entre Agrandir et la fermeture ; déplacer l’entrée vers la corbeille depuis ce menu ferme le panneau et laisse le tableau en place. Une entrée vide reste dans la base jusqu’à suppression.

Les cases des lignes permettent de sélectionner les entrées ; Maj-clic sélectionne une plage. L’infobulle de chaque case indique **Sélectionner** ou **Désélectionner**. La case de l’en-tête (**Sélectionner toutes les entrées**, ou **Tout désélectionner** lorsque toutes le sont) affiche un tiret quand seule une partie des entrées est sélectionnée et une coche quand elles le sont toutes ; cliquée depuis une sélection partielle, elle sélectionne toutes les entrées. Survolez une ligne pour afficher sa marge : la poignée ouvre le menu de l’entrée et réordonne en ordre manuel, et le + insère en dessous de l’entrée ; Option/Alt permet de l’insérer au-dessus. L’insertion adjacente enlève les filtres de la vue active pour montrer la nouvelle entrée. Les entrées cochées ouvrent la barre de sélection flottante : choisissez **Actions**, ou appuyez sur Command+K sur macOS ou Ctrl+K ailleurs, pour les promouvoir en tickets, les **Dupliquer** ou les **Déplacer vers la corbeille**, chacune derrière sa confirmation, et **Demander à Numo** ouvre Numo avec toutes les entrées cochées dans son contexte. Sur un écran tactile, les lignes n’ont pas de marge et leurs cases restent visibles ; la même barre de sélection agit sur les entrées cochées, et le déplacement d’une entrée vers le haut ou le bas n’y est pas disponible.

Le menu de la poignée d’une seule entrée commence par **Ouvrir la page**, puis propose ce que la barre latérale propose pour toute page : **Ajouter une sous-page**, **Ajouter aux favoris**, **Copier**, **Promouvoir en ticket**, **Partager…** et **Exporter**, suivis de **Dupliquer** et **Déplacer vers la corbeille**. Un lecteur voit **Ouvrir la page**, **Copier** et **Exporter**. Lorsque le menu vise plusieurs lignes sélectionnées, il garde **Dupliquer** et **Déplacer vers la corbeille**.

Depuis ce menu, le propriétaire ou un Membre peut choisir **Promouvoir en ticket** pour que Numo transforme cette entrée, son contenu et ses propriétés en un ticket. L’entrée reste dans la base. Lorsque le menu vise plusieurs lignes sélectionnées, promouvez-les plutôt depuis **Actions** dans la barre de sélection : une seule conversation avec Numo crée un ticket par entrée. Le [guide des pages](/fr/documentation/pages#promote-page-to-issue) décrit les questions de Numo et la marche à suivre lorsque l’entrée ne peut pas être enregistrée au préalable.

Une base de données se partage comme une page, depuis **Partager…**, et ses entrées sont toujours partagées avec elle : **Inclure les sous-pages** ne lui est pas proposé. Les visiteurs lisent le tableau et ses vues. Un invité qui a donné son nom sur un lien réglé sur **Peut modifier** modifie la base de données comme une page : valeurs des cellules, cases à cocher, options de sélection, nouvelles entrées avec **Nouveau**, et colonnes. Une valeur qu’un invité change le désigne comme dernier auteur de la modification, sous la forme « Nom (invité) ». Un visiteur sur un lien **Peut lire** et un invité sur un lien **Peut commenter** obtiennent le tableau en lecture seule décrit ci-dessous. Aucun invité ne voit l’historique des versions ni l’activité, son panneau n’affiche que les commentaires, et la sélection de plusieurs entrées pour agir dessus en une fois ne lui est pas proposée. Le [guide des pages](/docs/pages#page-guests) décrit les niveaux d’accès et les invités.

La lecture seule est stricte pour toute personne qui ne peut pas écrire, Lecteurs du projet compris : les cellules ne s’ouvrent pas, rien ne peut être saisi, et il n’y a ni menu de cellule, ni bouton **Nouveau**, ni réglages de colonne. Le tri, le filtrage et la recherche restent disponibles. Ouvrir une entrée l’affiche d’abord dans le panneau latéral, comme dans l’application, et **Agrandir** l’ouvre en pleine page.

### Vues de la base {#database-display}

Une base présente ses entrées à travers des vues, listées au-dessus du tableau. Chaque vue garde son propre classement, son filtre et ses colonnes masquées, et tous les membres du projet voient les mêmes vues. Le propriétaire ou un Membre ajoute une vue avec **Nouvelle vue** (+), qui part de la vue affichée, fait un clic droit sur une vue pour choisir **Renommer la vue** ou **Supprimer la vue**, et fait glisser les vues pour les réordonner. Lorsque les vues ne tiennent plus sur une ligne, une liste déroulante les remplace ; son menu propose **Nouvelle vue**, **Renommer la vue** et **Supprimer la vue**. Les changements de classement, de filtre et de colonnes sont enregistrés dans la vue active pour tout le monde. Une base garde au moins une vue ; avant son premier changement, elle affiche la vue **Tableau** par défaut. Les lecteurs passent d’une vue à l’autre et peuvent en ajuster une pour eux-mêmes jusqu’à ce qu’ils quittent la page. Le navigateur retient la dernière vue ouverte ; la recherche n’est jamais enregistrée. L’ordre manuel est partagé avec l’arbre. Faites défiler horizontalement avec le pavé tactile, Maj et molette ou la barre de défilement en bas de la zone de contenu, qui s’affiche pendant le défilement du tableau. Un écran tactile n’affiche pas cette barre : faites glisser le tableau du doigt. Un aperçu tronqué ne raccourcit pas la valeur stockée. Une entrée avec des valeurs peut se réordonner dans sa base, mais pas sortir de celle-ci. Numo peut lister les vues d’une base et, à votre demande, en créer, les renommer, les réordonner ou les supprimer (jamais la dernière), ou changer leur classement, leurs filtres (tous ou au moins un), leurs colonnes masquées et les calculs sous les colonnes Nombre. Si la base n’a pas encore de vue enregistrée, ce changement enregistre sa vue par défaut, comme le fait votre première modification. Sur la page d’une base, Numo comprend « une vue » comme une vue de la base, et non du tableau des tickets. L’ordre des colonnes ne fait pas partie d’une vue : il relève du schéma de la base. Les clients minddy MCP peuvent gérer les vues de la même façon.

Lorsque Numo est disponible, la fenêtre **Nouvelle vue** comporte aussi un champ **Décrire la vue à Numo (facultatif)**. Indiquez les entrées voulues et leur ordre, par exemple « les entrées en retard qui me sont assignées, les plus anciennes d’abord », puis choisissez **Continuer** : la vue s’ouvre avec toutes les entrées, et Numo règle ses filtres, son tri et ses colonnes dans le panneau voisin. Une icône de chargement accompagne le nom de la vue jusqu’à l’arrivée des changements de Numo. Laissez le champ vide pour régler la vue vous-même.

Ouvrez **Trier par** pour choisir une colonne, puis un sens formulé selon ce que la colonne contient : **A à Z** ou **Z à A** pour le texte et les personnes, **Première option d’abord** ou **Dernière option d’abord** pour une colonne Sélection ou Sélection multiple, triée dans l’ordre de ses options, **Plus petit d’abord** ou **Plus grand d’abord** pour un nombre, **Plus ancien d’abord** ou **Plus récent d’abord** pour une date, **Décochées d’abord** ou **Cochées d’abord** pour une case à cocher, et **De haut en bas** ou **De bas en haut** pour l’ordre manuel. Les listes de colonnes de **Trier par** et de **Filtrer** affichent l’icône du type de chaque colonne.

Faites glisser le bord droit d’un en-tête de colonne pour régler la largeur de la colonne ; double-cliquez sur ce bord pour revenir à la largeur par défaut. Sous une colonne Nombre, survolez le bas du tableau et choisissez **Calculer** pour afficher la **Somme**, la **Moyenne**, le **Minimum**, le **Maximum** ou le **Nombre de valeurs** des entrées que la vue conserve. Les largeurs et les calculs sont enregistrés avec la vue, comme son classement et ses filtres.

Ouvrez **Filtrer** pour composer une liste de conditions avec **Ajouter un filtre** ; **Supprimer ce filtre** en retire une. Chaque condition choisit une colonne, une condition et une valeur, et les conditions dépendent du type de colonne. Texte propose contient, ne contient pas, est, n’est pas, est vide et n’est pas vide. Nombre propose est, n’est pas, supérieur à, inférieur à, est vide et n’est pas vide. Sélection propose est, n’est pas, est vide et n’est pas vide. Sélection multiple, Personnes et Pages liées proposent contient, ne contient pas, est vide et n’est pas vide. Date, Date de création et Dernière modification proposent est le, est dans la période, n’est pas dans la période, est après, est avant, est vide et n’est pas vide. Avec est dans la période ou n’est pas dans la période, choisissez Cette semaine, Ce mois-ci ou Cette année : la vue suit le calendrier, et la semaine commence le jour fixé dans **Premier jour de la semaine** de vos [préférences de compte](/docs/accounts#preferences). N’est pas dans la période garde aussi les entrées sans date. Créé par et Dernière modification par proposent est et n’est pas, avec un membre du projet. Case à cocher correspond à **Cochée** ou **Décochée**. Une condition sans valeur ne filtre pas encore. À partir de deux conditions, choisissez **Tous les filtres** pour garder les entrées qui les respectent toutes, ou **Au moins un filtre** pour celles qui en respectent au moins une. Une vue contient jusqu’à 10 conditions ; une vue enregistrée auparavant avec un seul filtre le conserve.

Les vues se mettent à jour en direct : une vue qu’un membre de l’équipe ou Numo crée ou modifie apparaît sans recharger la page. Tant qu’une base n’a aucune vue enregistrée, faites un clic droit sur sa vue par défaut pour choisir **Renommer la vue** : le renommage l’enregistre comme vue nommée avec les réglages actuels, et **Supprimer la vue** reste indisponible.

Sur un téléphone, choisissez une vue dans la liste déroulante au-dessus du tableau ; son menu propose **Nouvelle vue**, **Renommer la vue** et **Supprimer la vue**. La barre d’outils n’affiche que la recherche, **Paramètres de la vue** et **Nouveau**. **Paramètres de la vue** ouvre une feuille avec **Trier par**, **Filtrer** et **Colonnes**, chacun ouvrant sa propre feuille. La recherche déplie un champ sous la barre d’outils, avec un bouton pour le fermer. Le tableau occupe toute la largeur, avec des lignes plus hautes et des cases toujours visibles. Les cellules de texte et de nombre s’ouvrent dans une feuille inférieure avec un bouton **Enregistrer**, comme les sélections, les personnes et les dates.

Une base de données ouverte dans le panneau latéral, depuis une mention, un lien retour, une page jointe à un ticket ou un lien dans un commentaire, utilise aussi cette barre d’outils compacte sur ordinateur : la liste déroulante des vues, dont le menu propose **Nouvelle vue**, **Renommer la vue** et **Supprimer la vue**, puis la recherche, **Paramètres de la vue** et **Nouveau**. La recherche ouvre un champ dans une fenêtre contextuelle. **Paramètres de la vue** ouvre un menu : **Trier par** présente les colonnes et le sens du tri dans un sous-menu, tandis que **Filtrer** et **Colonnes** ouvrent chacun leur fenêtre contextuelle sous le bouton. Le tableau défile horizontalement dans le panneau, avec sa propre barre de défilement. Une entrée ouverte depuis ce tableau prend sa place dans le panneau ; **Retour**, en haut à gauche du panneau, ramène au tableau, et **Agrandir** ouvre en page entière ce que le panneau affiche.


![Entrée de démonstration avec description, durée 2.5, case cochée et sélection vide.](/documentation/fr/database-entry.webp)

### Annuler et rétablir {#database-undo}

Appuyez sur ⌘Z (Ctrl+Z sous Windows et Linux) pour annuler votre dernière modification dans une base, et sur ⌘⇧Z (Ctrl+Shift+Z) pour la rétablir. Cela couvre la valeur d’une cellule, une colonne ajoutée, renommée, réordonnée, convertie vers un autre type ou supprimée, des options modifiées, une entrée créée, dupliquée, réordonnée ou déplacée vers la corbeille, et les réglages d’une vue : classement, filtres, colonnes masquées, largeurs de colonnes et calculs. Annuler la suppression d’une colonne ou d’une option restaure les valeurs qu’elle avait retirées. Une modification appliquée à plusieurs entrées sélectionnées s’annule en une seule étape.

L’historique appartient à l’onglet ouvert et ne contient que vos propres modifications : il est perdu lorsque vous rechargez la page, et il laisse de côté les modifications des autres membres de l’équipe, de Numo ou d’un agent MCP. Tant que le curseur se trouve dans un champ de texte ou dans le corps d’une page, les mêmes touches annulent la saisie. Si quelqu’un d’autre a modifié la même valeur entre-temps, l’annulation est refusée et le tableau affiche la valeur actuelle.

## Modifier le schéma d’une base {#change-a-database-schema}

Le déplacement d’une colonne commence après un mouvement du pointeur et reste horizontal. Le curseur de déplacement apparaît uniquement pendant le glisser-déposer ; un clic normal ouvre toujours les actions de la colonne. Lorsqu’un en-tête de colonne a le focus, Entrée ou Espace ouvre ses actions. Appuyez sur F8 pour commencer le déplacement au clavier, utilisez Gauche ou Droite, puis Entrée pour confirmer ou Échap pour annuler.

Dans Colonnes, l’œil montre ou masque une propriété, et la poignée d’une ligne de cette liste se fait glisser pour réordonner les colonnes. Au clavier, placez le focus sur la poignée, appuyez sur Espace, déplacez la colonne avec les flèches Haut et Bas, puis appuyez de nouveau sur Espace pour la déposer ; Échap annule. Cliquez sur un en-tête, ou faites un clic droit dessus, pour ouvrir son menu, par exemple pour renommer la colonne, ou faites glisser les en-têtes pour les réordonner ; le nom reste en première position. Les options de sélection simple ou multiple se modifient depuis la cellule ou Colonnes ; noms et couleurs s’enregistrent ensemble.

Masquer change l’affichage, sans supprimer les valeurs. Pour supprimer une colonne personnalisée, choisissez **Supprimer la colonne** dans le menu de son en-tête ou son bouton corbeille dans Colonnes ; une confirmation est demandée dans les deux cas. La suppression retire ses valeurs de chaque entrée. Une notification propose alors **Annuler**, et l’[annulation](#database-undo) rétablit la colonne et ses valeurs tant que la page reste ouverte ; ensuite, la suppression est définitive.

### Convertir le type {#convert-column}

Choisissez la modification d’une colonne personnalisée et son nouveau type. Le dialogue convertit les valeurs lors de l’enregistrement. Si certaines sont incompatibles, l’avertissement indique combien seront effacées. Continuez uniquement si cette perte est acceptable, ou annulez pour garder type et valeurs. Pages liées ne se convertit vers aucun autre type, ni depuis un autre type : la conversion efface toutes les valeurs de la colonne.

Passer à Date de création, Dernière modification, Créé par ou Dernière modification par remplace les valeurs existantes par ce que minddy enregistre pour chaque entrée, et avertit avant de le faire. Après conversion, inspectez des exemples, notamment lorsqu’un nombre, une sélection ou une date peut changer d’interprétation.

Numo et les agents MCP lisent et écrivent les mêmes colonnes : ils peuvent ajouter les colonnes en lecture seule, définir un format de nombre et écrire une date récurrente, y compris un pas de plusieurs unités comme tous les 3 mois. Les agents modifient le schéma avec la révision courante et un jeton de prévisualisation. Un changement concurrent invalide cette prévisualisation. Relisez et prévisualisez de nouveau au lieu de forcer une ancienne conversion ; effacer les valeurs incompatibles nécessite une confirmation explicite.


![Avertissement de conversion : passer de Texte à Nombre efface une cellule incompatible, avec boutons Annuler et confirmation.](/documentation/fr/database-conversion-warning.webp)

## Importer une base et le contenu de ses entrées {#import-a-database}

Créez une base sans colonnes optionnelles ni entrées. Depuis sa bannière, choisissez **Importer une base existante**. Envoyez un ZIP Notion Markdown & CSV avec sous-pages, un CSV de base ou une archive minddy. Si l’archive contient plusieurs bases, choisissez celle à importer.

Vérifiez noms et types suggérés, puis le nombre de pages avant confirmation. Numo peut proposer les types à partir d’un petit échantillon si l’assistance est configurée ; la correspondance manuelle reste disponible. Une propriété source non prise en charge reste du texte. Quand une colonne de nombres, de dates ou de cases à cocher contient une valeur d’une autre nature, la fenêtre l’indique avec sa ligne et sa colonne. Vous pouvez continuer et laisser cette cellule vide, ou importer la colonne en texte pour garder toutes ses valeurs. Un type qui ne convient à aucune valeur de la colonne bloque l’import.

Une colonne de dates accepte les jours écrits `2026-01-15` et les heures écrites `2026-01-15 21:52:08` ou `2026-01-15T21:52:08`, avec ou sans fuseau horaire. Sans fuseau, l’heure est lue dans celui de votre appareil : la cellule vous montre l’heure écrite dans le fichier.

Les dates écrites avec des barres obliques, comme `15/01/2026` ou `1/15/2026 9:52 PM`, sont lues dans un seul ordre pour toute la colonne. Un nombre supérieur à 12 est forcément un jour : une seule date de ce type fixe l’ordre. Quand toutes les dates se lisent dans les deux sens, comme `03/04/2026`, choisissez **Jour/mois** ou **Mois/jour** sous la colonne ; l’ordre de votre langue est sélectionné au départ. Une colonne qui mêle les deux ordres est proposée en texte. Si vous choisissez Date, sélectionnez l’ordre : les dates qui ne le suivent pas sont listées avec les autres valeurs illisibles. Dans une base imbriquée dans une entrée, les dates qui se lisent dans les deux sens restent du texte.

### Contenu conservé et contrôles {#database-import-result}

L’import comprend corps des entrées, documents imbriqués et fichiers locaux présents dans l’archive. Une archive minddy conserve aussi schéma exact et couleurs et réassocie les liens internes de pages et fichiers. Une colonne Pages liées garde les liens vers les pages que l’archive apporte et retire les autres. Les personnes peuvent être associées aux membres du projet cible. L’export Notion ne contient ni schéma original, ni couleurs d’options, ni définitions de formules ; l’import ne récupère pas une information absente.

Les limites sont 20 Mo compressés, 50 Mo décompressés, 1 000 pages et 100 fichiers joints. Chaque fichier garde la limite de 20 Mo. L’écriture en base est transactionnelle. Réessayer la même tentative dans le dialogue ouvert conserve son identifiant de requête : une tentative déjà terminée est retournée sans dupliquer les lignes. Charger un autre fichier ou rouvrir un dialogue peut créer une nouvelle tentative. Après un résultat réseau incertain, inspectez la destination avant de recommencer ; une base déjà remplie ne répond plus au prérequis de destination vide.

Après succès, inspectez entrées, valeurs, sous-pages et fichiers. Gardez l’archive originale jusque-là. En cas d’échec, lisez la première erreur et corrigez format ou correspondance. Ne remplissez pas manuellement la destination en supposant qu’elle répond encore à l’exigence de base vide.


![Vérification d’un CSV local : deux pages d’entrées et deux colonnes, avec le bouton Importer la base.](/documentation/fr/database-import-review.webp)


## Routines pour les nouvelles entrées {#entry-routines}

Le propriétaire du projet peut choisir cette base comme déclencheur dans [Routines](/docs/scheduled-routines#conditions). Les conditions utilisent les propriétés typées de l’entrée. Une entrée vide peut attendre que ses propriétés soient remplies. Création, duplication, import de base et déplacement autorisé vers la base comptent comme arrivées ; une restauration n’en crée pas. Supprimer une propriété référencée ou changer son type nécessite de corriger le filtre de la routine.
