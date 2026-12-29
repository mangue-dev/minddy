---
{
  "id": "accounts",
  "locale": "it",
  "title": "Account",
  "shareHighlights": [
    {
      "text": "Account",
      "tone": "lavender",
      "icon": "user"
    }
  ],
  "summary": "Crea il tuo account minddy, proteggilo con l’autenticazione a due fattori, recupera l’accesso, modifica le preferenze e verifica che cosa comporta eliminarlo.",
  "topic": "Primi passi",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S02",
    "A02",
    "S03",
    "A01",
    "A09"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 36,
  "sourceRevision": 35,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "components/home/home-newcomer.tsx",
      "lib/onboarding.ts"
    ],
    "evidence": [
      "app/(auth)/signup/page.tsx",
      "components/auth/auth-entry.tsx",
      "components/auth/auth-chrome.tsx",
      "components/auth/server-badge.tsx",
      "lib/auth-entry.ts",
      "app/api/auth/lookup/route.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/profile-setup-screen.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/first-run.ts",
      "lib/acquisition-survey.ts",
      "lib/password-policy.ts",
      "app/(auth)/login/page.tsx",
      "app/auth/confirm/page.tsx",
      "components/settings/account-security-section.tsx",
      "app/api/account/mfa/route.ts",
      "app/api/account/mfa/recovery-codes/route.ts",
      "app/api/account/mfa/recover/route.ts",
      "lib/server/mfa.ts",
      "app/(auth)/reset-password/page.tsx",
      "docs/self-hosting-auth.md",
      "content/knowledge/settings-and-data.md",
      "components/settings/account-profile-section.tsx",
      "components/settings/account-preferences-section.tsx",
      "app/api/me/avatar/route.ts",
      "lib/server/avatar-seeds.ts",
      "components/settings/account-analytics-section.tsx",
      "components/settings/account-data-section.tsx",
      "app/api/account/deletion-preview/route.ts",
      "app/api/account/route.ts",
      "lib/server/apple-sign-in.ts",
      "supabase/migrations/20270109200046_list_auth_sessions.sql",
      "supabase/migrations/20270109200047_revoke_auth_session.sql",
      "lib/theme-presets.ts",
      "components/theme-account-sync.tsx",
      "app/theme-presets.css",
      "components/settings/account-settings-page.tsx",
      "components/settings/account-desktop-section.tsx",
      "components/settings/account-issues-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/settings-sections.ts",
      "components/app-sidebar.tsx",
      "components/mobile-account.tsx",
      "lib/keyboard/shortcuts.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/week-start.ts",
      "components/settings/account-numo-section.tsx",
      "lib/use-onboarding.ts",
      "lib/onboarding.ts",
      "components/settings/account-mobile-section.tsx",
      "lib/feature-tutorials.ts",
      "components/tutorials/feature-tutorial.tsx",
      "lib/use-ai-availability.ts",
      "lib/runtime-config.ts"
    ]
  },
  "review": {
    "revision": 36,
    "fact": "agent:claude-code (MIN-1282: after a reset, minddy offers to disconnect the computers, connected apps and API keys that keep their access, and a row of the Sessions group does the same; checked against components/auth/reset-password-form.tsx, components/settings/account-access-row.tsx, lib/server/account-access.ts and their tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: the message-send shortcut is no longer a setting and its passage is gone; checked against components/settings/account-preferences-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home offers the first steps after the tour is skipped; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/tutorials/registry.tsx and messages/it.json); agent:claude-code (relative date filters: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1102 accent palettes now also recolor the accent-tinted highlights, and no lavender remains under another accent: `--brand` follows `--primary`, checked against app/tokens.css, app/theme-presets.css and lib/theme-presets.test.ts; not walked through in a browser per palette; no figure shows an accent palette, existing figures kept); agent:claude-code (MIN-1093 the acquisition answer is also kept with the account whatever the cookie choice, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1077 the theme, palettes and transparency now follow the account when an open app or tab comes back to the foreground, checked against components/theme-account-sync.tsx, lib/account-appearance-sync.ts, lib/use-account-theme.ts and their tests: the session is refreshed at most once a minute on return, and a change made on another device is applied unless this device has its own appearance write in flight; not exercised on a device; no figure affected, existing figures kept); agent:claude-code (MIN-1056 acquisition question on the first-run profile page, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests: shown once, only on minddy.app, www.minddy.app and preview.minddy.app, answer sent as PostHog person properties after analytics consent; label checked against messages/it.json; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1034 feature tutorials: the Tutorials card of Preferences and its Show again button, checked against components/settings/account-preferences-section.tsx, components/tutorials/feature-tutorial.tsx, lib/feature-tutorials.ts and messages/*.json; the tutorials and the button were exercised in a browser on a local candidate against the preview database; no figure shows the card, existing figures kept); agent:claude-code (MIN-1020: Add to password manager next to the enrollment QR code, shown on Apple and Android devices; checked against components/settings/account-security-section.tsx, lib/mfa.ts and messages/*.json; not walked through on a device; no figure recaptured, the figure shows the card before enrollment); agent:claude-code (MIN-973: Self-host minddy in the iOS app and the Mobile app card of Preferences; checked against components/auth/auth-chrome.tsx and components/settings/account-mobile-section.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 4 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:/root (MIN-765 desktop preview channel removal: source review of components/settings/account-desktop-section.tsx and desktop/src/menu.ts; the Desktop app card no longer lists a preview channel; unchanged evidence retained; no browser walkthrough, no new captures); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected it catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of account-security-workflow, profile-and-preferences-workflow, profile-and-preferences-preferences-workflow, privacy-and-account-deletion-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account-access section now states that a local instance installed by the desktop app has no signup; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (MIN-881 first day of the week: source review of lib/week-start.ts, components/settings/account-preferences-section.tsx, components/calendar.tsx, lib/routine-schedule.ts, lib/routine-week-order.ts, components/stats/activity-heatmap.tsx and lib/mention-date.ts; new preferences paragraph; localized mention example checked against the parser; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 settings split: account settings paths moved from the former AI & Numo tab to the Numo, AI and MCP tabs, checked against components/settings/account-settings-page.tsx, components/settings/account-numo-section.tsx and messages/*.json; no browser walkthrough; existing figures kept, not recaptured); agent:claude-code (MIN-907 single sign-in and sign-up screen, first-run profile page and phone getting-started tour: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx, lib/auth-entry.ts, app/api/auth/lookup/route.ts, components/first-run/first-run-gate.tsx, components/first-run/profile-setup-screen.tsx, components/first-run/onboarding-screen.tsx, lib/first-run.ts and messages/*.json; no browser walkthrough; existing figures do not show these screens and were kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 four-step tour: the cycles step left the getting-started steps (lib/onboarding.ts ONBOARDING_STEPS, components/sidebar-onboarding.tsx); the phone tour's Back and Skip row, Back from the first step returning to the profile page, and the skip confirmation checked against components/first-run/onboarding-screen.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-964 tour on every platform: the full-screen getting-started steps now also run on a computer, their actions open dialogs, the issue step offers the CSV import to a project owner on a computer, and the sidebar checklist is gone; checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx, components/app-sidebar.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: the Discover Numo step is left out for an account without AI, checked against lib/onboarding.ts and lib/use-onboarding.ts; not checked in the running app; no figure recaptured); agent:claude-code (MIN-849: an instance other than minddy Cloud names its server on the address and password steps of the sign-in screen, checked against components/auth/server-badge.tsx, components/auth/auth-entry.tsx, lib/runtime-config.ts and messages/*.json; not walked through in a browser; no figure shows a self-hosted sign-in screen, existing figures kept); agent:claude-code (MIN-1164: two-factor authentication is not offered on the desktop app's local instance, and an earlier enrollment of its managed account is turned off at the app's next sign-in; checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts, lib/runtime-config.ts, desktop/src/local-account.ts and their tests; not walked through on a local instance; no figure affected, existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1188: a project created from the getting-started tour opens the issue creation dialog on it, except when a CSV file was chosen for import, checked against components/first-run/onboarding-screen.tsx, components/create-project-wizard.tsx, lib/onboarding.ts and lib/project-created.ts; not walked through in a browser; no figure shows the tour, existing figures kept; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1282 passages written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1333 removal edit; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it relative date filter passage, translated from the English revision in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1105 passages translated from en with catalog UI labels from messages/it.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (it MIN-1102 accent palette sentence, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1093 sentence on keeping the acquisition answer with the account, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1077 sentence on applying the appearance on return to the foreground, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1056 sentence on the acquisition question, translated from the English revision with the catalog label, the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1034 feature tutorials sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1020 Add to password manager sentence, with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:/root (it MIN-765 removal edit; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (it label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-881 first-day-of-week paragraph with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 settings paths with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 account-access section rewritten for the single sign-in and sign-up screen and the first-run screens, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 tour follow-up tour passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 four-step tour passage with Back and Skip, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-851 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-849 sentence translated from the English revision with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1164 two-factor passage for the local instance translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1188 sentence on the issue dialog opening after the tour's project, with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "choose-an-instance",
    "projects",
    "authentication-and-email",
    "applications",
    "automation-settings",
    "transfer-between-instances"
  ],
  "aliases": [
    "account-access",
    "account-security",
    "account-recovery",
    "profile-and-preferences",
    "settings-and-data",
    "privacy-and-account-deletion"
  ],
  "tags": [
    "Creare un account e accedere",
    "Proteggere l’account con un secondo fattore",
    "Recuperare l’accesso all’account",
    "Modificare profilo e preferenze",
    "Gestire analisi e cancellazione dell’account"
  ],
  "figures": [
    {
      "id": "account-security-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/account-security-workflow.webp",
      "alt": "Scheda di autenticazione a due fattori con pulsante di attivazione.",
      "caption": "Inizia qui, poi verifica l’autenticatore e conserva privatamente i codici di recupero.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        225
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/profile-and-preferences-workflow.webp",
      "alt": "Intestazione del profilo con l’avatar e il suo badge di modifica, il nome e l’email di sola lettura.",
      "caption": "Seleziona l’avatar per generarne o caricarne uno, oppure il nome per cambiarlo; l’indirizzo email resta di sola lettura.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        256
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/profile-and-preferences-preferences-workflow.webp",
      "alt": "Selettore della lingua, schede del tema Chiaro, Scuro e Sistema, selettori di palette delle modalità chiara e scura e interruttore della trasparenza.",
      "caption": "La lingua dell’account e quella del sito pubblico si impostano separatamente.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        627
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "privacy-and-account-deletion-workflow",
      "kind": "screenshot",
      "src": "/documentation/it/privacy-and-account-deletion-workflow.webp",
      "alt": "Anteprima di eliminazione con progetti posseduti, ticket e membri che perderanno l’accesso.",
      "caption": "Leggi l’anteprima ed esporta i dati da conservare prima di aprire la conferma.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        249
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "account-security-workflow",
    "profile-and-preferences-workflow",
    "profile-and-preferences-preferences-workflow",
    "privacy-and-account-deletion-workflow"
  ]
}
---

