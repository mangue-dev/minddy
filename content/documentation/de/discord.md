---
{
  "id": "discord",
  "locale": "de",
  "title": "Discord",
  "summary": "Poste neue Tickets und Statusänderungen eines Projekts in einen Discord-Kanal, frage Numo von diesem Server aus und richte die Discord-Anwendung einer selbst gehosteten Instanz ein.",
  "topic": "Numo und Integrationen",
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
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/de.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (de MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Ticketaktivität in einen Discord-Kanal posten",
    "Numo von einem Discord-Server aus fragen",
    "Discord auf einer selbst gehosteten Instanz einrichten"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy kann neue Tickets und Statusänderungen eines Projekts in einen Kanal eines Discord-Servers posten, und Numo kann dort den Mitgliedern des Projekts antworten. Der Projektinhaber verbindet den Server in den Projekteinstellungen. Eine selbst gehostete Instanz braucht zuerst ihre eigene Discord-Anwendung.

## Ticketaktivität in einen Discord-Kanal posten {#discord}

Öffne als Projektinhaber **Projekteinstellungen** und dann **Integrationen**. Wähle in der Karte **Discord** die Option **Discord verbinden**. Discord fragt, welcher Server den Bot von minddy erhält; du brauchst die Berechtigung, diesen Server zu verwalten. Der Bot kann Kanäle sehen, ihren Nachrichtenverlauf lesen, Nachrichten in Kanälen und Threads senden und Links einbetten, sonst nichts. Wähle zurück in minddy den **Kanal**: Vorher wird nichts gepostet. Schalte danach **Neue Tickets** und **Statusänderungen** ein oder aus.

Die Karte fehlt, wenn die Instanz keine Discord-Anwendung hat. Ein privater Kanal erscheint erst in der Liste, nachdem du der Rolle von minddy in Discord Zugriff darauf gegeben hast.

### Was der Kanal erhält {#channel-messages}

Eine Nachricht enthält die Kennung und den Titel des Tickets, entweder **Neues Ticket** oder den bisherigen und den neuen Status, sowie die Schaltfläche **In minddy öffnen**. Beschreibungen, Kommentare und andere Feldänderungen werden nicht gesendet. Die Nachrichten verwenden die Oberflächensprache des Inhabers, der den Server verbunden hat, und benachrichtigen nie Mitglieder des Discord-Servers.

minddy verschlüsselt Tickettitel im Ruhezustand, aber ein geposteter Titel ist für alle lesbar, die den Kanal lesen können, und wird von Discord gespeichert. Wähle einen Kanal, dessen Leser die Titel des Projekts sehen dürfen. Das Öffnen des Links erfordert weiterhin Zugriff auf das Projekt.

### Kanal wechseln oder trennen {#disconnect}

Du kannst jederzeit einen anderen **Kanal** wählen. Die Karte zeigt, wann die letzte Nachricht gesendet wurde oder dass sie nicht gesendet werden konnte. Lehnt Discord eine Nachricht ab, etwa weil der Kanal gelöscht wurde oder der Bot keinen Zugriff mehr darauf hat, postet minddy nicht mehr, bis du erneut einen Kanal wählst. Wurde der Bot vom Server entfernt, meldet die Karte, dass minddy keinen Zugriff mehr darauf hat: Wähle erneut **Discord verbinden**.

**Trennen** beendet die Posts und entfernt den Server aus dem Projekt. Der Bot verlässt den Server, sofern kein anderes Projekt mehr dort postet. Bereits gepostete Nachrichten bleiben in Discord.

## Numo von einem Discord-Server aus fragen {#numo-discord}

Erwähne in einem Server, der mit einem Projekt verbunden ist, den Bot in einer Nachricht oder verwende den Befehl `/numo` und schreibe deine Anfrage. Numo arbeitet wie in minddy, mit denselben Werkzeugen, in dem Projekt, das mit dem Server verbunden ist, und mit den Rechten deines minddy-Kontos. Es kann zum Beispiel auflisten, was in einem Zyklus noch offen ist, ein Ticket erstellen oder einen Status ändern.

### Dein Discord-Konto verknüpfen {#link-account}

Numo antwortet einem Discord-Konto erst, wenn es mit einem minddy-Konto verknüpft ist. Öffne in minddy **Kontoeinstellungen** und dann **Numo**. Wähle in der Karte **Discord** die Option **Discord verknüpfen**, melde dich dann bei Discord an und autorisiere die Anfrage. minddy liest die Kennung deines Discord-Kontos und sonst nichts. Ein minddy-Konto hat jeweils nur ein Discord-Konto.

Fragst du Numo vor dem Verknüpfen, erhältst du statt einer Antwort die Adresse dieses Schritts. Nach **Verknüpfung aufheben** in derselben Karte antwortet Numo diesem Discord-Konto nicht mehr.

### Worauf Numo zugreifen kann und wo es antwortet {#numo-answers}

Jede Anfrage wird gegen deinen aktuellen Zugriff geprüft. Ist dein minddy-Konto kein Mitglied eines Projekts, das mit dem Server verbunden ist, lehnt Numo ab. Sind mehrere deiner Projekte mit demselben Server verbunden, frage in dem Kanal, der für das gemeinte Projekt gewählt wurde, oder in einem seiner Threads.

Numo antwortet auf deine Nachricht im selben Kanal oder Thread, und `/numo` zeigt die Antwort anstelle des Befehls. Eine lange Antwort wird auf mehrere Nachrichten aufgeteilt, und sie benachrichtigt nie Mitglieder des Discord-Servers. Anfragen verbrauchen dein KI-Budget, wie eine Unterhaltung in minddy. Numo führt eine Unterhaltung pro Kanal und pro Person und erinnert sich deshalb daran, was du dort zuvor gefragt hast. Die anderen Nachrichten des Kanals liest es nicht.

Alle, die den Kanal lesen können, sehen die Antwort von Numo, auch Personen, die keine Mitglieder des Projekts sind, und Discord speichert sie. Frage in einem Kanal, dessen Leser sehen dürfen, wonach du fragst.

## Discord auf einer selbst gehosteten Instanz einrichten {#discord-instance}

Erstelle als Betreiber eine Anwendung im Discord Developer Portal und füge ihr einen Bot hinzu. Der Name des Bots ist der, den Personen in einem Kanal erwähnen. Trage in ihren OAuth2-Einstellungen die Weiterleitung `https://<public-origin>/api/discord/callback` mit dem öffentlichen Origin deiner Instanz ein. Setze `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` und `DISCORD_CLIENT_SECRET` in der geschützten Umgebung und starte neu. `GIT_STATE_SECRET`, das der Installer erzeugt, signiert den Verbindungsablauf.

Bei einem unvollständigen Satz wird die Fähigkeit als deaktiviert gemeldet und die Karten bleiben ausgeblendet. Discord verlangt die Verifizierung einer Anwendung, bevor sie mehr als 100 Servern beitritt.

### Numo in Discord aktivieren {#numo-discord-instance}

Der Befehl `/numo` erreicht minddy über HTTP. Kopiere den öffentlichen Schlüssel der Anwendung in `DISCORD_PUBLIC_KEY`, starte neu und trage dann `https://<public-origin>/api/discord/interactions` als Interactions Endpoint URL der Anwendung ein; Discord prüft die Adresse beim Speichern. Registriere den Befehl einmalig mit `node scripts/discord-register-commands.mjs`, ausgeführt mit `DISCORD_APPLICATION_ID` und `DISCORD_BOT_TOKEN` in seiner Umgebung.

Eine Nachricht, die den Bot erwähnt, erreicht eine Anwendung nur über das Gateway von Discord, eine Verbindung, die offen bleibt. Der Dienst `discord-gateway` der Referenz-Compose-Dateien hält sie und leitet diese Nachrichten an minddy weiter. Setze `DISCORD_GATEWAY_SECRET` auf einen zufälligen Wert mit mindestens 32 Zeichen, starte minddy neu und starte dann den Dienst:

```bash
docker compose --profile discord up -d discord-gateway
```

Der Dienst fordert von Discord nur Servernachrichten an. Discord liefert den Text einer Nachricht, die den Bot erwähnt, auch ohne den privilegierten Intent Message Content, deshalb bleibt der Intent aus. Kommen Erwähnungen ohne ihren Text an, aktiviere **Message Content Intent** auf der Seite Bot der Anwendung und setze `DISCORD_GATEWAY_MESSAGE_CONTENT=1` für den Dienst.

Ein Server, der den Bot vor dieser Version hinzugefügt hat, hat ihm die Berechtigungen, den Nachrichtenverlauf zu lesen und Nachrichten in Threads zu senden, nicht erteilt. Bis sein Inhaber erneut **Discord verbinden** wählt, werden die Antworten von Numo dort nicht als Antworten angezeigt und fehlen in Threads.
