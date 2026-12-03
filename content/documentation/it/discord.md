---
{
  "id": "discord",
  "locale": "it",
  "title": "Discord",
  "summary": "Pubblica i nuovi ticket e i cambi di stato di un progetto in un canale Discord, chiedi a Numo da quel server e configura l'applicazione Discord di un'istanza self-hosted.",
  "topic": "Numo e integrazioni",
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
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/it.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (it MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Pubblicare l'attività dei ticket in un canale Discord",
    "Chiedere a Numo da un server Discord",
    "Configurare Discord su un'istanza self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy può pubblicare i nuovi ticket e i cambi di stato di un progetto in un canale di un server Discord, e Numo può rispondere lì ai membri del progetto. Il proprietario del progetto collega il server dalle impostazioni del progetto. Un'istanza self-hosted ha prima bisogno della propria applicazione Discord.

## Pubblicare l'attività dei ticket in un canale Discord {#discord}

Come proprietario del progetto, apri **Impostazioni del progetto**, poi **Integrazioni**. Nella scheda **Discord**, seleziona **Collega Discord**. Discord chiede quale server riceve il bot di minddy; ti serve il permesso di gestire quel server. Il bot può vedere i canali, leggere la cronologia dei loro messaggi, inviare messaggi nei canali e nei thread e incorporare link, nient'altro. Tornato in minddy, scegli il **Canale**: prima non viene pubblicato nulla. Poi attiva o disattiva **Nuovi ticket** e **Cambi di stato**.

La scheda è assente quando l'istanza non ha un'applicazione Discord. Un canale privato compare nell'elenco solo dopo aver dato al ruolo di minddy l'accesso a quel canale in Discord.

### Cosa riceve il canale {#channel-messages}

Un messaggio contiene l'identificativo e il titolo del ticket, la dicitura **Nuovo ticket** oppure lo stato precedente e quello nuovo, e un pulsante **Apri in minddy**. Descrizioni, commenti e altre modifiche ai campi non vengono inviati. I messaggi usano la lingua dell'interfaccia del proprietario che ha collegato il server e non notificano mai i membri del server Discord.

minddy cifra i titoli dei ticket a riposo, ma un titolo pubblicato è leggibile da chiunque legga il canale ed è conservato da Discord. Scegli un canale i cui lettori possano vedere i titoli del progetto. Aprire il link richiede comunque l'accesso al progetto.

### Cambiare canale o scollegare {#disconnect}

Scegli un altro **Canale** in qualsiasi momento. La scheda indica quando è stato inviato l'ultimo messaggio o che non è stato possibile inviarlo. Se Discord rifiuta un messaggio, per esempio perché il canale è stato eliminato o il bot non vi ha più accesso, minddy smette di pubblicare finché non scegli di nuovo un canale. Se il bot è stato rimosso dal server, la scheda indica che minddy non vi ha più accesso: seleziona di nuovo **Collega Discord**.

**Scollega** interrompe le pubblicazioni e rimuove il server dal progetto. Il bot lascia il server, a meno che un altro progetto vi pubblichi ancora. I messaggi già pubblicati restano in Discord.

## Chiedere a Numo da un server Discord {#numo-discord}

In un server collegato a un progetto, menziona il bot in un messaggio o usa il comando `/numo` e scrivi la tua richiesta. Numo funziona come in minddy, con gli stessi strumenti, nel progetto collegato al server e con i diritti del tuo account minddy. Può per esempio elencare ciò che resta in un ciclo, creare un ticket o cambiare uno stato.

### Collegare il tuo account Discord {#link-account}

Numo risponde a un account Discord solo dopo che è stato collegato a un account minddy. In minddy, apri **Impostazioni account**, poi **Numo**. Nella scheda **Discord**, seleziona **Collega Discord**, poi accedi a Discord e autorizza la richiesta. minddy legge l'identificativo del tuo account Discord e nient'altro. Un account minddy ha un solo account Discord alla volta.

Se chiedi a Numo prima del collegamento, ti invia l'indirizzo di questo passaggio invece di una risposta. **Scollega**, nella stessa scheda, fa sì che Numo smetta di rispondere a quell'account Discord.

### Cosa può raggiungere Numo e dove risponde {#numo-answers}

Ogni richiesta viene verificata rispetto al tuo accesso attuale. Se il tuo account minddy non è membro di un progetto collegato al server, Numo rifiuta. Quando più tuoi progetti sono collegati allo stesso server, chiedi nel canale scelto per il progetto che intendi o in uno dei suoi thread.

Numo risponde al tuo messaggio nello stesso canale o thread, e `/numo` mostra la sua risposta al posto del comando. Una risposta lunga viene divisa in più messaggi e non notifica mai i membri del server Discord. Le richieste usano il tuo budget IA, come una conversazione in minddy. Numo tiene una conversazione per canale e per persona, quindi ricorda ciò che gli hai chiesto lì in precedenza. Non legge gli altri messaggi del canale.

Chiunque possa leggere il canale vede la risposta di Numo, comprese le persone che non sono membri del progetto, e Discord la conserva. Chiedi in un canale i cui lettori possano vedere ciò di cui chiedi.

## Configurare Discord su un'istanza self-hosted {#discord-instance}

Come operatore, crea un'applicazione nel Discord Developer Portal e aggiungile un bot. Il nome del bot è quello che le persone menzionano in un canale. Nelle sue impostazioni OAuth2, registra il reindirizzamento `https://<public-origin>/api/discord/callback` con l'origine pubblica della tua istanza. Imposta `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` e `DISCORD_CLIENT_SECRET` nell'ambiente protetto, poi riavvia. `GIT_STATE_SECRET`, generato dall'installer, firma il percorso di collegamento.

Con un insieme incompleto, la capacità viene indicata come disattivata e le schede restano nascoste. Discord chiede di verificare un'applicazione prima che entri in più di 100 server.

### Attivare Numo in Discord {#numo-discord-instance}

Il comando `/numo` raggiunge minddy via HTTP. Copia la chiave pubblica dell'applicazione in `DISCORD_PUBLIC_KEY`, riavvia, poi imposta `https://<public-origin>/api/discord/interactions` come Interactions Endpoint URL dell'applicazione; Discord verifica l'indirizzo quando lo salvi. Registra il comando una sola volta con `node scripts/discord-register-commands.mjs`, eseguito con `DISCORD_APPLICATION_ID` e `DISCORD_BOT_TOKEN` nel suo ambiente.

Un messaggio che menziona il bot raggiunge un'applicazione solo attraverso il Gateway di Discord, una connessione che resta aperta. Il servizio `discord-gateway` dei file Compose di riferimento la mantiene e inoltra questi messaggi a minddy. Imposta `DISCORD_GATEWAY_SECRET` su un valore casuale di almeno 32 caratteri, riavvia minddy, poi avvia il servizio:

```bash
docker compose --profile discord up -d discord-gateway
```

Il servizio chiede a Discord solo i messaggi dei server. Discord consegna il testo di un messaggio che menziona il bot senza l'intent privilegiato Message Content, quindi l'intent resta disattivato. Se le menzioni arrivano senza il loro testo, attiva **Message Content Intent** nella pagina Bot dell'applicazione e imposta `DISCORD_GATEWAY_MESSAGE_CONTENT=1` per il servizio.

Un server che ha aggiunto il bot prima di questa versione non gli ha concesso i permessi di leggere la cronologia dei messaggi e di inviare messaggi nei thread. Finché il suo proprietario non seleziona di nuovo **Collega Discord**, le risposte di Numo lì non sono mostrate come risposte e mancano nei thread.
