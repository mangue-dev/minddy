---
{
  "id": "feedback",
  "locale": "it",
  "title": "Feedback",
  "shareHighlights": [
    {
      "text": "Feedback",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Pubblica una bacheca di feedback, segui le richieste, modera i contributi e collega i feedback accettati al lavoro del progetto.",
  "topic": "Feedback e richieste",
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
  "revision": 21,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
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
    "revision": 21,
    "fact": "agent:claude-code (MIN-1297: on a local instance the feedback setup offers the API alone, checked against components/feedback/feedback-setup-wizard.tsx and components/settings/collaboration-board-group.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; 2 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label correction: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of publish-a-feedback-board-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: the settings checklist now greys out a password-protected share with its note and leaves out a disabled link, checked against app/api/projects/[id]/feedback/settings/route.ts, components/feedback/feedback-settings-shared.tsx, lib/server/feedback/public-nav.ts and messages/*.json; the privacy footer left the public pages (components/public-page-shell.tsx), so feedback-pages-and-views-workflow was recaptured on 2026-12-07 from a local candidate against the preview demo account and inspected; the settings checklist was not exercised in a browser); agent:claude-code (MIN-1060 collaboration board: board publication, tabs and visibility sections rewritten against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx, components/share-board-switch.tsx, lib/server/share-board.ts, lib/server/feedback/public-nav.ts and messages/*.json; the Sharing tab, the row and dialog switches, the anonymous board tabs and a protected tab's password prompt were exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 from the Sharing tab with the demo account and inspected in en and fr; SSO and accent color not exercised); agent:claude-code (MIN-1060 optional Feedback tab: the Feedback tab switch, the Feedback on the board switch, visitor identity moved to the Feedback settings, the Copy link button and the single-tab rule, checked against components/settings/collaboration-board-group.tsx, components/project-feedback-settings.tsx, lib/server/feedback/public-nav.ts and messages/*.json, and exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in en and de); agent:claude-code (MIN-1060: the Feedback tab row of the board card now links to the Feedback settings instead of carrying a switch, checked against components/settings/collaboration-board-group.tsx and messages/*.json; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in fr); agent:claude-code (MIN-1060 tab order: the Tab order row of the board card, checked against components/settings/board-tab-order.tsx and lib/server/feedback/public-nav.ts and exercised with mouse and keyboard on a local candidate against the preview database; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales); agent:claude-code (MIN-1060 board chrome: tabs carry an icon and the application's tab style, the content sits in a framed pane on desktop, a tab change shows the target's skeleton, and the email confirmation dialog verifies the code once typed, with Resend code and Change email, checked against components/public-board-tabs.tsx, components/public-page-shell.tsx, components/public-board-content.tsx, app/f/[token]/feedback-auth.tsx and messages/*.json; the email step was exercised in a browser on a local candidate and the code step only with its screen forced, since the candidate sends no email; publish-a-feedback-board-workflow, submit-and-follow-feedback-workflow and feedback-pages-and-views-workflow recaptured on 2026-12-07 in the six locales; no prose correction needed); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: the board on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, components/reachability-note.tsx, components/settings/collaboration-board-group.tsx, components/feedback/feedback-setup-wizard.tsx and components/pages/share-choices.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-863: board sign-in without application email (no email-code sign-in, reading stays open, SSO still identifies), checked against app/f/[token]/feedback-auth.tsx, app/f/[token]/header-identity.tsx, app/f/[token]/me/me-client.tsx, lib/server/feedback/otp.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-762 label edit; self-reviewed; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: it paragraph on protected shares in the tab checklist rewritten with the catalog note; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: it changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (it MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Pubblicare una bacheca feedback",
    "Inviare, votare e seguire feedback",
    "Esaminare feedback in privato e rispondere pubblicamente",
    "Unire feedback e collegarlo alla consegna",
    "Aggiungere pagine e viste pubbliche alla bacheca"
  ],
  "figures": [
    {
      "id": "publish-a-feedback-board-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/publish-a-feedback-board-workflow.webp",
      "alt": "Riquadro Bacheca di collaborazione attivo, con l’URL pubblico nascosto e il suo pulsante Copia link, la riga Scheda Feedback con il pulsante Impostazioni dei feedback, l’ordine delle schede e l’interruttore del colore d’accento.",
      "caption": "Nella scheda Condivisione, il proprietario attiva la bacheca di collaborazione. La riga Scheda Feedback porta alle impostazioni dei feedback. L’URL di questa bacheca dimostrativa è nascosto.",
      "revision": 21,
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
      "src": "/documentation/it/submit-and-follow-feedback-workflow.webp",
      "alt": "Modulo di feedback del visitatore con titolo, descrizione e visibilità pubblica attivata.",
      "caption": "Un visitatore identificato invia un’esigenza e ne sceglie la visibilità. L’esempio è stato realmente inviato con la revisione automatica disattivata.",
      "revision": 21,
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
      "src": "/documentation/it/feedback-objective-selection.webp",
      "alt": "Anteprima dei componenti di selezione dell’obiettivo per un feedback e un’integrazione, entrambi impostati su Docs.",
      "caption": "Selettori dell’obiettivo con dati dimostrativi. I nuovi feedback ereditano l’impostazione dell’integrazione.",
      "revision": 21,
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
      "src": "/documentation/it/feedback-pages-and-views-workflow.webp",
      "alt": "Guida ai feedback pubblicata e selezionata nella navigazione della bacheca, leggibile senza accesso.",
      "caption": "Condividi una pagina, poi attiva Includi nella bacheca di collaborazione per il suo link. Questa pagina dimostrativa è stata aperta anonimamente; il suo URL opaco mantiene `noindex`.",
      "revision": 21,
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

Il feedback collega le richieste dei visitatori al lavoro di revisione e consegna del team. Il proprietario configura la bacheca pubblica; i visitatori inviano e seguono le richieste, mentre i membri le moderano o le collegano ai ticket. Gestisci separatamente risposte pubbliche, note interne e condivisioni di pagine o viste.

## Pubblicare una bacheca feedback {#publish-a-feedback-board}

Come proprietario, apri **Feedback** nelle impostazioni del progetto e completa la configurazione se il progetto non ne ha una. La configurazione attiva la bacheca di collaborazione del progetto con la sua scheda **Feedback**, in cui i visitatori pubblicano e votano. La bacheca si gestisce nella [scheda **Condivisione**](/docs/projects#shared-items): il suo interruttore, il suo **URL pubblico**, la riga **Scheda Feedback** e il colore d’accento. Scegli **Copia link** accanto all’URL pubblico e aprilo in un browser senza accesso per controllare ciò che vede un visitatore. Solo il proprietario può modificare la pubblicazione, rinnovare i token o gestire il segreto SSO.

I feedback sono facoltativi sulla bacheca. L’interruttore del riquadro **Feedback sulla bacheca**, in **Feedback**, li attiva o li disattiva. In **Condivisione**, la riga **Scheda Feedback** mostra lo stato, e **Impostazioni dei feedback** apre quel riquadro. Se lo disattivi, la bacheca conserva le altre schede, il suo indirizzo apre la prima e le pagine dei feedback non sono più disponibili. Il riquadro **Feedback sulla bacheca** regola anche i commenti pubblici, la visualizzazione delle categorie e il modo in cui i visitatori si identificano: con un codice via email o tramite l’SSO configurato. Controlla i dati visibili prima di diffondere l’URL. I visitatori possono leggere senza identificarsi; per pubblicare, votare e commentare serve un’identità sulla bacheca. Le rappresentazioni pubbliche non mostrano né l’email né il vero nome dei visitatori, ma il team può gestire in privato i feedback identificati.

Su un'istanza self-hosted raggiungibile solo da questo computer, come un'[istanza locale](/docs/install-locally#inbound-reachability), i visitatori non possono aprire la bacheca. La configurazione dei feedback quindi non vi offre alcuna bacheca, solo l'API dei feedback per la tua app, e indica che può chiamarla solo il codice eseguito su questo computer. Una bacheca già attivata resta nella scheda **Condivisione**, dove puoi disattivarla. Con un indirizzo di rete privata o VPN, solo i dispositivi connessi possono aprire la bacheca.

### Separare pubblicazione e acquisizione {#channels}

Disattivare la bacheca, o la sua scheda **Feedback**, rende le pagine dei feedback inaccessibili ai visitatori. L’acquisizione da server a server usa una chiave di integrazione feedback separata e può continuare senza di esse. La scelta di visibilità di un feedback, lo stato di revisione e lo stato di spam ne determinano anche la visibilità: attivare la bacheca da solo non pubblica ogni feedback.

Il proprietario attiva o disattiva la **Revisione di Numo** nelle impostazioni Feedback del progetto; non esiste un interruttore separato a livello di istanza. Con la revisione attiva, gli invii dalla bacheca pubblica e dalle integrazioni attendono la revisione prima della pubblicazione, mentre il feedback creato dal team non viene trattenuto. Ciò che viene segnalato come sensibile, come una vulnerabilità o dati personali, diventa privato e attende in **Da revisionare**. La revisione usa il provider IA dell’istanza e il budget IA del proprietario del progetto: quando il budget si esaurisce, il feedback resta in attesa, visibile solo al team, a meno che il proprietario non attivi **Pubblica senza revisione quando il budget IA è esaurito**. Con la revisione disattivata, il feedback viene pubblicato così come è stato inviato, senza categorie automatiche, filtro degli scherzi né controllo della riservatezza. Lo stesso accade quando il proprietario non ha IA, né quella dell’istanza né una chiave propria: la revisione non viene eseguita. Controlla la coda dopo un invio dimostrativo. Numo invia risposte pubbliche solo su richiesta esplicita.

![Riquadro Bacheca di collaborazione attivo, con l’URL pubblico nascosto e il suo pulsante Copia link, la riga Scheda Feedback con il pulsante Impostazioni dei feedback, l’ordine delle schede e l’interruttore del colore d’accento.](/documentation/it/publish-a-feedback-board-workflow.webp)

## Inviare, votare e seguire feedback {#submit-and-follow-feedback}

Apri l’URL pubblico della bacheca. Puoi leggere i feedback pubblici senza un account minddy. Per inviare, votare o commentare, identificati con il codice email della bacheca o il link SSO del prodotto. I codici via email richiedono l’email dell’applicazione dell’istanza: senza, la bacheca non offre l’accesso con codice, i visitatori possono comunque leggerla e solo il link SSO del prodotto li identifica. Un codice dura dieci minuti e consente cinque tentativi; attendi almeno sessanta secondi prima di richiederne un altro. Non condividere mai il codice.

Cerca richieste esistenti prima di pubblicare. Scrivi un titolo preciso e descrivi il bisogno e il contesto. Il titolo ammette 200 caratteri e il corpo 10.000. L’opzione pubblica è selezionata per impostazione predefinita; deselezionala per inviare la richiesta privatamente al team. Prima dell’invio, controlla che il testo non contenga segreti. La moderazione facoltativa può mantenere la richiesta in attesa prima che appaia pubblicamente.

Usa il microfono nel modulo di invio per dettare titolo e descrizione. Prima identificati sulla bacheca, consenti l’accesso al microfono, poi interrompi la registrazione e controlla il testo prima di scegliere Invia. La dettatura compila la bozza; non invia la richiesta. La disponibilità dipende dal funzionamento dei provider di trascrizione e IA dell’istanza e dal budget IA del proprietario del progetto; non esiste un interruttore separato dell’istanza per la voce. Il microfono compare solo se il proprietario del progetto dispone di trascrizione e IA; la configurazione del visitatore non conta. L’utilizzo viene addebitato al proprietario secondo le sue impostazioni dei provider, anziché all’account del visitatore.

Le registrazioni sulla bacheca pubblica sono limitate a 10 MiB. La trascrizione consente 20 richieste per visitatore identificato e 40 per indirizzo IP all’ora, per bacheca; l’interpretazione della bozza ha un limite separato di 40 richieste per visitatore all’ora. Questi limiti sono distinti da quelli della dettatura dell’account. Se compare un messaggio di limite raggiunto, attendi prima di riprovare; se la funzione vocale non è disponibile, scrivi la richiesta.

### Votare, commentare e seguire {#follow}

Vota una richiesta esistente anziché duplicarla. Ogni identità ha un voto per feedback, su una richiesta che puoi ancora leggere: pubblica, o la tua. I commenti richiedono identificazione e commenti pubblici abilitati; un commento pubblico ammette 5.000 caratteri. Una discussione lunga si apre sui commenti più recenti; scegli **Mostra i commenti precedenti** per leggere il resto. Puoi eliminare definitivamente il tuo commento dopo una conferma, e il team può moderare i commenti pubblici.

Apri Il mio feedback per ritrovare richieste e voti secondo ciò che può vedere la tua identità corrente. Leggi lì, o nella richiesta, lo stato pubblico e le risposte del team. Le note interne non sono risposte pubbliche. Se il SSO è scaduto, torna tramite un nuovo link del prodotto; cambiare browser o identità può cambiare l’elenco personale.

![Modulo di feedback del visitatore con titolo, descrizione e visibilità pubblica attivata.](/documentation/it/submit-and-follow-feedback-workflow.webp)

## Esaminare feedback in privato e rispondere pubblicamente {#moderate-feedback}

I filtri dell’elenco combinano stato, obiettivo, categorie, autore, origine e stato di revisione; la visibilità è disponibile quando la bacheca pubblica è attiva. Più valori della stessa proprietà sono alternative; proprietà diverse si combinano. Reimposta i filtri per tornare all’elenco iniziale. L’elenco mostra fino a 500 richieste corrispondenti a questi filtri alla volta. Apri il sottomenu di una proprietà per selezionarne i valori; il numero indica quanti sono selezionati. Scrivi nel campo di ricerca del menu per trovare un valore in qualsiasi proprietà, ad esempio un autore, senza aprirne il sottomenu. Su mobile, i filtri si aprono in un pannello che elenca ogni proprietà con i suoi valori.

Il proprietario del progetto e i Membri aprono Feedback nel progetto e scelgono una richiesta dalla coda di revisione o dall’elenco. I lettori possono leggere le richieste ma non moderarle. Leggi l’invio originale, la scelta pubblica o privata, lo stato di revisione e gli eventuali suggerimenti di moderazione o duplicati. Puoi chiarire titolo e corpo canonici conservando i testi originali inviati. Assegna categorie e uno stato pubblico adatto; lo spam non appare mai sulla bacheca pubblica. Una richiesta privata resta distinta da una richiesta pubblica soltanto in attesa.

La traduzione facoltativa compare accanto al testo originale per il team; la bacheca pubblica conserva il feedback così com’è stato scritto. Verifica le classificazioni IA prima di farvi affidamento. Se un feedback è collegato a un ticket, il suo stato dipende da quel ticket e non può essere modificato autonomamente.

Per agire su più feedback alla volta, tieni premuto Maiusc e fai clic su ogni feedback dell’elenco; i feedback selezionati prendono uno sfondo colorato, e un clic nello spazio vuoto dell’elenco annulla la selezione. Scegli **Azioni** nella barra mobile, o premi Command+K su macOS o Ctrl+K sugli altri sistemi, per **Cambia stato**, **Cambia obiettivo**, **Aggiungi una categoria** o **Rimuovi una categoria**, **Cambia visibilità** quando la bacheca è pubblicata, pubblicare le analisi IA in attesa o **Sposta nel cestino** dopo una conferma. **Rifiutato** e **Spam** chiedono la stessa conferma che su un singolo feedback, e un feedback il cui stato segue un ticket collegato lo mantiene. **Chiedi a Numo** nella barra, o @, apre Numo con tutti i feedback selezionati nel suo contesto.

### Note e risposte pubbliche {#responses}

Scegli la discussione interna per le note del team. Le risposte pubbliche sono visibili ai visitatori: controlla la visibilità prima di inviare. Un lettore con **Può commentare** può partecipare alle discussioni interne, ma non può rispondere pubblicamente sulla bacheca. Le risposte ereditano la visibilità del thread; selezionare la modalità interna nel composer non rende privata una risposta in un thread pubblico. Le risposte pubbliche di Numo richiedono una richiesta esplicita; menzionarlo in un commento pubblico non attiva una risposta automatica.

I membri possono eliminare commenti pubblici per moderarli. Solo l’autore può modificarli e il team non riscrive mai le parole dei visitatori. I commenti interni mantengono le regole che riservano queste azioni all’autore. Dopo una risposta pubblica o un intervento di moderazione, verifica la bacheca senza sessione per confermare la visibilità prevista.

### Scegliere un obiettivo per un feedback {#feedback-objective}

L’elenco mostra l’obiettivo collegato sotto l’autore e le categorie. Nelle proprietà dell’obiettivo, il numero di feedback conta le richieste esistenti e non unite, incluse quelle private visibili al team. Seleziona il numero per aprire i feedback filtrati per quell’obiettivo, con tutti gli stati.

Come proprietario o Membro, scegli **Obiettivo** nelle proprietà del feedback o quando lo crei internamente. Scegli **Nessuna** per rimuovere il collegamento. L’obiettivo deve appartenere allo stesso progetto. L’associazione è interna, non espone obiettivi privati sulla bacheca pubblica e non contribuisce all’avanzamento dei ticket.

Il proprietario può scegliere un obiettivo facoltativo creando un’integrazione di feedback in **Impostazioni del progetto** → **Integrazioni**, oppure modificarlo in seguito nella riga **Obiettivo dei nuovi feedback** sotto un’integrazione di feedback esistente. Quel selettore può anche creare un nuovo obiettivo. I nuovi invii API ereditano l’obiettivo, anche con `analyze: false`. Cambiare l’impostazione non sposta i feedback esistenti. Se l’obiettivo è nel cestino, scegline uno attivo o rimuovi l’impostazione prima di un nuovo invio. Numo non sceglie mai un obiettivo durante la revisione dei feedback. Chiedigli esplicitamente di collegare una richiesta o rimuoverne il collegamento.

La conversione crea un ticket con l’obiettivo e le categorie del feedback. Puoi modificarli nel modulo di creazione. Senza un obiettivo scelto, il campo resta vuoto anche con Smart Fill attivo. Modificare in seguito l’obiettivo del feedback non sposta un ticket già collegato. Le fusioni richiedono lo stesso obiettivo per entrambe le richieste, anche quando nessuna ne ha uno. Allinea prima gli obiettivi se il team decide che descrivono lo stesso bisogno.

Un gruppo unito condivide un solo obiettivo. Modificare l’obiettivo della richiesta principale aggiorna anche le richieste assorbite, così il gruppo può essere unito nuovamente.

![Anteprima dei componenti di selezione dell’obiettivo per un feedback e un’integrazione, entrambi impostati su Docs.](/documentation/it/feedback-objective-selection.webp)

## Unire feedback e collegarlo alla consegna {#feedback-to-issue}

Come proprietario o Membro, apri la richiesta, scegli **Unisci a…** e seleziona nella palette dei comandi la richiesta canonica dello stesso progetto. La voce compare solo quando un’altra richiesta può accoglierla. Leggi prima entrambi i bisogni: parole simili non dimostrano che il risultato atteso sia lo stesso. La richiesta corrente diventa il duplicato, i voti vengono uniti per identità e il duplicato reindirizza alla richiesta canonica. Se la richiesta canonica non è pubblica, l’autore del duplicato lo apre comunque in sola lettura, mentre gli altri visitatori non ottengono alcuna pagina. Controlla l’evento di unione nell’attività; il comando di annullamento usa quell’evento. Rifiuta un suggerimento IA errato anziché accettarlo solo per svuotare la coda.

### Creare o collegare lavoro {#work}

Trasforma la richiesta in un nuovo ticket se il lavoro non è già tracciato. Controlla i campi di creazione prima di confermare; senza campi forniti, la promozione crea per impostazione predefinita lavoro nel `backlog`. Se esiste già un ticket, usa invece il collegamento. **Collega a un ticket esistente** apre la palette dei comandi sui ticket del progetto, esclusi quelli annullati o duplicati. Descrivendo l’esigenza compaiono anche ticket trovati [per significato](/docs/navigation#search-by-meaning) sotto **Correlati per significato**, dopo le corrispondenze testuali: è utile quando la richiesta non riprende le parole del ticket. Un feedback già collegato non può essere promosso di nuovo. Rimuovere il collegamento chiede prima conferma; conserva l’ultimo stato pubblico e interrompe la relazione con il ticket.

Lo stato collegato segue quello del ticket: `triage`/`backlog`/`duplicate` → `open`; `todo` → `planned`; `in_progress`/`in_review` → `in_progress`; `done` → `shipped`; `canceled` → `declined`. Spostare il lavoro nel `backlog` riapre anche lo stato del feedback. Dopo una modifica, controlla il ticket collegato e la richiesta senza sessione.

Le notifiche al team per nuovo feedback dipendono dalla fonte e dal passaggio di revisione. Non promettere a chi vota un’email automatica per ogni unione o aggiornamento del ticket; può consultare stato pubblico e risposte in Il mio feedback. Il collegamento mostra l’avanzamento senza esporre il ticket privato.


## Aggiungere pagine, database e viste alla bacheca di collaborazione {#feedback-pages-and-views}

La bacheca di collaborazione riunisce i link di condivisione che ci metti e, quando la sua scheda **Feedback** è attiva, i feedback, ciascuno in una scheda. Un link lasciato fuori dalla bacheca resta un link diretto: si apre dal proprio indirizzo e non mostra schede.

Condividi prima la pagina, il database o la vista. Poi attiva **Includi nella bacheca di collaborazione** nell’ultimo passaggio della procedura di condivisione o nelle impostazioni del link. Il proprietario può usare anche l’interruttore **Sulla bacheca** in ogni riga della [scheda **Condivisione**](/docs/projects#shared-items). L’interruttore compare solo quando la bacheca è attiva. Le schede seguono la riga **Ordine delle schede** di quella scheda, e un link messo in seguito sulla bacheca finisce in fondo.

Un link protetto da password può stare sulla bacheca: la sua scheda mostra il nome con un lucchetto e, all’apertura, viene chiesta la password. Lascia un link fuori dalla bacheca quando anche il suo nome deve restare privato. Un link disattivato non ha una scheda.

### Verificare e rimuovere accesso {#visibility}

Apri la bacheca senza accedere. Scorri le schede e controllane titoli e contenuti; una scheda protetta deve chiedere la password. La bacheca e i link che vi sono inseriti mostrano la stessa intestazione e le stesse schede. Con una sola scheda, non viene mostrata alcuna navigazione.

Per rimuovere una scheda, disattiva **Includi nella bacheca di collaborazione** per quel link. Così rimuovi la scheda, non il link: interrompi la condivisione per rimuovere l’accesso diretto. Disattivando la bacheca spariscono tutte le schede e le pagine di feedback; ogni link resta raggiungibile dal proprio indirizzo. Dopo una modifica, controlla sia la bacheca sia l’indirizzo del link.

![Guida ai feedback pubblicata e selezionata nella navigazione della bacheca, leggibile senza accesso.](/documentation/it/feedback-pages-and-views-workflow.webp)
