---
{
  "id": "notifications-and-inbox",
  "locale": "fr",
  "title": "Boîte de réception et notifications",
  "shareHighlights": [
    {
      "text": "réception",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "notifications",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Lisez l’activité non lue, les mentions et les invitations dans votre boîte de réception minddy, puis choisissez les catégories de notification à recevoir et leurs canaux.",
  "topic": "Planifier et retrouver le travail",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 23,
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
      "lib/server/agent/pr-notify.ts",
      "content/knowledge/productivity.md",
      "components/inbox-popover.tsx",
      "components/inbox-content.tsx",
      "components/settings/account-notifications-section.tsx",
      "components/notification-badge.tsx",
      "components/settings/account-settings-page.tsx",
      "lib/server/notifications.ts",
      "lib/server/numo-notes.ts",
      "lib/notification-prefs.ts",
      "components/mobile-navigation.tsx",
      "components/inbox-row.tsx",
      "lib/notification-line.ts",
      "mobile/README.md",
      "components/app-rail.tsx",
      "lib/product-email-prefs.ts",
      "components/settings/account-email-section.tsx",
      "lib/server/product-email/onboarding.ts",
      "lib/server/product-email/alerts.ts",
      "app/email/unsubscribe/page.tsx",
      "app/api/email/unsubscribe/route.ts",
      "lib/instance-alerts.ts",
      "lib/server/push/routing.ts",
      "components/device-presence.tsx",
      "lib/push/dismiss.ts",
      "lib/server/push/inbox-seen.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/fr.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1105 passages translated from en with catalog UI labels from messages/fr.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (fr MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-914 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Suivre les notifications et invitations"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-inbox.webp",
      "alt": "Inbox sur la vue Toutes avec des mentions, assignations et commentaires de démonstration : chaque ligne nomme qui a agi, le ticket en pastille et son titre.",
      "caption": "Chaque ligne indique qui a agi, ce qui s’est passé sur le ticket et son titre. Les lignes lues sont atténuées ; Toutes liste les notifications lues et non lues.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        528,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "notifications-and-inbox-steps"
  ]
}
---

## Consulter la boîte de réception {#notifications-and-inbox}

Ouvrez la boîte de réception avec son icône dans la colonne d’icônes, au bord gauche de la fenêtre, depuis son bouton dans la barre en bas de l’écran sur téléphone, ou en appuyant sur G puis I hors d’un champ de texte. Une pastille rouge sur l’icône additionne les notifications non lues et les invitations en attente, et sur téléphone un point marque son bouton ; une PWA installée affiche le même nombre sur son icône d’application. La boîte de réception s’ouvre dans un volet, ou dans un panneau sur téléphone, et liste les notifications de la plus récente à la plus ancienne, chacune avec son heure. Dès que vous tapez dans la palette de commandes, elle trouve aussi les notifications : en choisir une ouvre la boîte de réception sur la vue qui la liste, Non lues ou Toutes, et la met en évidence sans la marquer comme lue.

Elle s’ouvre sur la vue Non lues. Les onglets en haut (un sélecteur sur téléphone) passent à Toutes, qui affiche aussi les notifications lues, ou à Mentions, qui ne garde que les mentions dans les commentaires et les pages. Chaque ligne nomme qui a agi (un membre, Numo, Smart Fill, un agent MCP, le tableau des retours ou la forge), dit ce qui s’est passé sur le ticket, la page, la pull request ou le projet affiché en pastille, et ajoute du contexte quand il y en a, comme l’extrait du commentaire ou le titre du ticket. Sélectionnez une ligne pour ouvrir son ticket, sa page ou sa pull request. Ouvrir une notification la marque comme lue. Sur téléphone, balayez une ligne vers la droite pour la marquer comme lue ou non lue, ou vers la gauche pour la supprimer. Sur ordinateur, pointer une ligne affiche Marquer comme lue ou Marquer comme non lue, et Tout marquer comme lu, dans le menu Plus d’actions à côté du sélecteur, efface tous les repères non lus. Repasser en non lu rétablit ce repère d’activité ; cela n’annule pas le changement du ticket ou de la page. Une notification pointe vers du travail accessible ; elle ne remplace pas son contenu actuel.

Numo peut aussi vous laisser un message : un titre court qui nomme l’élément concerné, avec une ou deux phrases de contexte si besoin, sur un point qui demande votre attention, écrits par l’une de vos routines ou dans une conversation où vous lui avez demandé de vous prévenir plus tard. Il porte l’icône de Numo, et le sélectionner ouvre le ticket, l’objectif, la page, la pull request ou la routine dont il parle, ou le projet s’il n’en nomme aucun. Numo n’écrit ces messages qu’à vous, jamais aux autres membres, et n’envoie pas deux fois le même message sur le même élément dans la même journée.

Une routine vous prévient d’elle-même lorsqu’une occurrence échoue, épuise son budget ou ne peut pas démarrer. Une occurrence qui se termine normalement ne vous parvient que sous forme de message de Numo. Voir [Routines](/docs/scheduled-routines#runs).

La boîte de réception suit aussi les pull requests des dépôts liés à vos projets. Quand l’une d’elles s’ouvre, tous les membres du projet sont prévenus, sauf la personne qui l’a ouverte ; une pull request ouverte par un bot GitHub n’est pas annoncée. Vous êtes aussi prévenu quand quelqu’un demande votre review, et quand une de vos pull requests est approuvée, reçoit une demande de changements sur GitHub, est fusionnée ou échoue en CI. Une pull request est la vôtre quand elle a été ouverte depuis le compte GitHub ou GitLab [connecté à votre compte minddy](/docs/git#git-accounts-and-repositories), ou par l’[agent de code](/docs/code-agent#code-agent-pull-requests) dans une de vos conversations. Ce que vous faites vous-même ne vous notifie jamais, contrairement à une pull request ouverte par votre agent ou à une fusion automatique. Tant que la **Correction automatique** s’occupe d’une CI en échec, vous ne recevez rien, sauf si elle abandonne. Chaque pull request garde une seule ligne non lue, la dernière nouvelle.

Quand Numo répond à une mention `@Numo` dans un commentaire par une question, il la publie dans le fil et vous recevez dans l’Inbox une notification indiquant qu’il attend votre réponse, avec la question en contexte. Répondez dans le même fil et Numo reprend.

Supprimer, affiché en pointant une ligne sur ordinateur, retire cette notification après confirmation, et Supprimer les lues, dans le menu Plus d’actions, retire toutes les notifications lues après confirmation. Ces deux suppressions sont définitives ; les notifications non lues restent, et le ticket, la page ou la pull request visés ne sont pas touchés.

Les invitations de projet en attente apparaissent en tête des vues Non lues et Toutes, avec les boutons Refuser et Rejoindre. Chacun demande une confirmation : vérifiez le projet et la personne qui vous invite avant de répondre ; rejoindre ouvre ensuite le projet. Quand quelqu’un accepte ou refuse une invitation que vous avez envoyée, Inbox vous en informe ; aucun interrupteur de catégorie ne masque ces réponses. Les anciens liens Inbox ouvrent l’accès actuel plutôt qu’une page séparée.

![Inbox sur la vue Toutes avec des mentions, assignations et commentaires de démonstration : chaque ligne nomme qui a agi, le ticket en pastille et son titre.](/documentation/fr/work-inbox.webp)

## Choisir les canaux {#notification-preferences}

Choisissez Paramètres de l'inbox dans le menu Plus d’actions de la boîte de réception, ou ouvrez Paramètres du compte puis l’onglet Notifications. Trois groupes d’interrupteurs décident de ce qui vous notifie. Notifications des projets regroupe Assignations, Mentions, Commentaires, Pages et Retours. Notifications des pull requests a un interrupteur par événement : Nouvelles pull requests, Demandes de review, Approbations, Demandes de changements, Fusions et Échecs de CI. Notifications des agents regroupe Agents de code, Questions de Numo, Messages de Numo et Routines. Couper un interrupteur arrête les futures notifications de ce type, dans la boîte de réception et sur vos appareils ; cela ne retire pas les notifications déjà reçues. Agents de code n’agit que sur vos appareils : il coupe l’alerte reçue quand [un agent a terminé, s’est arrêté sur une erreur ou vous attend](/docs/code-agent#follow-code-turn), qui n’apparaît jamais dans la boîte de réception. Sur une instance self-hosted, les administrateurs reçoivent aussi une notification Variables de l’instance lorsqu’un autre administrateur modifie une variable de l’instance ; aucun interrupteur ne la désactive. Ils reçoivent aussi les [alertes sur le serveur](/fr/documentation/self-hosted-diagnostics#alerts), qui ont leur propre interrupteur dans l’administration. Voir [modifier les variables de l’instance](/docs/instance-administration#instance-variables).

La section Notifications push du même onglet liste les appareils qui reçoivent des alertes. La livraison navigateur, PWA, application iOS ou desktop nécessite aussi l’enregistrement de l’appareil et la permission du système. Désactiver ou retirer un appareil n’arrête les alertes que sur cet appareil ; votre boîte de réception et ses catégories ne changent pas.

Chaque notification arrive sur un seul appareil, celui que vous utilisez le plus probablement. Parmi les appareils utilisés dans les dernières minutes, l’application de bureau passe en premier, puis votre téléphone ou votre tablette, puis le navigateur. L’application de bureau compte comme utilisée tant que vous vous servez de l’ordinateur, dans n’importe quelle application, jusqu’à ce que vous le verrouilliez ou le mettiez en veille. Un navigateur compte tant que vous travaillez dans l’onglet de minddy. Quand vous n’en utilisez aucun, la notification arrive sur votre téléphone ; si vous n’en avez pas, sur l’application de bureau, puis dans le navigateur. Quand un appareil est injoignable, le suivant reçoit la notification. Elle n’est pas renvoyée plus tard sur un autre appareil, mais elle reste dans votre boîte de réception. Une application de bureau qui n’a pas été mise à jour compte comme utilisée tant qu’elle est ouverte, même sur un ordinateur verrouillé.

Quand vous ouvrez la boîte de réception, ses notifications disparaissent du centre de notifications de l’appareil que vous utilisez, là où le système garde les alertes passées. Elles restent non lues dans la boîte de réception jusqu’à ce que vous les ouvriez ou les marquiez comme lues. Les alertes des agents de code restent dans le centre de notifications, car la boîte de réception ne les liste pas. Dans les applications iOS et macOS, il faut la dernière version de l’application.

Vos autres appareils effacent les mêmes notifications, mais gardent celles envoyées après l’ouverture de la boîte de réception. Un appareil où minddy est ouvert le fait aussitôt. Sur un iPhone ou un iPad, c’est iOS qui choisit le moment, parfois quelques minutes plus tard. Un appareil où minddy est fermé le fait la prochaine fois que vous y ouvrez minddy ; c’est aussi le cas d’un iPhone où vous avez fermé l’application en la balayant.

Si une notification mène à un contenu inaccessible, vérifiez adhésion et éventuelle suppression. Pour un push manquant, contrôlez permission et enregistrement avec la [section des notifications d’appareil](/fr/documentation/applications#devices-and-notifications) ; la boîte de réception reste utile pour examiner l’activité. Ne transmettez ni cookies de session ni contenu privé de notification dans des captures de diagnostic.

## Choisir les e-mails que vous recevez {#product-emails}

En plus des invitations et des liens de connexion, minddy peut vous envoyer trois sortes d’e-mails, chacune avec son interrupteur sous E-mail dans l’onglet Notifications des Paramètres du compte :

- Premiers pas : un seul e-mail environ une heure après votre inscription, avec l’étape suivante adaptée à votre compte : créer un premier projet, ajouter un premier ticket, ou connecter un agent de code et installer les applications desktop et iOS.
- Alertes d’utilisation : un e-mail quand votre compte atteint sa limite mensuelle d’utilisation de l’IA, avec la date à laquelle les fonctionnalités d’IA reprennent. Vous le recevez au plus une fois par période d’utilisation, et jamais pendant votre première semaine.
- Annonces : les nouvelles fonctionnalités majeures et les bêtas.

Les trois sont activées tant que vous ne les désactivez pas, et ne partent que vers une adresse confirmée. Chacun de ces e-mails se termine par un lien Se désinscrire, qui ouvre une page où Se désinscrire désactive cette sorte d’e-mail seulement ; ouvrir le lien ne change rien à lui seul. Une messagerie qui affiche son propre bouton de désinscription la désactive en une étape. Les invitations, les liens de connexion et votre boîte de réception ne sont pas concernés. La section E-mail n’apparaît que si l’instance envoie ces e-mails ; voir [Activer volontairement les fournisseurs optionnels](/docs/instance-configuration#optional-providers).