L’account appartiene all’istanza su cui ti registri. Puoi gestire accesso, recupero, autenticazione a due fattori e preferenze personali. Prima di eliminarlo, esporta i dati da conservare e controlla le conseguenze sui progetti di cui sei proprietario.

## Creare un account e accedere {#account-access}

Apri la schermata di accesso dell’istanza che vuoi usare. **Accedi o registrati** è un’unica schermata per entrambe le cose, sia su `/login` sia su `/signup`. Cloud e un’altra istanza autonoma hanno account separati. I servizi di accesso disponibili e la possibilità di registrarsi dipendono dalla configurazione di autenticazione dell’istanza. Un’istanza locale installata dall’app desktop non prevede registrazione: l’app crea il tuo account e ti fa accedere. Consulta [Istanze locali](/it/documentazione/install-locally#install-locally).

La schermata inizia con il tuo indirizzo email e **Continua**. Sotto **oppure**, elenca i servizi di accesso offerti dall’istanza, in questo ordine: Apple, Google e GitHub. Nell’app desktop e nell’[app iOS](/it/documentazione/applications#ios-app) li segue **Ospita minddy in autonomia**. Su un’istanza diversa da minddy Cloud, questo passaggio e quelli della password indicano anche il suo server, ad esempio **Connesso a minddy.example.com**. Dopo **Continua**, minddy verifica a cosa corrisponde l’indirizzo e mostra uno di questi passaggi. **Modifica**, accanto all’indirizzo, riporta a quest’ultimo.

- **Inserisci la password**: l’indirizzo ha un account con password. Inseriscila e scegli **Accedi**. **Hai dimenticato la password?** avvia il [recupero della password](#account-recovery).
- **Scegli una password**: l’indirizzo non ha ancora un account. Inserisci almeno otto caratteri con una lettera minuscola (a–z), una maiuscola (A–Z) e una cifra; i requisiti vengono controllati mentre scrivi. Scegli **Crea il mio account**. Questo passaggio non chiede né nome, né immagine, né conferma della password.
- **Questo account non ha una password**: l’account è stato creato con un servizio di accesso. Continua con lo stesso servizio, oppure scegli **Imposta una password**, che apre il recupero della password per questo indirizzo.
- **Le iscrizioni sono chiuse qui**: l’istanza di anteprima di minddy non crea account. Il suo pulsante porta all’iscrizione su minddy.app.

Quando è richiesta la conferma dell’email, dopo la creazione dell’account compare **Controlla la tua casella di posta**. Apri il messaggio inviato dall’istanza. Segui il collegamento e premi il pulsante di conferma nella pagina. Aprire il collegamento non basta: non conferma l’account e non consuma il token email. Poi torna all’applicazione prevista e accedi. Troppe verifiche di indirizzi in poco tempo vengono rifiutate per un po’: attendi prima di riprovare.

Dopo il primo accesso, un nuovo account si apre su **Come dovremmo chiamarti?** prima dell’app. Scegli **Carica immagine** o **Nuovo avatar di Lorelei** per la tua immagine, poi inserisci il tuo nome utente; il nome fornito da un servizio di accesso è già compilato. Scegli **Continua**. Questa pagina compare una sola volta, su tutte le piattaforme; gli account creati prima della sua introduzione non la vedono mai. Puoi cambiare entrambi in seguito nel tuo [profilo](#profile-and-preferences). Su minddy Cloud la pagina chiede anche **Come hai conosciuto minddy? (facoltativo)**; scegli una risposta o lascia il campo vuoto. Le istanze self-hosted non pongono mai questa domanda. La tua risposta viene conservata con il tuo account; arriva alla misurazione d’uso di minddy solo se accetti i cookie di analisi.

Un nuovo account segue poi i primi passi, sul telefono come sul computer, uno per pagina, con punti di avanzamento: **Crea o unisciti a un progetto**, **Aggiungi il tuo primo ticket**, **Invita qualcuno**, **Scopri Numo** e **Collega un agente di codice**. Il pulsante di ogni passaggio apre sopra la pagina la stessa finestra di dialogo dell’app: creazione di un progetto o di un ticket, gestione dei membri del progetto, Numo o il collegamento dell’agente. Se crei un progetto dai primi passi, la finestra di creazione del ticket si apre subito su quel progetto, a meno che tu non abbia scelto un file CSV da importare; chiudila per restare su **Aggiungi il tuo primo ticket**. Quando hai degli inviti in attesa, il primo passaggio elenca ogni progetto con il suo pulsante **Unisciti a** seguito dal nome del progetto, e **Crea un progetto** viene dopo. Sul computer, il passaggio del ticket offre anche **Importa ticket** al proprietario di un progetto. Il passaggio del ticket è completato appena crei tu un ticket, anche se Smart Fill lo sta ancora compilando; i ticket già presenti in un progetto a cui ti sei unito non contano. **Invita qualcuno** apre i membri del progetto che hai creato o a cui ti sei unito: è completato quando invii un invito o copi il link di invito, oppure quando scegli **Nessuno per ora**. Chi è lettore in tutti i progetti a cui appartiene salta i passaggi del ticket, dell’invito e dell’agente, che richiedono il ruolo di membro. Un account senza [IA](/docs/ai-settings-and-usage#without-ai) salta **Scopri Numo**. Sotto i pulsanti del passaggio, **Indietro** mostra di nuovo il passaggio precedente; dal primo passaggio, torna a **Come dovremmo chiamarti?**, dove **Continua** ti riporta ai passaggi. **Salta** passa al passaggio successivo. **Salta l'onboarding** chiede prima una conferma, perché questa guida non torna più; la **Home** continua a proporti i tuoi [primi passi](/docs/navigation#home). Conferma con **Salta l'onboarding**. Dopo l’ultimo passaggio compare **Tutto pronto.** con una breve animazione di coriandoli, e **Continua** apre il progetto a cui ti sei unito o che hai creato durante il percorso, oppure il tuo progetto più recente; senza progetti, porta alla Home. Saltare il percorso porta nello stesso punto. A un account che aveva già completato i passaggi precedenti non viene chiesto il nuovo passaggio **Invita qualcuno**.

Un account appena autenticato può creare il proprio progetto o accettare un invito a un progetto. Conoscere l’URL di un progetto non ne conferisce l’appartenenza.


### Uscire e controllare le email mancanti {#session-and-mail}

Apri il menu dell’account, scegli di uscire e conferma. Nell’app desktop, chiudere una scheda o una finestra non equivale a uscire dall’account. Usa il menu dell’account se vuoi terminare la sessione.

Una sessione resta attiva finché usi minddy, fino a un anno, e termina dopo 30 giorni di inutilizzo. Quando termina, o viene chiusa da un altro dispositivo, minddy torna alla schermata di accesso con un messaggio che indica che la sessione è scaduta. Accedi di nuovo per riprendere da dove eri rimasto.

Il gruppo **Sessioni** nella scheda **Sicurezza** delle impostazioni dell’account elenca i browser e le app desktop connessi al tuo account, segnala il dispositivo che stai usando e indica l’ultima attività di ciascuno degli altri. Per chiudere tutte le altre sessioni, per esempio su un portatile smarrito o un computer condiviso, scegli **Disconnetti tutto** nella riga **Disconnetti gli altri dispositivi** e conferma: ogni altro browser e app desktop connessi al tuo account torna alla schermata di accesso. Per chiudere una sola sessione, scegli **Disconnetti** nella sua riga e conferma; solo quel dispositivo torna alla schermata di accesso. In entrambi i casi, il dispositivo che stai usando resta connesso. I computer che hai aggiunto, le app connesse e le chiavi API dei progetti di cui sei proprietario non dipendono da una sessione e mantengono l’accesso. La riga **Computer, app e chiavi API** indica quanti sono connessi; scegli **Disconnetti tutto** e conferma per interromperli tutti insieme. Per interromperne uno solo, rimuovilo dove lo gestisci: **Codice** → **Computer**, **MCP** → **App connesse** o le integrazioni del progetto.

Se l’email non arriva, controlla indirizzo, cartella dello spam e identità dell’istanza. L’operatore di un’istanza autonoma deve aver configurato un invio email funzionante per Auth; le notifiche email opzionali dell’applicazione e la conferma di Auth sono funzioni distinte. Una pagina di conferma scaduta permette di tornare all’accesso per richiedere un nuovo collegamento. Non inoltrare collegamenti di conferma o recupero come prova diagnostica: autorizzano l’accesso all’account.


## Proteggere l’account con un secondo fattore {#account-security}

Apri la sezione Sicurezza nelle impostazioni dell’account e attiva l’autenticazione a due fattori. Questo secondo fattore viene richiesto anche quando accedi tramite Google, GitHub o Apple: l’autenticazione del provider non lo sostituisce.

L’istanza che l’app desktop installa sul tuo computer non la offre: l’app ti fa accedere da sola e l’amministrazione non chiede alcun secondo fattore. Se l’hai attivata con una versione precedente, l’app la disattiva al prossimo accesso.

1. Scansiona il codice QR con un’app di autenticazione TOTP oppure inserisci manualmente la chiave di configurazione mostrata. Non includere né il codice QR né la chiave in una schermata. Su un telefono, un tablet o un Mac, **Aggiungi al gestore di password** aggiunge il codice a Password o a un’app di autenticazione di quel dispositivo, senza scansione.
2. Inserisci il codice corrente di sei cifre e conferma. Se è scaduto, prova con il codice successivo; dopo troppi tentativi, attendi prima di riprovare.
3. Conserva i codici di recupero in un luogo protetto, accessibile anche senza il telefono. Ogni codice funziona una sola volta e l’elenco viene mostrato una sola volta. Prima di terminare, conferma di averlo salvato.

L’attivazione aggiorna la sessione corrente e tenta di disconnettere le altre sessioni. Se dopo l’accettazione del codice viene richiesta una nuova autenticazione, accedi di nuovo e segui le indicazioni visualizzate.

![Scheda di autenticazione a due fattori con pulsante di attivazione.](/documentation/it/account-security-workflow.webp)

### Recupero e modifiche {#recovery}

Durante l’accesso, se non hai il telefono, usa uno dei codici di recupero che hai conservato. L’uso di un codice disattiva l’autenticazione a due fattori e invalida tutti i codici rimanenti. Dopo l’accesso, configura nuovamente l’app di autenticazione e conserva i nuovi codici di recupero. Questa procedura non garantisce il ripristino dell’account da parte dell’assistenza umana.

La sostituzione dei codici di recupero invalida l’elenco precedente. Sia la sostituzione sia la disattivazione volontaria richiedono i controlli di autenticazione recente del server. Leggi la conferma: disattivando la funzione, il fattore aggiuntivo non verrà più richiesto, neppure negli accessi tramite Google, GitHub o Apple.


## Recuperare l’accesso all’account {#account-recovery}

Nella schermata di accesso dell’istanza corretta, usa il recupero della password e inserisci l’email associata al tuo account. Apri il messaggio di reimpostazione, segui il collegamento e conferma l’azione. Inserisci la nuova password nella schermata di reimpostazione e inviala. Verifica poi di poter accedere sulla stessa istanza.

La nuova password disconnette tutti gli altri browser e app desktop. I computer aggiunti in **Codice** → **Computer**, le app connesse e le chiavi API dei progetti di cui sei proprietario mantengono l’accesso. Se ce ne sono, minddy indica quanti e propone di disconnetterli. Scegli **Disconnetti tutto** se qualcun altro può aver usato il tuo account: i runner escono dall’elenco dei computer, le app connesse perdono l’accesso e le integrazioni dei tuoi progetti vengono revocate. Dovrai poi aggiungere, autorizzare o creare di nuovo ciò che usi ancora. **Mantieni connessi** non cambia nulla; puoi disconnetterli più tardi nella scheda **Sicurezza**, in **Sessioni**.

Un collegamento può scadere o non avere più una sessione attiva. La schermata di reimpostazione identifica questa condizione e permette di richiedere un altro collegamento. Riparti da un nuovo messaggio invece di riprovare un vecchio segnalibro. Non inviare collegamento, cookie o password all’assistenza.


### MFA e accesso ancora irrisolto {#mfa-recovery}

Se l’autenticazione a due fattori è attiva, reimpostare la password non rimuove questo requisito. Usa l’app di autenticazione. Puoi anche usare un codice di recupero salvato quando hai attivato MFA; usarlo disattiva MFA. Tratta i codici di recupero come segreti e configura nuovamente MFA nelle impostazioni di sicurezza dopo aver recuperato l’accesso.

Se non hai né il secondo fattore né un codice di recupero, contatta l’operatore dell’istanza attraverso il suo canale di assistenza. Indica l’indirizzo dell’istanza e il problema visualizzato, senza token di autenticazione o contenuti privati del progetto. Se manca l’email di recupero, chiedi all’operatore di verificare gli URL di reindirizzamento di Auth e l’invio SMTP. Non creare un secondo account pensando che erediterà progetti o connessioni dell’account originale.

## Modificare profilo e preferenze {#profile-and-preferences}

Scegli **Impostazioni account** dal menu dell’account, dal menu mobile o dalla palette dei comandi, oppure premi Command+virgola su macOS (Ctrl+virgola su Windows/Linux): le impostazioni dell’account si aprono sulla scheda **Preferenze**. Per aprire direttamente la scheda **Profilo**, scegli il tuo nome in cima al menu dell’account; puoi anche selezionare **Profilo** tra le schede delle impostazioni. Mostra avatar, nome ed email, seguiti dalle tue [statistiche personali](/docs/personal-statistics). Seleziona l’avatar e scegli **Nuovo avatar di Lorelei** o **Carica immagine**; la modifica si applica non appena riesce. Seleziona il tuo nome per cambiarlo: sul computer diventa un campo che Invio o un clic altrove salvano ed Esc annulla; sul telefono apre un pannello con **Nome utente** e **Salva**. Il nome non può essere vuoto. L’email è di sola lettura. Attendi il risultato e verifica l’avatar in un commento o elenco membri; rimane lo stesso tra progetti e conversazioni. Se un file viene rifiutato, segui il messaggio di validazione invece di caricarlo ripetutamente.

L’immagine sorgente non deve superare 10 MiB. Il server verifica byte leggibili, applica orientamento e ritaglia al centro come avatar WebP di 256 × 256.

![Intestazione del profilo con l’avatar e il suo badge di modifica, il nome e l’email di sola lettura.](/documentation/it/profile-and-preferences-workflow.webp)

### Scegliere il comportamento {#preferences}

Nelle preferenze seleziona lingua e tema e controlla un’altra pagina. La lingua dell’account riguarda il prodotto autenticato; il sito pubblico ha un selettore separato. Il tema viene salvato nell’account su tutti i dispositivi.

Il tema sceglie la modalità chiara, scura o di sistema. **Palette modalità chiara** e **Palette modalità scura** impostano ciascuna i colori di una modalità. I **colori d'accento** mantengono le superfici di minddy e ricolorano il suo accento, i pulsanti, l'anello di focus e le evidenziazioni tinte a partire da esso, senza lasciare lavanda: minddy (lavanda), Nero in modalità chiara o Bianco in modalità scura, Blu, Verde, Arancione e Rosa; le **palette complete** (Solarized, Catppuccin, Nord) ricolorano tutte le superfici; **Contrasto elevato** si trova in Accessibilità. La palette della modalità visualizzata si applica subito; l’altra viene salvata e compare quando la sua modalità torna attiva, anche quando Sistema segue un cambio del sistema operativo. Contrasto elevato aumenta il contrasto di testo e bordi, contorna campi, menu, finestre di dialogo e schede, segnala la pagina corrente e l'elemento selezionato, mostra sempre il focus da tastiera e mantiene opachi i menu. Disattiva **Trasparenza** per rendere opachi, senza sfocatura, menu, popover e palette dei comandi. Palette e trasparenza vengono salvate nell’account; un altro dispositivo le applica, insieme al tema, al successivo caricamento di una pagina o quando torna in primo piano. Nell’app desktop su macOS e Windows 11, **Trasparenza dell’app desktop** lascia intravedere la scrivania, sfocata, dietro la barra laterale, le schede e i bordi della finestra, mentre il contenuto resta opaco. Vale solo per questo dispositivo e si applica subito. La finestra resta opaca con una palette ad alto contrasto, o quando l’impostazione «Riduci trasparenza» o il contrasto elevato del sistema è attiva; l’interruttore è allora disattivato. Windows 10 e Linux mantengono una finestra opaca e non mostrano l’interruttore.

**Primo giorno della settimana** stabilisce il giorno in cui iniziano le tue settimane. Il calendario del selettore di data, i giorni di una routine e il loro ordine in Routine, le righe della griglia delle attività nelle tue statistiche, Questa settimana in un filtro di database e una menzione di data come `@giovedì tra 2 settimane` lo seguono. **In base alla lingua** mantiene l’uso della lingua dell’interfaccia: domenica in inglese e portoghese brasiliano, lunedì nelle altre lingue. Scegli lunedì, domenica o sabato per fissarlo tu. La scelta viene salvata nell’account. I [cicli personali](/docs/personal-cycle) mantengono il proprio giorno di inizio.

I progetti che hai nascosto sono elencati nella loro scheda **Progetti nascosti**, dove puoi mostrarli di nuovo. **Preferenze** contiene anche il riquadro **App desktop**: sul web rimanda al download dell’app desktop; nell’app desktop mostra il server collegato e la versione dell’app. Nell’app iOS il riquadro **App mobile** ne prende il posto, con gli interruttori **Vibrazione** e **Funzioni IA**; vedi [l’app iOS](/it/documentazione/applications#ios-app-operation). Anche le preferenze dei ticket appartengono all’account, senza cambiare quelle degli altri membri: l’assegnazione automatica è nella scheda **Ticket**, lo stato dei ticket creati da Numo in **Numo** → **Stato dei ticket creati da Numo**.

**Tutorial** contiene **Tutorial delle funzionalità**. Un tutorial si apre la prima volta che incontri una funzionalità come Smart Fill, l'assegnazione automatica, il piano di un ticket, il collegamento tra ticket e branch, l'invito del tuo team da **Condividi** o la menzione di qualcuno in un commento: una breve animazione, che cosa fa la funzionalità e, quando c'è qualcosa da fare, un pulsante che lo fa. Ogni tutorial si apre una volta per account, su qualsiasi dispositivo. Seleziona **Mostra di nuovo** perché ognuno si apra ancora una volta.

![Selettore della lingua, schede del tema Chiaro, Scuro e Sistema, selettori di palette delle modalità chiara e scura e interruttore della trasparenza.](/documentation/it/profile-and-preferences-preferences-workflow.webp)

## Gestire analisi e cancellazione dell’account {#privacy-and-account-deletion}

Quando il servizio di analisi è configurato, la scheda **Privacy e dati** delle impostazioni dell’account mostra un interruttore per il consenso e un collegamento alla politica sui cookie. Disattivarlo cambia subito il consenso alle misurazioni su questo dispositivo e salva la scelta nell’account. La scelta locale già presente su un altro dispositivo può continuare a valere lì. Se non è configurato un servizio di analisi, la sezione non compare.

Il consenso è distinto dai dati necessari al funzionamento dell’account. Leggi la politica sulla privacy dell’istanza e verifica i provider esterni che hai abilitato. Nell’auto-hosting, configurazione e politiche dell’operatore determinano le destinazioni dei servizi; disattivare l’analisi non rimuove le integrazioni IA o Git.

![Anteprima di eliminazione con progetti posseduti, ticket e membri che perderanno l’accesso.](/documentation/it/privacy-and-account-deletion-workflow.webp)

### Controllare la cancellazione {#deletion}

Prima di eliminare l’account, esporta dalla scheda **Privacy e dati** ciò che devi conservare. Leggi l’anteprima dei progetti di cui sei proprietario, dei membri coinvolti, dei ticket, dei commenti e dell’abbonamento attivo. Le conseguenze sui progetti posseduti riguardano altre persone: risolvile prima di confermare.

Apri la conferma di eliminazione soltanto quando sei pronto. Digita **Elimina il mio account** e, se l’account ha una password, anche la password. Gli account senza password richiedono un accesso recente. Segui le indicazioni di un eventuale rifiuto di autenticazione recente, senza riprovare alla cieca. Se l’eliminazione riesce, la sessione viene chiusa e si torna al sito pubblico. Se l’account accede con Apple, l’eliminazione chiede anche ad Apple di revocare l’accesso di minddy al tuo Account Apple. Non è uno spostamento nel cestino recuperabile. Mantieni private le esportazioni e gestisci eventuali questioni residue su abbonamenti o provider tramite i rispettivi controlli di fatturazione e servizio.


## Configurare le routine {#routines}

Il lavoro automatico del progetto si configura in [Routine](/docs/scheduled-routines), dove il proprietario sceglie pianificazione, evento o arrivo in un database. I preset di automazione dell’account e i relativi interruttori di progetto sono rimossi. Leggi la [guida alla transizione](/docs/automation-settings) prima di attivare una proposta archiviata.
