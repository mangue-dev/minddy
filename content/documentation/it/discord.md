---
{
  "id": "discord",
  "locale": "it",
  "title": "Discord",
  "summary": "Pubblica i nuovi ticket e i cambi di stato di un progetto in un canale di un server Discord, scegli cosa viene inviato e configura l'applicazione Discord di un'istanza self-hosted.",
  "topic": "Numo e integrazioni",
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
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/it.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (it MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Pubblicare l'attività dei ticket in un canale Discord",
    "Configurare Discord su un'istanza self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy può pubblicare i nuovi ticket e i cambi di stato di un progetto in un canale di un server Discord. Il proprietario del progetto collega il server dalle impostazioni del progetto. Un'istanza self-hosted ha prima bisogno della propria applicazione Discord.

## Pubblicare l'attività dei ticket in un canale Discord {#discord}

Come proprietario del progetto, apri **Impostazioni del progetto**, poi **Integrazioni**. Nella scheda **Discord**, seleziona **Collega Discord**. Discord chiede quale server riceve il bot di minddy; ti serve il permesso di gestire quel server. Il bot può vedere i canali, inviare messaggi e incorporare link, nient'altro. Tornato in minddy, scegli il **Canale**: prima non viene pubblicato nulla. Poi attiva o disattiva **Nuovi ticket** e **Cambi di stato**.

La scheda è assente quando l'istanza non ha un'applicazione Discord. Un canale privato compare nell'elenco solo dopo aver dato al ruolo di minddy l'accesso a quel canale in Discord.

### Cosa riceve il canale {#channel-messages}

Un messaggio contiene l'identificativo e il titolo del ticket, la dicitura **Nuovo ticket** oppure lo stato precedente e quello nuovo, e un pulsante **Apri in minddy**. Descrizioni, commenti e altre modifiche ai campi non vengono inviati. I messaggi usano la lingua dell'interfaccia del proprietario che ha collegato il server e non notificano mai i membri del server Discord.

minddy cifra i titoli dei ticket a riposo, ma un titolo pubblicato è leggibile da chiunque legga il canale ed è conservato da Discord. Scegli un canale i cui lettori possano vedere i titoli del progetto. Aprire il link richiede comunque l'accesso al progetto.

### Cambiare canale o scollegare {#disconnect}

Scegli un altro **Canale** in qualsiasi momento. La scheda indica quando è stato inviato l'ultimo messaggio o che non è stato possibile inviarlo. Se Discord rifiuta un messaggio, per esempio perché il canale è stato eliminato o il bot non vi ha più accesso, minddy smette di pubblicare finché non scegli di nuovo un canale. Se il bot è stato rimosso dal server, la scheda indica che minddy non vi ha più accesso: seleziona di nuovo **Collega Discord**.

**Scollega** interrompe le pubblicazioni e rimuove il server dal progetto. Il bot lascia il server, a meno che un altro progetto vi pubblichi ancora. I messaggi già pubblicati restano in Discord.

## Configurare Discord su un'istanza self-hosted {#discord-instance}

Come operatore, crea un'applicazione nel Discord Developer Portal e aggiungile un bot. Nelle sue impostazioni OAuth2, registra il reindirizzamento `https://<public-origin>/api/discord/callback` con l'origine pubblica della tua istanza. Imposta `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` e `DISCORD_CLIENT_SECRET` nell'ambiente protetto, poi riavvia. `GIT_STATE_SECRET`, generato dall'installer, firma il percorso di collegamento. Il bot non ha bisogno di alcun intent privilegiato del gateway.

Con un insieme incompleto, la capacità viene indicata come disattivata e la scheda resta nascosta. Discord chiede di verificare un'applicazione prima che entri in più di 100 server.
