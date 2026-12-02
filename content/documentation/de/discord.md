---
{
  "id": "discord",
  "locale": "de",
  "title": "Discord",
  "summary": "Poste neue Tickets und Statusänderungen eines Projekts in einen Kanal eines Discord-Servers, lege fest, was gesendet wird, und richte die Discord-Anwendung einer selbst gehosteten Instanz ein.",
  "topic": "Numo und Integrationen",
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
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/de.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (de MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Ticketaktivität in einen Discord-Kanal posten",
    "Discord auf einer selbst gehosteten Instanz einrichten"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy kann neue Tickets und Statusänderungen eines Projekts in einen Kanal eines Discord-Servers posten. Der Projektinhaber verbindet den Server in den Projekteinstellungen. Eine selbst gehostete Instanz braucht zuerst ihre eigene Discord-Anwendung.

## Ticketaktivität in einen Discord-Kanal posten {#discord}

Öffne als Projektinhaber **Projekteinstellungen** und dann **Integrationen**. Wähle in der Karte **Discord** die Option **Discord verbinden**. Discord fragt, welcher Server den Bot von minddy erhält; du brauchst die Berechtigung, diesen Server zu verwalten. Der Bot kann Kanäle sehen, Nachrichten senden und Links einbetten, sonst nichts. Wähle zurück in minddy den **Kanal**: Vorher wird nichts gepostet. Schalte danach **Neue Tickets** und **Statusänderungen** ein oder aus.

Die Karte fehlt, wenn die Instanz keine Discord-Anwendung hat. Ein privater Kanal erscheint erst in der Liste, nachdem du der Rolle von minddy in Discord Zugriff darauf gegeben hast.

### Was der Kanal erhält {#channel-messages}

Eine Nachricht enthält die Kennung und den Titel des Tickets, entweder **Neues Ticket** oder den bisherigen und den neuen Status, sowie die Schaltfläche **In minddy öffnen**. Beschreibungen, Kommentare und andere Feldänderungen werden nicht gesendet. Die Nachrichten verwenden die Oberflächensprache des Inhabers, der den Server verbunden hat, und benachrichtigen nie Mitglieder des Discord-Servers.

minddy verschlüsselt Tickettitel im Ruhezustand, aber ein geposteter Titel ist für alle lesbar, die den Kanal lesen können, und wird von Discord gespeichert. Wähle einen Kanal, dessen Leser die Titel des Projekts sehen dürfen. Das Öffnen des Links erfordert weiterhin Zugriff auf das Projekt.

### Kanal wechseln oder trennen {#disconnect}

Du kannst jederzeit einen anderen **Kanal** wählen. Die Karte zeigt, wann die letzte Nachricht gesendet wurde oder dass sie nicht gesendet werden konnte. Lehnt Discord eine Nachricht ab, etwa weil der Kanal gelöscht wurde oder der Bot keinen Zugriff mehr darauf hat, postet minddy nicht mehr, bis du erneut einen Kanal wählst. Wurde der Bot vom Server entfernt, meldet die Karte, dass minddy keinen Zugriff mehr darauf hat: Wähle erneut **Discord verbinden**.

**Trennen** beendet die Posts und entfernt den Server aus dem Projekt. Der Bot verlässt den Server, sofern kein anderes Projekt mehr dort postet. Bereits gepostete Nachrichten bleiben in Discord.

## Discord auf einer selbst gehosteten Instanz einrichten {#discord-instance}

Erstelle als Betreiber eine Anwendung im Discord Developer Portal und füge ihr einen Bot hinzu. Trage in ihren OAuth2-Einstellungen die Weiterleitung `https://<public-origin>/api/discord/callback` mit dem öffentlichen Origin deiner Instanz ein. Setze `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` und `DISCORD_CLIENT_SECRET` in der geschützten Umgebung und starte neu. `GIT_STATE_SECRET`, das der Installer erzeugt, signiert den Verbindungsablauf. Der Bot braucht keinen privilegierten Gateway-Intent.

Bei einem unvollständigen Satz wird die Fähigkeit als deaktiviert gemeldet und die Karte bleibt ausgeblendet. Discord verlangt die Verifizierung einer Anwendung, bevor sie mehr als 100 Servern beitritt.
