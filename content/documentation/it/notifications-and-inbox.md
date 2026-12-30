---
{
  "id": "notifications-and-inbox",
  "locale": "it",
  "title": "Posta in arrivo e notifiche",
  "shareHighlights": [
    {
      "text": "arrivo",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "notifiche",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Leggi attività non letta, menzioni e inviti nella tua Posta in arrivo di minddy, poi scegli quali categorie di notifica ricevere e attraverso quali canali.",
  "topic": "Pianificare e trovare lavoro",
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
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/it.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label correction: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of notifications-and-inbox-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1105 passages translated from en with catalog UI labels from messages/it.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (it MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-762 label edit; self-reviewed; agent review, not human acceptance); agent:claude-code (it figure update after the catalog review; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it corrected passages with catalog UI labels; fixed the All filter label to the catalog value Tutte; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-914 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Seguire notifiche e inviti nella posta in arrivo"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-inbox.webp",
      "alt": "Posta in arrivo sulla vista Tutte con menzioni, assegnazioni e commenti dimostrativi: ogni riga indica chi ha agito, il ticket come pillola e il suo titolo.",
      "caption": "Ogni riga mostra chi ha agito, cosa è successo al ticket e il suo titolo. Le righe lette sono attenuate; Tutte elenca le notifiche lette e non lette.",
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

## Leggere la posta in arrivo {#notifications-and-inbox}

Apri la posta in arrivo con la sua icona nella colonna di icone sul bordo sinistro della finestra, dal suo pulsante nella barra in fondo allo schermo su telefono oppure premendo G e poi I fuori da un campo di testo. Un contatore rosso sull’icona somma le notifiche non lette e gli inviti in attesa, e su telefono un punto ne segnala il pulsante; una PWA installata mostra lo stesso numero sull’icona dell’app. La posta in arrivo si apre in un pannello a comparsa, o in un foglio su telefono, ed elenca le notifiche dalla più recente, ognuna con la sua ora. Appena digiti nella palette dei comandi, trova anche le notifiche: sceglierne una apre la posta in arrivo sulla vista che la elenca, Non lette o Tutte, e la evidenzia senza segnarla come letta.

Si apre sulla vista Non lette. Le schede in alto (un selettore sul telefono) passano a Tutte, che mostra anche le notifiche lette, o a Menzioni, che mantiene solo le menzioni nei commenti e nelle pagine. Ogni riga indica chi ha agito (un membro, Numo, Smart Fill, un agente MCP, la bacheca dei feedback o la forge), dice cosa è successo al ticket, alla pagina, alla pull request o al progetto mostrato come pillola, e aggiunge contesto quando c’è, come l’estratto del commento o il titolo del ticket. Seleziona una riga per aprire il suo ticket, la sua pagina o la sua pull request. Aprire una notifica la contrassegna come letta. Su telefono, scorri una riga verso destra per segnarla come letta o non letta, o verso sinistra per eliminarla. Su computer, passando il puntatore su una riga compaiono Segna come letta o Segna come non letta, e Segna tutto come letto, nel menu Altre azioni accanto al selettore, rimuove tutti gli indicatori di non letto. Segnarla come non letta cambia solo l’indicatore: non annulla la modifica al ticket o alla pagina. Apri il contenuto collegato per consultarne lo stato attuale.

Numo può anche lasciarti un messaggio: un titolo breve che nomina l’elemento in questione, con una o due frasi di contesto se serve, su qualcosa che richiede la tua attenzione, scritto da una delle tue routine o in una conversazione in cui gli hai chiesto di avvisarti più tardi. Ha l’icona di Numo e, selezionandolo, apre il ticket, l’obiettivo, la pagina, la pull request o la routine di cui parla, oppure il progetto se non ne nomina nessuno. Numo scrive questi messaggi solo a te, mai agli altri membri, e invia lo stesso messaggio sullo stesso elemento al massimo una volta al giorno.

Una routine ti avvisa da sola quando un’esecuzione non riesce, esaurisce il budget o non può partire. Un’esecuzione che termina normalmente ti raggiunge solo come messaggio di Numo. Vedi [Routine](/docs/scheduled-routines#runs).

La posta in arrivo segue anche le pull request dei repository collegati ai tuoi progetti. Quando se ne apre una, vengono avvisati tutti i membri del progetto, tranne chi l’ha aperta; una pull request aperta da un bot di GitHub non viene annunciata. Ricevi un avviso anche quando qualcuno richiede la tua revisione e quando una tua pull request viene approvata, riceve una richiesta di modifiche su GitHub, viene unita o fallisce la CI. Una pull request è tua quando è stata aperta dall’account GitHub o GitLab [collegato al tuo account minddy](/docs/git#git-accounts-and-repositories), oppure dall’[agente di codice](/docs/code-agent#code-agent-pull-requests) in una delle tue conversazioni. Ciò che fai tu non ti notifica mai, a differenza di una pull request aperta dal tuo agente o di un’unione automatica. Mentre la **Correzione automatica** lavora su una CI non riuscita non ricevi nulla, a meno che non rinunci. Ogni pull request mantiene una sola riga non letta, con l’ultima novità.

Quando Numo risponde a una menzione `@Numo` in un commento con una domanda, la pubblica nel thread e ricevi in Posta in arrivo una notifica che attende la tua risposta, con la domanda come contesto. Rispondi nello stesso thread e Numo continua.

Elimina, che compare passando il puntatore su una riga su computer, cancella quella notifica dopo una conferma, ed Elimina lette, nel menu Altre azioni, cancella tutte le notifiche lette dopo una conferma. Entrambe le eliminazioni sono definitive; le notifiche non lette restano, e il ticket, la pagina o la pull request a cui punta una notifica non vengono toccati.

Gli inviti ai progetti in attesa compaiono in cima alle viste Non lette e Tutte, con i pulsanti Rifiuta e Unisciti. Ognuno chiede una conferma: controlla il progetto e chi ti invita prima di rispondere; se ti unisci, il progetto si apre. Quando qualcuno accetta o rifiuta un invito che hai inviato, la posta in arrivo te lo segnala; nessuna opzione delle categorie nasconde queste risposte. I vecchi collegamenti alla posta in arrivo aprono il punto di accesso attuale, non una pagina separata.

![Posta in arrivo sulla vista Tutte con menzioni, assegnazioni e commenti dimostrativi: ogni riga indica chi ha agito, il ticket come pillola e il suo titolo.](/documentation/it/work-inbox.webp)

## Scegliere i canali di notifica {#notification-preferences}

Scegli Impostazioni di Posta in arrivo nel menu Altre azioni della posta in arrivo, oppure apri Impostazioni account e la scheda Notifiche. Tre gruppi di interruttori decidono cosa ti notifica. Notifiche dei progetti comprende Assegnazioni, Menzioni, Commenti, Pagine e Feedback. Notifiche delle pull request ha un interruttore per ogni evento: Nuove pull request, Richieste di revisione, Approvazioni, Richieste di modifiche, Unioni ed Errori di CI. Notifiche degli agenti comprende Agenti di codice, Domande di Numo, Messaggi di Numo e Routine. Disattivare un interruttore interrompe le future notifiche di quel tipo, nella posta in arrivo e sui tuoi dispositivi; non rimuove le notifiche già ricevute. Agenti di codice agisce solo sui tuoi dispositivi: disattiva l’avviso che ricevi quando [un agente ha finito, si è fermato per un errore o ti aspetta](/docs/code-agent#follow-code-turn), che non compare mai nella posta in arrivo. Su un’istanza self-hosted, gli amministratori ricevono anche una notifica Variabili dell’istanza quando un altro amministratore modifica una variabile dell’istanza; nessun interruttore la disattiva. Ricevono anche gli [avvisi sul server](/it/documentazione/self-hosted-diagnostics#alerts), che hanno un proprio interruttore nella dashboard di amministrazione. Vedi [Modificare le variabili dell’istanza](/docs/instance-administration#instance-variables).

La sezione Notifiche push della stessa scheda elenca i dispositivi che ricevono avvisi. La consegna tramite browser, PWA, app iOS o desktop richiede anche registrazione del dispositivo e permesso del sistema operativo. Disattivare o rimuovere un dispositivo interrompe gli avvisi solo su quel dispositivo; la posta in arrivo e le sue categorie non cambiano.

Ogni notifica arriva su un solo dispositivo, quello che più probabilmente stai usando. Tra i dispositivi usati negli ultimi minuti, l’app desktop viene per prima, poi il telefono o il tablet, poi il browser. L’app desktop conta come in uso finché usi il computer, in qualsiasi app, fino a quando lo blocchi o lo metti in stop. Un browser conta finché lavori nella scheda di minddy. Quando non ne usi nessuno, la notifica arriva sul telefono; se non ne hai, sull’app desktop, poi nel browser. Se un dispositivo non è raggiungibile, la notifica passa al successivo. Non viene inviata di nuovo più tardi a un altro dispositivo, ma resta nella tua Posta in arrivo. Un’app desktop non aggiornata conta come in uso finché è aperta, anche su un computer bloccato.

Quando apri la Posta in arrivo, le sue notifiche spariscono dal centro notifiche del dispositivo che stai usando, dove il sistema conserva gli avvisi passati. Nella Posta in arrivo restano da leggere finché non le apri o non le segni come lette. Gli avvisi degli agenti di codice restano nel centro notifiche, perché la Posta in arrivo non li elenca. Nelle app per iOS e macOS serve l’ultima versione dell’app.

Gli altri tuoi dispositivi rimuovono le stesse notifiche, ma conservano quelle inviate dopo che hai aperto la Posta in arrivo. Un dispositivo su cui minddy è aperto lo fa subito. Su iPhone o iPad è iOS a decidere quando, a volte qualche minuto dopo. Un dispositivo su cui minddy è chiuso lo fa la prossima volta che apri minddy lì; vale anche per un iPhone su cui hai chiuso l’app scorrendola via.

Se una notifica porta a contenuti non disponibili, verifica se l’appartenenza al progetto è cambiata o l’oggetto è stato eliminato. Se mancano notifiche push, controlla permesso e registrazione nella [sezione sulle notifiche del dispositivo](/it/documentazione/applications#devices-and-notifications); la posta in arrivo resta utile per consultare l’attività. Non inviare mai cookie di sessione o contenuti privati di notifiche in schermate diagnostiche.

## Scegliere le email che ricevi {#product-emails}

Oltre agli inviti e ai link di accesso, minddy può inviarti tre tipi di email, ognuno con il suo interruttore in Email, nella scheda Notifiche di Impostazioni account:

- Primi passi: una sola email circa un'ora dopo la registrazione, con il passo successivo adatto al tuo account: creare un primo progetto, aggiungere un primo ticket, oppure collegare un agente di programmazione e installare le app desktop e iOS.
- Avvisi di utilizzo: un'email quando il tuo account raggiunge il limite mensile di utilizzo dell'IA, con la data in cui le funzionalità di IA riprendono. La ricevi al massimo una volta per periodo di utilizzo, e mai nella tua prima settimana.
- Annunci: nuove funzionalità importanti e beta.

Tutti e tre restano attivi finché non li disattivi, e partono solo verso un indirizzo confermato. Ognuna di queste email termina con il link Annulla iscrizione, che apre una pagina dove Annulla iscrizione disattiva solo quel tipo di email; aprire il link da solo non cambia nulla. Un'app di posta che mostra il proprio pulsante per annullare l'iscrizione la disattiva in un solo passaggio. Gli inviti, i link di accesso e la posta in arrivo non cambiano. La sezione Email compare solo quando l'istanza invia queste email; vedi [Abilitare esplicitamente i provider opzionali](/docs/instance-configuration#optional-providers).
