---
{
  "id": "discord",
  "locale": "fr",
  "title": "Discord",
  "summary": "Publiez les nouveaux tickets et les changements de statut d'un projet dans un salon d'un serveur Discord, choisissez ce qui est envoyé et configurez l'application Discord d'une instance auto-hébergée.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "owner",
    "operator"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "lib/capabilities.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/fr.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (fr MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publier l'activité des tickets dans un salon Discord",
    "Configurer Discord sur une instance auto-hébergée"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy peut publier les nouveaux tickets et les changements de statut d'un projet dans un salon d'un serveur Discord. Le propriétaire du projet connecte le serveur depuis les paramètres du projet. Une instance auto-hébergée a d'abord besoin de sa propre application Discord.

## Publier l'activité des tickets dans un salon Discord {#discord}

En tant que propriétaire du projet, ouvrez **Paramètres du projet**, puis **Intégrations**. Dans la carte **Discord**, sélectionnez **Connecter Discord**. Discord demande quel serveur reçoit le bot de minddy ; vous devez avoir la permission de gérer ce serveur. Le bot peut voir les salons, envoyer des messages et intégrer des liens, rien d'autre. De retour dans minddy, choisissez le **Salon** : rien n'est publié avant. Activez ou désactivez ensuite **Nouveaux tickets** et **Changements de statut**.

La carte est absente quand l'instance n'a pas d'application Discord. Un salon privé n'apparaît dans la liste qu'après avoir donné au rôle de minddy l'accès à ce salon dans Discord.

### Ce que reçoit le salon {#channel-messages}

Un message contient l'identifiant et le titre du ticket, la mention **Nouveau ticket** ou l'ancien et le nouveau statut, et un bouton **Ouvrir dans minddy**. Les descriptions, les commentaires et les autres changements de champ ne sont pas envoyés. Les messages sont rédigés dans la langue d'interface du propriétaire qui a connecté le serveur, et ils ne notifient jamais les membres du serveur Discord.

minddy chiffre les titres des tickets au repos, mais un titre publié est lisible par toute personne qui lit le salon et il est conservé par Discord. Choisissez un salon dont les lecteurs peuvent voir les titres du projet. Ouvrir le lien demande toujours un accès au projet.

### Changer de salon ou déconnecter {#disconnect}

Choisissez un autre **Salon** à tout moment. La carte indique quand le dernier message a été envoyé, ou qu'il n'a pas pu l'être. Si Discord refuse un message, par exemple parce que le salon a été supprimé ou que le bot n'y a plus accès, minddy cesse de publier jusqu'à ce que vous choisissiez à nouveau un salon. Si le bot a été retiré du serveur, la carte indique que minddy n'y a plus accès : sélectionnez à nouveau **Connecter Discord**.

**Déconnecter** arrête les publications et retire le serveur du projet. Le bot quitte le serveur, sauf si un autre projet y publie encore. Les messages déjà publiés restent dans Discord.

## Configurer Discord sur une instance auto-hébergée {#discord-instance}

En tant qu'opérateur, créez une application dans le Discord Developer Portal et ajoutez-lui un bot. Dans ses réglages OAuth2, enregistrez la redirection `https://<public-origin>/api/discord/callback`, avec l'origine publique de votre instance. Définissez `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` et `DISCORD_CLIENT_SECRET` dans l'environnement protégé, puis redémarrez. `GIT_STATE_SECRET`, généré par l'installateur, signe l'aller-retour de connexion. Le bot n'a besoin d'aucun intent privilégié de la passerelle.

Avec un jeu de valeurs incomplet, la capacité est signalée comme désactivée et la carte reste masquée. Discord demande de vérifier une application avant qu'elle rejoigne plus de 100 serveurs.
