---
{
  "id": "discord",
  "locale": "fr",
  "title": "Discord",
  "summary": "Publiez les nouveaux tickets et les changements de statut d'un projet dans un salon Discord, sollicitez Numo depuis ce serveur et configurez l'application Discord d'une instance auto-hébergée.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "operator"
  ],
  "workflows": [
    "N12",
    "N14",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 2,
  "sourceRevision": 2,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-03",
  "compatibility": {
    "version": "0.40.0 (MIN-948)",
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
      "components/settings/project-discord-section.tsx",
      "app/api/projects/[id]/discord/route.ts",
      "app/api/discord/callback/route.ts",
      "lib/server/discord/feed.ts",
      "lib/server/discord/message.ts",
      "lib/server/discord/api.ts",
      "lib/capabilities.ts",
      "components/settings/account-discord-section.tsx",
      "lib/server/discord/numo-mention.ts",
      "lib/server/discord/numo-reply.ts",
      "app/api/discord/events/route.ts",
      "app/api/discord/interactions/route.ts",
      "app/api/discord/link/route.ts",
      "deploy/self-hosted/discord-gateway.mjs",
      "scripts/discord-register-commands.mjs"
    ]
  },
  "review": {
    "revision": 2,
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/fr.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (fr MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publier l'activité des tickets dans un salon Discord",
    "Solliciter Numo depuis un serveur Discord",
    "Configurer Discord sur une instance auto-hébergée"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy peut publier les nouveaux tickets et les changements de statut d'un projet dans un salon d'un serveur Discord, et Numo peut y répondre aux membres du projet. Le propriétaire du projet connecte le serveur depuis les paramètres du projet. Une instance auto-hébergée a d'abord besoin de sa propre application Discord.

## Publier l'activité des tickets dans un salon Discord {#discord}

En tant que propriétaire du projet, ouvrez **Paramètres du projet**, puis **Intégrations**. Dans la carte **Discord**, sélectionnez **Connecter Discord**. Discord demande quel serveur reçoit le bot de minddy ; vous devez avoir la permission de gérer ce serveur. Le bot peut voir les salons, lire l'historique de leurs messages, envoyer des messages dans les salons et les fils, et intégrer des liens, rien d'autre. De retour dans minddy, choisissez le **Salon** : rien n'est publié avant. Activez ou désactivez ensuite **Nouveaux tickets** et **Changements de statut**.

La carte est absente quand l'instance n'a pas d'application Discord. Un salon privé n'apparaît dans la liste qu'après avoir donné au rôle de minddy l'accès à ce salon dans Discord.

### Ce que reçoit le salon {#channel-messages}

Un message contient l'identifiant et le titre du ticket, la mention **Nouveau ticket** ou l'ancien et le nouveau statut, et un bouton **Ouvrir dans minddy**. Les descriptions, les commentaires et les autres changements de champ ne sont pas envoyés. Les messages sont rédigés dans la langue d'interface du propriétaire qui a connecté le serveur, et ils ne notifient jamais les membres du serveur Discord.

minddy chiffre les titres des tickets au repos, mais un titre publié est lisible par toute personne qui lit le salon et il est conservé par Discord. Choisissez un salon dont les lecteurs peuvent voir les titres du projet. Ouvrir le lien demande toujours un accès au projet.

### Changer de salon ou déconnecter {#disconnect}

Choisissez un autre **Salon** à tout moment. La carte indique quand le dernier message a été envoyé, ou qu'il n'a pas pu l'être. Si Discord refuse un message, par exemple parce que le salon a été supprimé ou que le bot n'y a plus accès, minddy cesse de publier jusqu'à ce que vous choisissiez à nouveau un salon. Si le bot a été retiré du serveur, la carte indique que minddy n'y a plus accès : sélectionnez à nouveau **Connecter Discord**.

**Déconnecter** arrête les publications et retire le serveur du projet. Le bot quitte le serveur, sauf si un autre projet y publie encore. Les messages déjà publiés restent dans Discord.

## Solliciter Numo depuis un serveur Discord {#numo-discord}

Dans un serveur connecté à un projet, mentionnez le bot dans un message ou utilisez la commande `/numo`, et écrivez votre demande. Numo fonctionne comme dans minddy, avec les mêmes outils, dans le projet connecté au serveur et avec les droits de votre compte minddy. Il peut par exemple lister ce qui reste dans un cycle, créer un ticket ou changer un statut.

### Relier votre compte Discord {#link-account}

Numo ne répond à un compte Discord qu'une fois celui-ci relié à un compte minddy. Dans minddy, ouvrez **Paramètres du compte**, puis **Numo**. Dans la carte **Discord**, sélectionnez **Relier Discord**, puis connectez-vous à Discord et autorisez la demande. minddy lit l'identifiant de votre compte Discord, rien d'autre. Un compte minddy n'a qu'un compte Discord à la fois.

Si vous sollicitez Numo avant d'avoir relié votre compte, il répond avec l'adresse de cette étape au lieu d'une réponse. Après **Délier**, dans la même carte, Numo ne répond plus à ce compte Discord.

### Ce que Numo peut atteindre et où il répond {#numo-answers}

Chaque demande est vérifiée par rapport à vos accès actuels. Si votre compte minddy n'est membre d'aucun projet connecté au serveur, Numo refuse. Quand plusieurs de vos projets sont connectés au même serveur, faites votre demande dans le salon choisi pour le projet visé, ou dans l'un de ses fils.

Numo répond à votre message dans le même salon ou le même fil, et `/numo` affiche sa réponse à la place de la commande. Une réponse longue est découpée en plusieurs messages, et elle ne notifie jamais les membres du serveur Discord. Les demandes utilisent votre budget IA, comme une conversation dans minddy. Numo garde une conversation par salon et par personne : il se souvient donc de ce que vous lui avez demandé là auparavant. Il ne lit pas les autres messages du salon.

Toute personne qui peut lire le salon voit la réponse de Numo, y compris les personnes qui ne sont pas membres du projet, et Discord la conserve. Faites vos demandes dans un salon dont les lecteurs peuvent voir ce sur quoi elles portent.

## Configurer Discord sur une instance auto-hébergée {#discord-instance}

En tant qu'opérateur, créez une application dans le Discord Developer Portal et ajoutez-lui un bot. Le nom du bot est celui que les personnes mentionnent dans un salon. Dans ses réglages OAuth2, enregistrez la redirection `https://<public-origin>/api/discord/callback`, avec l'origine publique de votre instance. Définissez `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` et `DISCORD_CLIENT_SECRET` dans l'environnement protégé, puis redémarrez. `GIT_STATE_SECRET`, généré par l'installateur, signe l'aller-retour de connexion.

Avec un jeu de valeurs incomplet, la capacité est signalée comme désactivée et les cartes restent masquées. Discord demande de vérifier une application avant qu'elle rejoigne plus de 100 serveurs.

### Activer Numo dans Discord {#numo-discord-instance}

La commande `/numo` atteint minddy par HTTP. Copiez la clé publique de l'application dans `DISCORD_PUBLIC_KEY`, redémarrez, puis définissez `https://<public-origin>/api/discord/interactions` comme Interactions Endpoint URL de l'application ; Discord vérifie l'adresse quand vous l'enregistrez. Déclarez la commande une seule fois avec `node scripts/discord-register-commands.mjs`, exécuté avec `DISCORD_APPLICATION_ID` et `DISCORD_BOT_TOKEN` dans son environnement.

Un message qui mentionne le bot ne parvient à une application que par la Gateway de Discord, une connexion qui reste ouverte. Le service `discord-gateway` des fichiers Compose de référence la maintient et transmet ces messages à minddy. Donnez à `DISCORD_GATEWAY_SECRET` une valeur aléatoire d'au moins 32 caractères, redémarrez minddy, puis démarrez le service :

```bash
docker compose --profile discord up -d discord-gateway
```

Le service ne demande à Discord que les messages des serveurs. Discord fournit le texte d'un message qui mentionne le bot sans l'intent privilégié Message Content : l'intent reste donc désactivé. Si les mentions arrivent sans leur texte, activez **Message Content Intent** sur la page Bot de l'application et définissez `DISCORD_GATEWAY_MESSAGE_CONTENT=1` pour le service.

Un serveur qui a ajouté le bot avant cette version ne lui a pas accordé les permissions de lire l'historique des messages et d'envoyer des messages dans les fils. Tant que son propriétaire n'a pas sélectionné à nouveau **Connecter Discord**, les réponses de Numo n'y apparaissent pas comme des réponses et manquent dans les fils.
