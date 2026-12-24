---
{
  "id": "feedback",
  "locale": "fr",
  "title": "Retours",
  "shareHighlights": [
    {
      "text": "Retours",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Publiez un espace de retours, suivez les demandes, modérez les contributions et reliez les retours retenus au travail du projet.",
  "topic": "Retours et demandes",
  "type": "guide",
  "audiences": [
    "owner",
    "visitor",
    "member"
  ],
  "workflows": [
    "F01",
    "F02",
    "F03",
    "F04",
    "F05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 20,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "content/knowledge/feedback.md",
      "components/project-feedback-settings.tsx",
      "app/api/projects/[id]/feedback/settings/route.ts",
      "lib/server/feedback/posts.ts",
      "app/f/[token]/feedback-auth.tsx",
      "app/f/[token]/actions.ts",
      "app/f/[token]/me/page.tsx",
      "lib/server/feedback/otp.ts",
      "lib/feedback/types.ts",
      "components/feedback/feedback-team-page.tsx",
      "lib/server/feedback/comment-guard.ts",
      "app/api/projects/[id]/feedback/[postId]/comments/route.ts",
      "app/api/projects/[id]/feedback/[postId]/promote/route.ts",
      "app/api/projects/[id]/feedback/[postId]/link/route.ts",
      "lib/server/feedback/merge.ts",
      "lib/server/feedback/status-sync.ts",
      "lib/server/feedback/notify.ts",
      "components/feedback/feedback-settings-shared.tsx",
      "lib/server/feedback/public-nav.ts",
      "app/f/[token]/voice/route.ts",
      "app/f/[token]/feedback-board-client.tsx",
      "lib/server/feedback/voice.ts",
      "lib/server/feedback/voice-limits.ts",
      "supabase/migrations/20270106320000_atomic_public_feedback_and_share_limits.sql",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "app/f/[token]/public-comments.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "components/settings/collaboration-board-group.tsx",
      "components/feedback/feedback-setup-wizard.tsx"
    ]
  },
  "review": {
    "revision": 20,
    "fact": "agent:claude-code (MIN-1297: on a local instance the feedback setup offers the API alone, checked against components/feedback/feedback-setup-wizard.tsx and components/settings/collaboration-board-group.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; 2 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: the settings checklist now greys out a password-protected share with its note and leaves out a disabled link, checked against app/api/projects/[id]/feedback/settings/route.ts, components/feedback/feedback-settings-shared.tsx, lib/server/feedback/public-nav.ts and messages/*.json; the privacy footer left the public pages (components/public-page-shell.tsx), so feedback-pages-and-views-workflow was recaptured on 2026-12-07 from a local candidate against the preview demo account and inspected; the settings checklist was not exercised in a browser); agent:claude-code (MIN-1060 collaboration board: board publication, tabs and visibility sections rewritten against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx, components/share-board-switch.tsx, lib/server/share-board.ts, lib/server/feedback/public-nav.ts and messages/*.json; the Sharing tab, the row and dialog switches, the anonymous board tabs and a protected tab's password prompt were exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 from the Sharing tab with the demo account and inspected in en and fr; SSO and accent color not exercised); agent:claude-code (MIN-1060 optional Feedback tab: the Feedback tab switch, the Feedback on the board switch, visitor identity moved to the Feedback settings, the Copy link button and the single-tab rule, checked against components/settings/collaboration-board-group.tsx, components/project-feedback-settings.tsx, lib/server/feedback/public-nav.ts and messages/*.json, and exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in en and de); agent:claude-code (MIN-1060: the Feedback tab row of the board card now links to the Feedback settings instead of carrying a switch, checked against components/settings/collaboration-board-group.tsx and messages/*.json; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in fr); agent:claude-code (MIN-1060 tab order: the Tab order row of the board card, checked against components/settings/board-tab-order.tsx and lib/server/feedback/public-nav.ts and exercised with mouse and keyboard on a local candidate against the preview database; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales); agent:claude-code (MIN-1060 board chrome: tabs carry an icon and the application's tab style, the content sits in a framed pane on desktop, a tab change shows the target's skeleton, and the email confirmation dialog verifies the code once typed, with Resend code and Change email, checked against components/public-board-tabs.tsx, components/public-page-shell.tsx, components/public-board-content.tsx, app/f/[token]/feedback-auth.tsx and messages/*.json; the email step was exercised in a browser on a local candidate and the code step only with its screen forced, since the candidate sends no email; publish-a-feedback-board-workflow, submit-and-follow-feedback-workflow and feedback-pages-and-views-workflow recaptured on 2026-12-07 in the six locales; no prose correction needed); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: the board on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, components/reachability-note.tsx, components/settings/collaboration-board-group.tsx, components/feedback/feedback-setup-wizard.tsx and components/pages/share-choices.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-863: board sign-in without application email (no email-code sign-in, reading stays open, SSO still identifies), checked against app/f/[token]/feedback-auth.tsx, app/f/[token]/header-identity.tsx, app/f/[token]/me/me-client.tsx, lib/server/feedback/otp.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: fr paragraph on protected shares in the tab checklist rewritten with the catalog note; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: fr changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (fr MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "api-and-webhooks"
  ],
  "aliases": [
    "publish-a-feedback-board",
    "submit-and-follow-feedback",
    "moderate-feedback",
    "feedback-to-issue",
    "feedback-pages-and-views"
  ],
  "tags": [
    "Publier un tableau de retours",
    "Soumettre, voter et suivre un retour",
    "Examiner les retours en privé et répondre publiquement",
    "Fusionner des retours et les relier à la livraison",
    "Ajouter pages et vues publiques au tableau"
  ],
  "figures": [
    {
      "id": "publish-a-feedback-board-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/publish-a-feedback-board-workflow.webp",
      "alt": "Carte Tableau de collaboration activée, avec l’URL publique masquée et son bouton Copier le lien, la ligne Onglet Retours avec son bouton Paramètres des retours, l’ordre des onglets et l’interrupteur de la couleur d’accent.",
      "caption": "Dans l’onglet Partage, le propriétaire active le tableau de collaboration. La ligne Onglet Retours mène aux paramètres des retours. L’URL de ce tableau de démonstration est masquée.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        948,
        470
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "submit-and-follow-feedback-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/submit-and-follow-feedback-workflow.webp",
      "alt": "Formulaire visiteur avec titre, description et visibilité publique activée.",
      "caption": "Un visiteur identifié soumet un besoin et choisit sa visibilité. L’exemple a été réellement envoyé avec la revue automatique désactivée.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        624,
        394
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-objective-selection",
      "kind": "screenshot",
      "src": "/documentation/fr/feedback-objective-selection.webp",
      "alt": "Aperçu des composants de sélection d’objectif pour un retour et une intégration, tous deux réglés sur Docs.",
      "caption": "Sélecteurs d’objectif avec des données de démonstration. Les nouveaux retours héritent du réglage de l’intégration.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-10-10",
      "viewport": [
        680,
        301
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-pages-and-views-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/feedback-pages-and-views-workflow.webp",
      "alt": "Guide des retours publié, sélectionné dans la navigation du board et lisible sans connexion.",
      "caption": "Partagez une page, puis activez Inclure sur le tableau de collaboration pour son lien. Cette page de démonstration a été ouverte anonymement ; son URL opaque conserve `noindex`.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1328,
        668
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "publish-a-feedback-board-workflow",
    "submit-and-follow-feedback-workflow",
    "feedback-objective-selection",
    "feedback-pages-and-views-workflow"
  ]
}
---

Les retours relient les demandes des visiteurs au travail de revue et de réalisation de l’équipe. Le propriétaire configure le tableau public, les visiteurs soumettent et suivent leurs demandes, et les membres les modèrent ou les associent à des tickets. Distinguez les réponses publiques, les notes internes et les pages ou vues publiées séparément lorsque vous gérez les accès.

## Publier un tableau de retours {#publish-a-feedback-board}

En tant que propriétaire, ouvrez **Retours** dans les paramètres du projet et terminez la configuration si le projet n’en a pas. Elle active le tableau de collaboration du projet avec son onglet **Retours**, où les visiteurs publient et votent. Le tableau lui-même se gère dans l’[onglet **Partage**](/docs/projects#shared-items) : son interrupteur, son **URL publique**, la ligne **Onglet Retours** et la couleur d’accent. Choisissez **Copier le lien** à côté de l’URL publique et ouvrez-la dans un navigateur déconnecté pour contrôler ce que voit un visiteur. Seul le propriétaire peut modifier la publication, renouveler les jetons ou gérer le secret SSO.

Les retours sont facultatifs sur le tableau. L’interrupteur de la carte **Retours sur le tableau**, dans **Retours**, les active ou les désactive. Dans **Partage**, la ligne **Onglet Retours** indique l’état, et **Paramètres des retours** ouvre cette carte. Une fois désactivé, le tableau garde ses autres onglets, son adresse ouvre le premier d’entre eux et les pages de retours sont indisponibles. La carte **Retours sur le tableau** règle aussi les commentaires publics, l’affichage des catégories et l’identification des visiteurs, par un code reçu par e-mail ou par le SSO configuré. Vérifiez les données visibles avant de diffuser l’URL. Les visiteurs lisent sans s’identifier ; publier, voter et commenter demandent une identité sur le tableau. Les représentations publiques n’exposent ni l’e-mail ni le vrai nom des visiteurs, mais l’équipe peut traiter en privé les retours identifiés.

Sur une instance auto-hébergée que seul cet ordinateur peut joindre, comme une [instance locale](/docs/install-locally#inbound-reachability), les visiteurs ne peuvent pas ouvrir le tableau. La configuration des retours n’y propose donc pas de tableau, seulement l’API de retours pour votre propre app, et indique que seul du code exécuté sur cet ordinateur peut l’appeler. Un tableau déjà activé reste dans l’onglet **Partage**, où vous pouvez le désactiver. Sur une adresse de réseau privé ou de VPN, seuls les appareils qui y sont connectés peuvent ouvrir le tableau.

### Publication et ingestion sont distinctes {#channels}

Désactiver le tableau, ou son onglet **Retours**, rend les pages de retours indisponibles pour les visiteurs. L’ingestion de serveur à serveur utilise une clé d’intégration feedback distincte et peut continuer sans eux. Le choix de visibilité d’un retour, son état de revue et son statut spam contrôlent aussi son affichage : activer le tableau ne publie pas à lui seul tous les retours.

Le propriétaire active ou désactive la **Revue par Numo** dans les réglages Retours du projet ; il n’y a pas de réglage distinct au niveau de l’instance. Revue activée, les soumissions du tableau public et des intégrations attendent leur revue avant publication, tandis que les retours créés par l’équipe ne sont pas retenus. Tout ce qui est signalé comme sensible, par exemple une vulnérabilité ou des données personnelles, devient privé et attend sous **À revoir**. La revue s’appuie sur le fournisseur IA de l’instance et sur le budget IA du propriétaire du projet : quand ce budget est épuisé, les retours attendent, visibles de l’équipe seulement, sauf si le propriétaire active **Publier sans revue si le budget IA est épuisé**. Revue désactivée, les retours sont publiés tels quels, sans catégories automatiques, filtrage des canulars ni contrôle de confidentialité. Il en va de même quand le propriétaire n’a aucune IA, ni celle de l’instance ni une clé à lui : la revue ne s’exécute pas. Vérifiez la file de revue après une soumission de démonstration. Numo n’envoie une réponse publique que sur demande explicite.

![Carte Tableau de collaboration activée, avec l’URL publique masquée et son bouton Copier le lien, la ligne Onglet Retours avec son bouton Paramètres des retours, l’ordre des onglets et l’interrupteur de la couleur d’accent.](/documentation/fr/publish-a-feedback-board-workflow.webp)

## Soumettre, voter et suivre un retour {#submit-and-follow-feedback}

Ouvrez l’URL publique du board. Vous pouvez lire les retours publics sans compte minddy. Pour soumettre, voter ou commenter, identifiez-vous par le code e-mail du board ou le lien SSO du produit. Les codes par e-mail demandent l’e-mail applicatif de l’instance : sans lui, le tableau ne propose pas de connexion par code, les visiteurs peuvent toujours le lire, et seul le lien SSO du produit les identifie. Un code reste valable dix minutes et autorise cinq tentatives ; attendez au moins soixante secondes avant d’en demander un autre. Ne partagez jamais ce code.

Recherchez les demandes existantes avant d’en publier une. Donnez un titre précis et décrivez le besoin et son contexte. Le titre accepte 200 caractères et le corps 10 000. L’option publique est cochée par défaut ; décochez-la pour adresser la demande en privé à l’équipe. Vérifiez que le texte ne contient pas de secrets avant l’envoi. Une modération facultative peut maintenir la demande en attente avant son affichage public.

Utilisez le microphone du formulaire pour dicter le titre et la description. Identifiez-vous d’abord sur le tableau, autorisez l’accès au microphone, puis arrêtez l’enregistrement et relisez le texte avant de choisir Envoyer. La dictée remplit le brouillon ; elle ne soumet pas la demande. Sa disponibilité dépend des fournisseurs de transcription et d’IA fonctionnels de l’instance et du budget IA du propriétaire du projet ; il n’y a pas de réglage distinct de l’instance pour la voix. Le microphone n’apparaît que si le propriétaire du projet dispose de la transcription et de l’IA ; la configuration du visiteur n’entre pas en compte. La consommation est imputée à ce propriétaire selon ses réglages de fournisseurs, plutôt qu’au compte du visiteur.

Les enregistrements du tableau public sont limités à 10 MiB. La transcription autorise 20 requêtes par visiteur identifié et 40 par adresse IP et par heure, pour chaque tableau ; l’interprétation du brouillon a une limite distincte de 40 requêtes par visiteur et par heure. Ces limites sont distinctes de celles de la dictée du compte. En cas de message de limitation, attendez avant de réessayer ; si la voix est indisponible, saisissez la demande au clavier.

### Voter, commenter et suivre {#follow}

Votez pour une demande existante plutôt que de la dupliquer. Votre identité dispose d’un vote par retour, sur une demande que vous pouvez encore lire : publique, ou la vôtre. Pour commenter, vous devez vous identifier et les commentaires publics doivent être activés ; un commentaire public accepte 5 000 caractères. Un long fil s’ouvre sur ses derniers commentaires ; choisissez **Afficher les commentaires précédents** pour lire la suite. Vous pouvez supprimer définitivement votre propre commentaire après confirmation, et l’équipe peut modérer les commentaires publics.

Ouvrez Mes retours pour retrouver vos demandes et vos votes, selon les droits de votre identité actuelle. Consultez leur statut public et les réponses de l’équipe à cet endroit ou sur la demande. Les notes réservées à l’équipe ne sont pas des réponses publiques. Si le SSO a expiré, revenez par un nouveau lien du produit ; un changement de navigateur ou d’identité peut modifier cette liste personnelle.

![Formulaire visiteur avec titre, description et visibilité publique activée.](/documentation/fr/submit-and-follow-feedback-workflow.webp)

## Examiner les retours en privé et répondre publiquement {#moderate-feedback}

Les filtres de la liste combinent statut, objectif, catégories, auteur, source et état de modération ; la visibilité est proposée lorsque le board public est activé. Plusieurs choix pour une propriété sont des alternatives ; les différentes propriétés se cumulent. Réinitialisez les filtres pour retrouver la liste initiale. La liste affiche jusqu’à 500 demandes correspondant à ces filtres à la fois. Ouvrez le sous-menu d’une propriété pour sélectionner ses valeurs ; le nombre indique combien sont sélectionnées. Saisissez du texte dans le champ de recherche du menu pour trouver une valeur dans n’importe quelle propriété, par exemple un auteur, sans ouvrir son sous-menu. Sur mobile, les filtres s’ouvrent dans un panneau qui liste chaque propriété avec ses valeurs.

Le propriétaire du projet et les Membres ouvrent sa rubrique Retours et choisissent une demande dans la file de revue ou la liste. Les lecteurs peuvent lire les demandes, mais pas les modérer. Lisez la soumission d’origine, le choix public ou privé, l’état de revue et les éventuelles suggestions de modération ou de doublon. Vous pouvez clarifier le titre et le corps canoniques tout en conservant les textes soumis d’origine. Attribuez des catégories et un statut public adapté ; un spam n’apparaît jamais sur le board public. Une demande privée reste distincte d’une demande publique simplement en attente.

Une traduction facultative s’affiche à côté du texte source pour l’équipe ; le board public conserve le retour tel qu’il a été écrit. Vérifiez les classifications IA avant de vous y fier. Si un retour est lié à un ticket, son statut est contrôlé par ce ticket et ne peut pas être modifié indépendamment.

Pour agir sur plusieurs retours à la fois, maintenez Maj et cliquez sur chaque retour de la liste ; les retours sélectionnés prennent un fond teinté, et un clic dans l’espace vide de la liste vide la sélection. Choisissez **Actions** dans la barre flottante, ou appuyez sur Command+K sur macOS ou Ctrl+K ailleurs, pour **Changer le statut**, **Changer l’objectif**, **Ajouter une catégorie** ou **Retirer une catégorie**, **Changer la visibilité** quand le tableau est publié, publier les analyses IA en attente, ou **Déplacer vers la corbeille** après confirmation. **Décliné** et **Spam** demandent la même confirmation que sur un seul retour, et un retour dont le statut suit un ticket lié le conserve. **Demander à Numo** dans la barre, ou @, ouvre Numo avec tous les retours sélectionnés dans son contexte.

### Notes et réponses publiques {#responses}

Choisissez la discussion interne pour les notes d’équipe. Les réponses publiques sont visibles aux visiteurs : vérifiez la visibilité avant l’envoi. Un lecteur disposant de **Peut commenter** peut participer aux fils de discussion internes, mais ne peut pas répondre publiquement sur le board. Une réponse hérite de la visibilité de son fil ; choisir le mode interne dans le composeur ne rend pas privée une réponse à un fil public. Les réponses publiques de Numo exigent une demande explicite ; mentionner Numo dans un commentaire public ne déclenche pas de réponse automatique.

Les membres de l’équipe peuvent supprimer des commentaires publics pour les modérer. Seul l’auteur peut modifier son texte ; l’équipe ne réécrit jamais les propos des visiteurs. Les commentaires internes conservent leurs règles réservant les actions à l’auteur. Après une réponse publique ou une modération, consultez le board déconnecté pour vérifier la visibilité obtenue.

### Choisir un objectif pour un retour {#feedback-objective}

La liste affiche l’objectif lié sous l’auteur et les catégories. Dans les propriétés de l’objectif, le nombre de retours comprend ses demandes non supprimées et non fusionnées, y compris les demandes privées accessibles à l’équipe. Cliquez sur ce nombre pour ouvrir les retours filtrés sur cet objectif, tous statuts inclus.

En tant que propriétaire ou Membre, choisissez **Objectif** dans les propriétés du retour ou lors de sa création en interne. Choisissez **Aucun** pour retirer le lien. L’objectif doit appartenir à ce projet. Ce lien reste interne et n’expose pas les objectifs privés sur le tableau public. Il ne contribue pas à la progression des tickets.

Le propriétaire du projet peut choisir un objectif facultatif lors de la création d’une intégration de retours dans **Paramètres du projet** → **Intégrations**, ou le modifier ensuite sur la ligne **Objectif des nouveaux retours** sous une intégration de retours existante. Ce sélecteur peut aussi créer un nouvel objectif. Les nouveaux retours reçus par l’API héritent de cet objectif, y compris avec `analyze: false` ; modifier ce réglage ne déplace pas les retours existants. Si l’objectif est dans la corbeille, choisissez un objectif actif ou retirez le réglage avant un nouvel envoi. Numo ne choisit jamais d’objectif lors de la revue des retours. Demandez-lui explicitement de lier ou délier un retour si vous souhaitez son aide.

La conversion en ticket reprend l’objectif et les catégories du retour. Vous pouvez les modifier dans le formulaire de création. Sans objectif choisi, la conversion laisse ce champ vide, même si Smart Fill est activé. Modifier ensuite l’objectif du retour ne déplace pas un ticket déjà lié. Une fusion exige que les deux retours aient le même objectif, ou n’en aient aucun ; alignez leurs objectifs si l’équipe décide qu’ils décrivent le même besoin.

Un groupe fusionné partage un seul objectif. Modifier l’objectif du retour principal met aussi à jour les retours absorbés, pour permettre une nouvelle fusion du groupe.

![Aperçu des composants de sélection d’objectif pour un retour et une intégration, tous deux réglés sur Docs.](/documentation/fr/feedback-objective-selection.webp)

## Fusionner des retours et les relier à la livraison {#feedback-to-issue}

En tant que propriétaire ou Membre, ouvrez la demande, choisissez **Fusionner dans…** et sélectionnez la demande canonique du même projet dans la palette de commandes. L’entrée n’apparaît que si une autre demande peut l’accueillir. Lisez d’abord les deux besoins : des formulations similaires ne prouvent pas qu’ils visent le même résultat. La demande courante devient le doublon, les votes sont réunis par identité et le doublon redirige vers la demande canonique. Si la demande canonique n’est pas publique, l’auteur du doublon l’ouvre toujours, en lecture seule, et les autres visiteurs n’obtiennent aucune page. Examinez l’événement de fusion dans l’activité ; l’annulation utilise cet événement. Refusez une suggestion de fusion IA incorrecte plutôt que de l’accepter pour vider la file.

### Créer ou lier du travail {#work}

Créez un ticket à partir de la demande si le travail n’est pas encore suivi. Vérifiez les champs de création avant de confirmer ; sans champs fournis, la promotion crée par défaut un ticket dans le `backlog`. Si un ticket existe déjà, utilisez plutôt l’action de liaison. **Lier à un ticket existant** ouvre la palette de commandes sur les tickets du projet, sauf ceux annulés ou en doublon. Décrire le besoin liste aussi des tickets trouvés [par le sens](/docs/navigation#search-by-meaning) sous **Liés par le sens**, après les correspondances textuelles, ce qui aide quand la demande ne reprend pas les mots du ticket. Un retour déjà lié ne peut pas être promu de nouveau. Retirer la liaison demande d’abord une confirmation ; cela conserve le dernier statut public et arrête la relation avec le ticket.

Le statut lié suit celui du ticket : `triage`/`backlog`/`duplicate` → `open` ; `todo` → `planned` ; `in_progress`/`in_review` → `in_progress` ; `done` → `shipped` ; `canceled` → `declined`. Replacer le travail dans le `backlog` rouvre aussi le statut du retour. Vérifiez le ticket lié et la demande en navigation déconnectée après un changement d’état.

Les notifications de l’équipe à l’arrivée d’un retour dépendent de sa source et de sa transition de revue. Ne promettez pas à un votant un e-mail automatique pour chaque fusion ou mise à jour de ticket ; il peut consulter le statut public et les réponses dans Mes retours. La liaison rend l’avancement visible sans exposer le ticket privé lui-même.


## Ajouter des pages, des bases de données et des vues au tableau de collaboration {#feedback-pages-and-views}

Le tableau de collaboration réunit les liens de partage que vous y placez et, quand son onglet **Retours** est activé, les retours, chacun dans un onglet. Un lien laissé hors du tableau reste un lien direct : il s’ouvre par sa propre adresse et n’affiche aucun onglet.

Partagez d’abord la page, la base de données ou la vue. Activez ensuite **Inclure sur le tableau de collaboration** à la dernière étape de l’assistant de partage ou dans les réglages du lien. Le propriétaire dispose aussi de l’interrupteur **Sur le tableau** sur chaque ligne de l’[onglet **Partage**](/docs/projects#shared-items). L’interrupteur n’apparaît que si le tableau est activé. Les onglets suivent la ligne **Ordre des onglets** de cet onglet, et un lien placé ensuite sur le tableau arrive en dernier.

Un lien protégé par mot de passe peut figurer sur le tableau : son onglet affiche son nom avec un cadenas, et son ouverture demande le mot de passe. Laissez un lien hors du tableau si même son nom doit rester privé. Un lien désactivé n’a pas d’onglet.

### Vérifier et retirer l’accès {#visibility}

Ouvrez le tableau sans être connecté. Parcourez les onglets et vérifiez leurs titres et leur contenu ; un onglet protégé doit demander son mot de passe. Le tableau et les liens qui y sont placés affichent le même en-tête et les mêmes onglets. Avec un seul onglet, aucune navigation n’est affichée.

Pour retirer un onglet, désactivez **Inclure sur le tableau de collaboration** pour ce lien. Cela retire l’onglet, pas le lien : arrêtez le partage pour retirer l’accès direct. Désactiver le tableau retire tous les onglets et les pages de retours ; chaque lien reste accessible par sa propre adresse. Après un changement, vérifiez à la fois le tableau et l’adresse du lien.

![Guide des retours publié, sélectionné dans la navigation du board et lisible sans connexion.](/documentation/fr/feedback-pages-and-views-workflow.webp)
