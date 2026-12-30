---
{
  "id": "navigation",
  "locale": "it",
  "title": "Navigazione e ricerca",
  "shareHighlights": [
    {
      "text": "Navigazione",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Naviga nel lavoro personale e nei progetti, usa schede e pannelli e trova gli elementi accessibili con la ricerca e le scorciatoie da tastiera.",
  "topic": "Primi passi",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 45,
  "sourceRevision": 43,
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 45,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/it.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/it.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: it text updated from en revision 30 with the same changes; facts as reviewed in en: #search-and-shortcuts adds Shift+P on a hovered card (first app connected to minddy MCP, else the clipboard) and Shift+A (minddy's code agent at once, this computer first, else the first computer online, an error message when none can) checked against components/issue-card.tsx and components/agent/build-actions.tsx (handOff, launchAgent) and messages/en.json; G then A for Numo and G then J for the code agent in Code mode, with the palette's **Code agent** entry where Code mode can run, checked against lib/keyboard/keyboard-context.tsx, lib/keyboard/shortcuts.ts, lib/assistant-panel-context.tsx (toggleCode) and components/app-shell-palette-commands.tsx; #sidebar-menus adds **Leave project** for a member or reader, with its confirmation, checked against components/project-context-actions.tsx and its test; rest of the article unchanged; no figure recaptured, the existing figures show neither shortcut nor that menu; quoted labels taken from messages/it.json); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (it Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (it MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (it MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (it MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 30, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-866 sentence on the official manual for self-hosted instances, translated from the English revision with the locale glossary and register, catalog labels checked; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Trovare il lavoro personale e cambiare progetto",
    "Trovare lavoro e usare azioni da tastiera"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-navigation.webp",
      "alt": "Navigazione del progetto accanto alla bacheca dei ticket dimostrativi.",
      "caption": "La barra del progetto permette di aprire ticket, obiettivi, pagine e triage.",
      "revision": 45,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-search.webp",
      "alt": "Risultati della ricerca dell’identificativo di un ticket dimostrativo.",
      "caption": "La palette trova il ticket tramite identificativo insieme alle pagine del progetto; aprire un risultato conserva le sue regole di accesso.",
      "revision": 45,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

La navigazione distingue lavoro personale e contenuti di ogni progetto. Ricerca, pannelli e scorciatoie ti aiutano a raggiungere gli elementi accessibili; sul telefono puoi usare i controlli visibili e l’app desktop aggiunge schede native.

## Trovare il lavoro personale e cambiare progetto {#navigation}

La navigazione principale permette di raggiungere il lavoro personale e i tuoi progetti. Seleziona un progetto per vedere i suoi ticket e le destinazioni secondarie, tra cui triage, obiettivi, pagine, routine e impostazioni del progetto. La riga per tornare indietro sale di un livello nella navigazione; può cambiare il contenuto della barra laterale mentre la pagina principale resta aperta. Su computer, le destinazioni secondarie di un progetto mostrano il suo nome accanto alla riga per tornare indietro: scegli lì un altro progetto per aprire la stessa destinazione al suo interno, come i suoi obiettivi o il suo feedback. Command/Ctrl+Maiusc+P apre questo elenco, dove puoi scrivere per filtrare i progetti per nome; è la stessa scorciatoia di **Crea in** quando crei un ticket o un obiettivo. Seleziona una destinazione per aprirla. In un elenco come triage, obiettivi, feedback, revisione del codice o routine, il campo di filtro in cima alla barra laterale cerca in tutti gli elementi, qualunque siano i filtri che restringono l’elenco; il suo testo segnaposto ne indica il totale.

Su un computer, una colonna di icone corre lungo il bordo sinistro della finestra. Il suo pulsante in alto nasconde o mostra la barra laterale (Command+B su macOS, Ctrl+B su Windows/Linux); seguono **Home**, **Posta in arrivo**, **Revisione del codice**, **Agenti** e **Cerca**, e in fondo trovi **Aiuto**, un anello che mostra quanto resta del tuo budget IA quando l’IA te la fornisce minddy, e il menu del tuo account. La barra laterale accanto, dentro la pagina, elenca **Home**, **I miei ticket** e, sotto **Progetti**, i tuoi progetti. Con la barra laterale nascosta, la pagina occupa tutta la larghezza; porta il puntatore sulla colonna di icone per mostrare la barra laterale sopra la pagina finché il puntatore non lascia entrambe.

Su computer, trascina un progetto verso l’alto o verso il basso nella navigazione principale per mettere i tuoi progetti nell’ordine che preferisci, oppure porta il focus sulla sua riga e premi Alt+Maiusc+Freccia su o giù. L’ordine vale solo per te e segue il tuo account su ogni dispositivo; lo usa anche l’elenco dei progetti accanto alla riga per tornare indietro. Un progetto a cui ti unisci in seguito viene aggiunto in fondo.

Contatori e avvisi ti seguono da un livello all’altro. **Home** nella colonna di icone e il controllo che vi riporta mostrano il totale da smistare nei progetti elencati nella **Home**, compreso quello attuale, e un avviso quando a uno dei tuoi progetti mancano regole di assegnazione. Una riga di ritorno mostra il contatore del livello a cui riporta come badge sulla sua freccia, in ambra finché vale quell’avviso. All’interno di un progetto, **Triage** e **Feedback** mantengono i contatori di quel progetto. Nella colonna di icone, un riflesso attraversa **Agenti** mentre uno dei tuoi agenti di codice lavora, poi resta un punto finché non apri la conversazione: blu quando è terminata, arancione quando l’agente aspetta una tua risposta. Le schede dell’app desktop portano lo stesso badge della loro voce nella colonna di icone o nella barra laterale: l’avviso sulla **Home**, il punto su **Agenti** e i contatori su **Posta in arrivo**, **Revisione del codice** e su **Triage** e **Feedback** di un progetto, aggiornati anche quando la scheda è in secondo piano.

I cicli personali e il tabellone **I miei ticket** comprendono i progetti a cui hai accesso. Obiettivi, pagine e feedback appartengono a un singolo progetto. Controlla il progetto attivo prima di creare lavoro o cambiare impostazioni.

![Navigazione del progetto accanto alla bacheca dei ticket dimostrativi.](/documentation/it/work-navigation.webp)

### Riprendere il lavoro dalla Home {#home}

La **Home** si apre sui luoghi in cui torni. Sotto il saluto, **Accesso rapido** ne mostra fino a sei: le bacheche, le pagine, i database, gli obiettivi e le schermate di progetto che visiti di più, come **Triage** o **Feedback**. Una visita conta sempre meno col passare delle settimane, quindi l’elenco segue ciò su cui lavori ora. Finché c’è posto, lo completano le ultime pagine che hai modificato e le bacheche dei tuoi progetti. È anche ciò che trovi su un nuovo dispositivo: le tue visite restano sul dispositivo su cui le hai fatte e vengono cancellate quando esci. **Revisione del codice** e **Agenti** sono sempre nella barra delle icone, quindi si aggiungono ai riquadri solo quando li apri spesso. Su un telefono, i riquadri sono due per riga. In un’app con le schede, un riquadro si apre nella scheda che già lo mostra, o in una nuova, così la **Home** resta aperta. Se usi i cicli, la riga accanto al saluto mostra a che punto è quello corrente e lo apre.

**Richiede la tua attenzione** elenca poi fino a cinque cose che ti aspettano: la domanda di un agente di codice, una conversazione terminata o interrotta da un errore dall’ultima volta che l’hai aperta, una revisione che chiede modifiche alla tua pull request e al massimo tre dei tuoi ticket con la scadenza vicina o superata. Uno stesso lavoro compare una sola volta: la conversazione di un agente rappresenta il suo ticket e la sua pull request. Il riquadro scompare quando non ti aspetta nulla.

Più in basso, **Revisione del codice** elenca le revisioni che ti vengono chieste e le tue pull request pronte per il merge, e **Posta in arrivo** le notifiche non lette, al massimo tre per riquadro; **Vedi tutto** apre l’elenco completo. Un invito a un progetto compare sopra il tuo lavoro, con **Unisciti** e **Rifiuta**. Se Smart Fill assegna i ticket in un progetto di cui sei proprietario e un membro non ha una regola di assegnazione, una riga sopra il tuo lavoro indica il progetto; **Aggiungi regole** apre le sue impostazioni **Smart Fill**. I progetti che hai nascosto non compaiono. Nessun modello di IA scrive questa pagina, quindi funziona allo stesso modo senza IA.

Un nuovo account trova invece nella **Home** i suoi primi passi, anche se ha saltato l’onboarding: creare un progetto o unirsi a uno, poi creare un primo ticket o importare i propri. Le schede sotto presentano cos’altro può usare il tuo account, come le pagine, gli agenti di codice e Numo.

Nei sette giorni dopo l’uscita di una versione di minddy con novità illustrate, una fascia color lavanda in fondo alla **Home** la annuncia. **Vedi le novità** apre il registro delle modifiche. Appena lo apri dalla fascia, o chiudi la fascia con la sua croce, non ricompare per quella versione su nessuno dei tuoi dispositivi.

### Agire da una riga della barra laterale {#sidebar-menus}

Fai clic con il tasto destro su una riga della barra laterale per agire su ciò che rappresenta senza aprirlo prima. Le righe di collegamento offrono anche **Apri in una nuova scheda** e **Copia link**, come **Home**, **Posta in arrivo**, **Revisione del codice** e **Agenti** nella barra delle icone. Un’azione che sposta qualcosa nel cestino compare sempre per ultima, dopo un separatore.

- Nella barra delle icone, **Home** offre **Nuovo ticket**, **Nuovo progetto** e **I miei ticket**; **Posta in arrivo** offre **Segna tutto come letto** e **Impostazioni di Posta in arrivo**; **Revisione del codice** offre **Impostazioni Git**; **Agenti** offre **Nuova conversazione** e **Impostazioni dell'agente di codice**.
- La riga **I miei ticket** offre **Nuovo ticket** e la riga **Routine** di un progetto offre **Nuova routine** se ne sei proprietario.
- Una riga di progetto, o il nome del progetto in cima al suo pannello, offre **Nuovo** (un ticket, un obiettivo o una pagina in quel progetto) e **Impostazioni del progetto**. Il proprietario del progetto vede anche **Sposta nel cestino**, che chiede la stessa conferma delle impostazioni del progetto; un membro o un lettore vede invece **Lascia il progetto**, che ti chiede conferma prima di rimuovere il tuo accesso ([lasciare un progetto](/docs/projects#project-removal)). Lo stesso menu offre anche **Nascondi progetto**, oppure **Mostra progetto** per un progetto che hai nascosto; vedi [Nascondere un progetto per te](/docs/projects#hide-project).
- Una scheda di progetto offre la propria creazione: **Nuovo ticket** su Ticket, **Nuovo obiettivo** su Obiettivi, **Nuova pagina** su Pagine e **Nuovo feedback** su Feedback, che apre il modulo interno per i feedback.
- Una riga di triage offre **Accetta**, **Rifiuta** e **Segna come duplicato…**, che chiedono la stessa conferma o lo stesso selettore del pannello di triage, poi **Priorità**, **Impegno**, **Assegnatario**, **Categorie** e **Obiettivo**, la copia del suo identificativo e **Sposta nel cestino**. Un lettore può solo copiare l’identificativo. Vedi [Valutare il lavoro in arrivo nel triage](/docs/issues#triage-incoming-work).
- Una riga di obiettivo offre **Stato**, **Responsabile** e **Colore**, **Nuovo ticket** in quell’obiettivo, **Visualizza ticket** sulla bacheca del progetto e **Sposta nel cestino**. Un lettore vede solo **Visualizza ticket**.
- Una riga di feedback offre **Stato**, a meno che non lo determini un ticket collegato, **Obiettivo**, **Categorie**, **Visibilità** quando la bacheca pubblica è attiva, **Pubblica** finché la revisione dell’IA la trattiene, **Collega a un ticket esistente**, **Unisci a…** quando un’altra richiesta può accoglierla, e **Sposta nel cestino**. Le proprietà si modificano dalla riga; le altre azioni aprono la richiesta e chiedono la stessa conferma del suo pannello.
- Una riga di routine offre **Apri l’ultima esecuzione** e, al proprietario del progetto, **Esegui ora**, **Metti in pausa** o **Riattiva**, **Modifica** e **Sposta nel cestino**. Vedi [Gestire e verificare le esecuzioni](/it/documentazione/scheduled-routines#runs).
- Una riga di pull request offre i cambi consentiti dal suo stato attuale, **Unisci** quando è pronta e azioni di correzione quando qualcosa la blocca. Vedi [Revisione e unione](/it/documentazione/code-work#decision).

L’azione si applica alla riga su cui hai fatto clic, anche quando è aperto un altro progetto o elemento.

### Pannelli e navigazione mobile {#panels}

Un ticket si apre in un pannello di dettaglio, lasciando disponibile il tabellone sottostante. Una pagina o una [pull request](/it/documentazione/code-work#review-pull-requests) aperta da una menzione o da un collegamento si apre allo stesso modo, in un pannello laterale con **Espandi** per raggiungere la pagina intera. Numo si apre dal pulsante flottante in un pannello di conversazione condiviso. La posta in arrivo si apre come pannello a comparsa della navigazione, con notifiche e inviti. I vecchi collegamenti alle schermate dedicate della posta in arrivo e di Numo portano ai punti di accesso attuali; non indicano schermate separate ancora presenti.

Sul telefono, la barra in fondo allo schermo riunisce, da sinistra a destra, **Home**, la ricerca, la posta in arrivo, Numo e **Nuovo** (+). Un punto sulla posta in arrivo segnala una notifica non letta o un invito in attesa; un punto su **Home** segnala che mancano regole di assegnazione.

La barra laterale si trova a sinistra della pagina. Aprila con il pulsante del menu in alto a sinistra in ogni pagina, oppure scorri la pagina verso destra: la pagina si sposta di lato e la scopre. Scorri verso sinistra o tocca la pagina per chiuderla. Se una board o una tabella larga è già spostata verso destra, lo scorrimento la riporta prima all’inizio; parti dal bordo sinistro dello schermo per aprire direttamente la barra laterale.

La barra laterale ha un solo livello, senza righe per tornare indietro. Per primo compare un selettore di progetto, impostato sul progetto della pagina o sull’ultimo in cui hai creato un ticket, con le sezioni di quel progetto come riquadri (**Ticket**, **Obiettivi**, **Triage**, **Feedback**, **Pagine**, **Routine**) e, accanto al suo nome, un ingranaggio che apre le sue impostazioni. Scegliere un altro progetto cambia i riquadri, non la pagina. Seguono le altre destinazioni, e in fondo alla barra ci sono il tuo account (avatar e nome), la percentuale di utilizzo dell’IA quando è minddy a fornirti l’IA, e **Aiuto**. Crea un progetto con **Nuovo progetto** (+), accanto al campo di ricerca del selettore, o da **Nuovo** (+) nella barra in basso. Quando la pagina ha un proprio elenco, come gli obiettivi o le impostazioni, una seconda scheda in cima alla barra lo mostra, e la barra si apre su quella scheda; **Vai a** porta ovunque altrove. Una destinazione con un proprio elenco, come **Pagine** o **Triage**, lascia la barra aperta e la porta su quell’elenco, così scegli cosa mostra la pagina; qualsiasi altra destinazione la chiude. Quando in **Pagine** non è aperta nessuna pagina, **Mostra le pagine** apre la barra sull’elenco delle pagine.

Una barra di caricamento in alto indica che la navigazione è in corso, anche mentre vengono completati i salvataggi della pagina in sospeso. I pannelli usano la larghezza disponibile: chiudi il pannello attuale o torna indietro per rivedere l’elenco. Usa i pulsanti visibili quando una scorciatoia da tastiera non è disponibile.

### Schede desktop {#tabs}

L’app desktop aggiunge schede native e un selettore di server intorno all’applicazione. Una scheda permette di navigare nell’applicazione; non crea un altro account né cambia l’appartenenza al progetto. Nella pagina Agenti, la scheda prende il titolo della conversazione aperta. Una pull request che espandi a pagina intera, o una conversazione di codice aperta da un altro punto, compare nella prima scheda **Revisione del codice** o **Agenti** già presente, qualunque cosa mostri, e aprire una di queste pagine riporta a quella scheda; **Apri in una nuova scheda** gliene dà una propria. **Nuova scheda** (+), subito dopo le schede, apre una nuova scheda. Le schede che non entrano più nella barra passano nel menu **Altre schede**, subito prima; chiudine una con la croce della sua riga o con il tasto Canc sulla riga selezionata. Verifica l’istanza selezionata quando cambi server. Consulta la guida desktop per installazione, scorciatoie native e aggiornamenti; i permessi su pagine e ticket continuano ad applicarsi.

## Trovare lavoro e usare azioni da tastiera {#search-and-shortcuts}

Apri la palette dei comandi con **Cerca** nella colonna di icone oppure, su telefono, con il pulsante di ricerca della barra in fondo allo schermo. Cerca un titolo distintivo o un identificativo di ticket e scegli un risultato. I risultati sono limitati al lavoro accessibile al tuo account; conoscere un identificativo non concede accesso a un altro progetto. Il comando Documentazione apre il manuale pubblico nella lingua attuale. Su un'istanza self-hosted, questo comando e il menu Aiuto aprono il manuale ufficiale su `www.minddy.app` in una nuova scheda, come i link al manuale nelle impostazioni.

Prima di digitare, **Recenti** elenca gli ultimi cinque ticket, obiettivi, pagine, pull request e routine che hai aperto, dal più recente al meno recente, dalla palette o da qualsiasi altro punto di minddy. Ciò che è già sullo schermo non compare, quindi `Invio` ti riporta all’elemento precedente. Questo elenco resta nel tuo browser: un altro dispositivo ha il suo, e uscendo dall’account viene cancellato.

Ciò che digiti produce un unico elenco, con la corrispondenza migliore per prima, qualunque sia il tipo di ciascun risultato. Il nome di un progetto, di un’impostazione, di una pagina o di un obiettivo è seguito dal suo tipo a destra della riga. Una corrispondenza nel titolo conta di più, poi gli altri termini di ricerca come i sinonimi, poi il testo di una pagina. Tra risultati che corrispondono allo stesso modo, i comandi vengono per primi, e salgono il progetto in cui ti trovi, ciò che apri spesso e ciò che è cambiato di recente. Tutte le tue parole devono corrispondere, ma una può indicare il progetto o il tipo: `aurora impostazioni` trova le impostazioni del progetto Aurora. Funzionano anche le iniziali di un comando, come `nt` per **Nuovo ticket**, e i piccoli errori di battitura nelle parole di almeno quattro lettere vengono corretti.

Appena digiti, la palette trova anche routine, pull request, viste e notifiche della **Posta in arrivo**; non compaiono nell’elenco mostrato prima della digitazione, tranne le pull request e le routine in **Recenti**. Routine e pull request compaiono se il tuo piano le include, e le pull request coprono le 100 aggiornate più di recente nei tuoi repository collegati. Le viste coprono **I miei ticket** e il progetto in cui ti trovi. Scegliere una routine, una pull request o una vista la apre. Scegliere una notifica apre la **Posta in arrivo** sulla scheda che la elenca, **Non lette** o **Tutte**, scorre fino a essa e la evidenzia per un istante; resta non letta finché non la apri. I progetti che hai nascosto restano fuori da questi risultati.

Anche ciò che colleghi si sceglie nella palette. Aggiungere una relazione, collegare un ticket a una pull request o una pull request a un ticket e allegare una pagina come risorsa la aprono solo sugli elementi che puoi scegliere, e il suo campo di ricerca indica cosa stai scegliendo. Per una relazione, scegli prima il tipo nel menu; la palette mostra poi i ticket e gli obiettivi che possono riceverla. Scegliere un elemento lo collega; Esc chiude la palette senza collegare nulla.

Premi Command+K su macOS o Ctrl+K su Windows/Linux per aprire la palette dei comandi; Command/Ctrl+P è una scorciatoia alternativa dell’applicazione. Fuori dal testo modificabile, ? apre la guida delle scorciatoie e C la creazione di ticket. Su una scheda di ticket sotto il puntatore o nei suoi controlli di dettaglio supportati, S apre lo stato, P la priorità, E l’impegno, A l’assegnatario, L le categorie, D la scadenza e O l’obiettivo. R aggiunge una relazione dagli stessi punti, nella pagina di un obiettivo e nel modulo di nuovo ticket: scegli il tipo di relazione, poi l’altro ticket o obiettivo. Se la scheda fa parte di una selezione, questi tasti modificano tutti i ticket selezionati; assegnatario, obiettivo, categorie e relazioni valgono solo per i ticket selezionati del progetto di quella scheda. Su una scheda sotto il puntatore, Maiusc+P passa il prompt di implementazione del ticket alla prima app di agente collegata all’MCP di minddy, o lo copia se non ne è collegata nessuna, e Maiusc+A avvia subito l’[agente di codice](/docs/code-agent) di minddy sul ticket: su questo computer quando può eseguire l’agente, altrimenti sul primo dei tuoi computer online. Quando nessuno dei tuoi computer può eseguirlo, un messaggio lo segnala. Nella pagina di una pull request, gli stessi due tasti passano la sua correzione se qualcosa la blocca, altrimenti la sua revisione. Su una scheda sotto il puntatore, Maiusc+@ apre l’assistente in modalità **Code** su quel ticket, con il campo del messaggio vuoto e pronto per scrivere; se la tua tastiera richiede già Maiusc o Opzione per digitare @, premi Opzione+Maiusc+2 su macOS o Alt+Maiusc+2 su Windows/Linux. Con più ticket selezionati, Maiusc+A e Maiusc+@ li comprendono tutti. Maiusc+C porta a un campo del commento pronto per scrivere, con la conversazione scorsa fino all’ultimo messaggio: quello di una scheda di ticket sotto il puntatore o di una riga sotto il puntatore nell’elenco di obiettivi, feedback, pull request, pagine o triage, oppure, se non c’è nulla sotto il puntatore, quello del ticket, dell’obiettivo, del feedback, della pull request o della pagina sullo schermo. Una pagina apre per questo il suo pannello **Attività**. Maiusc+C agisce solo su quell’elemento, anche se la scheda fa parte di una selezione. Nella pagina di un obiettivo e nel modulo di nuovo obiettivo, S apre il suo stato, A il responsabile, D la data limite e C il colore; lì, C non crea un ticket. Queste azioni con un solo tasto non intercettano la scrittura in campi, aree di testo o editor di contenuti. Command/Ctrl+Maiusc+K, per il taccuino delle attività, funziona mentre scrivi; anche Command/Ctrl+Maiusc con una freccia, che cambia scheda o opzione della barra laterale, tranne in una pagina, nel taccuino delle attività o in una descrizione, dove seleziona il testo. Le sequenze di navigazione come G e poi H (Home) o G e poi I (Posta in arrivo) usano due tasti successivi. G e poi W porta a Pagine solo nel contesto di un progetto. G e poi A apre il pannello di Numo, G e poi J apre l’agente di codice, cioè l’assistente in modalità **Code**, e G e poi C apre la [pagina Agenti](/docs/code-agent#agents-page); la palette dei comandi lo elenca come **Agente di codice** nell’app desktop o appena hai un progetto in cui puoi scrivere. Nel pannello di Numo ingrandito, una rapida raffica di tasti viene invece scritta nel campo di Numo (nella pagina Agenti, nel campo del messaggio della conversazione), e un singolo tasto esegue la sua scorciatoia dopo una breve pausa ([scrivere a Numo](/docs/numo#work-with-numo)).

Per raggiungere un’impostazione, digitane il nome nella palette dei comandi o nel campo di filtro in cima alla barra laterale delle impostazioni. Entrambi trovano ogni riquadro di impostazioni e le singole impostazioni, come la lingua, il tema, ogni palette, la trasparenza e i due interruttori di **Avviare un ticket**. Scegliendo un risultato si apre la scheda di impostazioni giusta, la pagina scorre fino al riquadro o alla riga e lo evidenzia. Comando+T su macOS o Ctrl+T su Windows/Linux apre la palette della nuova scheda; un’impostazione scelta lì si apre in una nuova scheda dell’app. Dentro un progetto offre anche **Nuova pagina**, che crea una pagina in quel progetto e la apre in una nuova scheda. Le parole chiave in inglese e in francese funzionano qualunque sia la lingua dell’interfaccia.

Comando+F su macOS o Ctrl+F su Windows/Linux cerca nella pagina o nel taccuino delle attività sullo schermo con la [barra di ricerca e sostituzione](/it/documentazione/pages#find-and-replace) di minddy. Nelle altre schermate, e quando un’altra finestra di dialogo è aperta sopra la pagina, apre la ricerca del browser.

Usa la guida delle scorciatoie per esaminare i comandi disponibili sulla tua piattaforma. Aprila con `?`, dalla palette dei comandi o con **Scorciatoie da tastiera** nel menu **Aiuto** in fondo alla colonna di icone. minddy distingue scorciatoie dell’applicazione, azioni sulle proprietà dei ticket e scorciatoie native per schede o finestre desktop. Controlla dove si trova il focus prima di usare un comando: scrivere dentro un editor e agire sul ticket circostante sono contesti diversi.

![Risultati della ricerca dell’identificativo di un ticket dimostrativo.](/documentation/it/work-search.webp)

### Ordine dei ticket nella ricerca {#issue-search-order}

Nella palette dei comandi, anche quando si apre per scegliere il ticket di una relazione, di un duplicato, di una pull request o di un feedback, i ticket sono ordinati in base a quanto corrispondono a ciò che digiti. Il loro stato decide tra corrispondenze simili: **In corso** e **In revisione** fanno salire leggermente un ticket, mentre **Triage**, **Completato**, **Annullato** e **Duplicato** lo fanno scendere, quindi un ticket simile supera uno aperto solo quando corrisponde nettamente meglio. Prima della digitazione, i ticket sono elencati per stato, come indicato sotto.

Le menzioni `@`, il menu **Aggiungi contesto** → **Ticket** di Numo e la ricerca usata da Numo e dagli agenti MCP elencano prima i ticket **In corso** e **In revisione**, poi quelli in **Backlog** e **Da fare**. I ticket in **Triage**, **Completato**, **Annullato** e **Duplicato** vengono sempre per ultimi e restano selezionabili. In ogni gruppo, la corrispondenza di testo migliore viene per prima.

Ovunque, un identificativo digitato per intero, come `MIN-42`, mette quel ticket in cima, qualunque sia il suo stato.

### Cercare i ticket per significato {#search-by-meaning}

Quando una ricerca descrive il lavoro invece di nominarlo, la ricerca dei ticket trova anche ticket di significato vicino, anche se usano altre parole. Per esempio, «l’accesso non riesce dopo il ripristino della password» può trovare un ticket intitolato «Sessione persa al cambio della password». Vale per la palette dei comandi, le menzioni `@` nelle descrizioni, nelle pagine, nei commenti e nel compositore di Numo, i selettori delle relazioni, **Segna come duplicato…** nel triage, **Collega un ticket** su una pull request, il menu **Aggiungi contesto** → **Ticket** di Numo e **Collega a un ticket esistente** sui feedback.

Le corrispondenze testuali e gli identificativi esatti vengono sempre per primi e mantengono il loro ordine. Poco dopo che hai smesso di scrivere, al massimo cinque ticket trovati per significato si aggiungono dopo di essi sotto **Correlati per significato**. Finché non arrivano, una riga **Ricerca per significato…** indica che la ricerca è ancora in corso (nella palette dei comandi, solo quando nessun risultato testuale corrisponde). Se non ne trova nessuno, indica **Nessun ticket correlato per significato**; un menu `@` senza corrispondenze testuali si chiude invece. Un ticket già mostrato non viene ripetuto e la riga evidenziata non si sposta. Ogni selettore mantiene le proprie regole, quindi compaiono solo ticket che poteva già proporre: un selettore delle relazioni, per esempio, continua a proporre solo ticket dello stesso progetto non ancora collegati. La palette dei comandi cerca nei progetti che puoi leggere, fino ai 25 aggiornati più di recente; le sue azioni di selezione multipla non usano la ricerca per significato.

La ricerca per significato ha questi limiti:

- La ricerca deve contenere almeno due parole, o una parola di almeno sei lettere. Gli identificativi come `MIN-42`, `#42` o `42`, e le ricerche molto brevi, usano solo la ricerca testuale.
- Si basa sull’indice che Smart Fill costruisce dal titolo e dalla descrizione dei ticket. Un ticket non ancora indicizzato, o il cui autore ha disattivato [**Indicizza i ticket**](/docs/issues#smart-fill-preferences), viene trovato solo tramite le sue parole. I ticket nel cestino non compaiono mai.
- Se hai disattivato **Indicizza i ticket** in **Impostazioni account** → **Smart Fill** → **Indicizzazione dei ticket**, le tue ricerche confrontano solo le parole. Lo stesso accade quando il tuo budget IA è esaurito o quando il provider non risponde entro pochi secondi. I risultati testuali restano e non viene mostrato alcun errore.
- Una ricerca `@` il cui testo corrisponde già a una persona, un progetto o una pagina non viene cercata per significato. In un progetto con più di 3.000 ticket indicizzati, vengono confrontati solo i 3.000 indicizzati più di recente; gli altri si trovano tramite le loro parole.

Ogni nuova ricerca usa una chiamata IA, conteggiata nella tua quota **Automazioni** e mostrata nella cronologia di utilizzo come **Ricerca dei ticket**. Una ricerca ripetuta entro circa 15 minuti di norma non viene addebitata di nuovo.

### Muoversi con la tastiera {#keyboard-navigation}

Il primo Tab su una pagina mostra **Vai al contenuto**: premi Invio per saltare la barra laterale e arrivare alla pagina. Mentre ti sposti con Tab, il controllo attivo ha un contorno nel colore di accento, che scompare quando fai clic. Su una bacheca, Tab raggiunge ogni scheda di ticket: Invio apre il ticket, e le azioni a un tasto descritte sopra (S, P, E…) agiscono sulla scheda attiva come su una scheda sotto il puntatore.

### Usare un controllo visibile equivalente {#shortcut-alternatives}

I campi dei ticket hanno selettori di proprietà visibili oltre alle azioni da tastiera. Usali sul telefono o quando browser o sistema operativo intercettano una scorciatoia. Chiudi un pannello sovrapposto o riporta il focus sulla superficie prevista prima di provare un’altra azione.

La ricerca può trovare un ticket assente dalla vista filtrata attuale. Se manca un risultato, conferma progetto, account e istanza, poi usa una ricerca più distintiva. Non creare un duplicato solo perché il tabellone attuale nasconde l’attività. La documentazione pubblica ha una propria ricerca testuale localizzata, indipendente da Numo e dalla configurazione dei fornitori.
