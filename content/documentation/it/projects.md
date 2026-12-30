---
{
  "id": "projects",
  "locale": "it",
  "title": "Progetti e membri",
  "shareHighlights": [
    {
      "text": "Progetti",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "membri",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Configura un progetto minddy, invita i collaboratori, scegli che cosa possono fare proprietario, membri e lettori e trasferisci la proprietà.",
  "topic": "Primi passi",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 40,
  "sourceRevision": 39,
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
      "desktop",
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 40,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/it.json); agent:claude-code (UI refinements branch: it text updated from en revision 32 with the same changes; facts as reviewed in en: #project-removal adds **Leave project** in the sidebar's project menu checked against components/project-context-actions.tsx and components/project-context-actions.test.tsx; #project-members and #invite-link add the card on the sign-in screen with the project's icon, the inviter and address for an email invitation, and **You're invited to join {project}** for an invite link opened signed out, checked against components/auth/auth-entry.tsx, app/(auth)/login/page.tsx, app/(auth)/signup/page.tsx, lib/server/invitation-token.ts, lib/server/invite-link.ts, proxy.ts and messages/en.json; rest of the article unchanged; no figure recaptured, none shows the sign-in screen or the sidebar menu; quoted labels taken from messages/it.json); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/it.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/it.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/it.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (it MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 32, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1105 passages translated from en with catalog UI labels from messages/it.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (it MIN-1089 follow-up sentences, translated from the English revision 28 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1089 Share panel section and opening sentence, translated from the English revision 27 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (it MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 Shared items section, visitor row and guest-limit sentence, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: it changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (it sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Configurare un progetto",
    "Invitare persone a un progetto"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/it/project-general.webp",
      "alt": "Intestazione del progetto con l’icona e il suo badge di modifica, il nome, la chiave e le cifre Ticket, Membri, Obiettivi, Categorie e Creato.",
      "caption": "Seleziona l’icona, il nome o la chiave per cambiarli sul posto; spostare il progetto nel cestino resta un’azione separata, più in basso.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/it/project-members.webp",
      "alt": "Scheda «Invita persone», poi la scheda «Link di invito» con «Entra come Membro» e il pulsante «Copia link», sopra la scheda Membri, che elenca tre membri dimostrativi con il proprietario indicato.",
      "caption": "Invita via email o condividi il link di invito, e identifica il proprietario prima di rimuovere l’accesso di un membro.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        584
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/it/project-statistics.webp",
      "alt": "Sezioni Ritmo, Situazione attuale e Collaboratori di un progetto con circa mille ticket: barre settimanali dei ticket creati e completati, una barra degli stati, indicatori di salute e una barra degli stati per persona.",
      "caption": "Lo slancio confronta le ultime quattro settimane con le quattro precedenti; i ticket in ritardo e fermi segnalano il lavoro da guardare.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/it/project-issue-graph.webp",
      "alt": "Grafo dei ticket aperti raccolti in bolle colorate per obiettivo attorno ad ancore quadrate, con frecce grigie dal ticket padre al sottoticket, frecce rosse di blocco, collegamenti Correlati tratteggiati, linee grigie tra obiettivi, la legenda, l’interruttore Includi ticket e obiettivi chiusi e il pulsante Ingrandisci il grafo in alto a destra.",
      "caption": "Passa il cursore su un punto per leggere il suo ticket ed evidenziarne i collegamenti; selezionalo per aprire il ticket nel pannello laterale.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

Un progetto raccoglie ticket, obiettivi, pagine e le persone che ci lavorano. Il suo unico proprietario gestisce le impostazioni amministrative e i ruoli. I membri lavorano sui contenuti e invitano persone, e i lettori li seguono; entrambi possono lasciare il progetto. Usa le sezioni seguenti per configurare il progetto, scegliere chi può fare cosa, trasferire la proprietà o risolvere un problema di invito.

## Configurare un progetto {#project-settings}

Apri il progetto e poi le sue impostazioni. Le impostazioni del progetto appartengono al proprietario. I membri e i lettori, qualunque sia il loro ruolo, vedono solo quattro schede: **Generale**, dove consultano l’identità e le statistiche del progetto, lo nascondono per sé o lo lasciano, **Membri**, che elenca le persone del progetto, e **Codice**, dove scelgono [la cartella del progetto sui propri computer](/docs/code-agent#code-agent-setup). La quarta, **Segreti**, contiene [le password, i token e i file del progetto](/docs/secrets): chi non vi ha accesso vede solo a chi chiederlo.

La scheda **Generale** si apre con l’identità del progetto: la sua icona, il nome e la chiave, poi cinque cifre: **Ticket**, **Membri**, **Obiettivi**, **Categorie** e **Creato**. Come proprietario, modifichi icona, nome e chiave dove sono mostrati; non c’è più un pulsante Salva. Seleziona l’icona e scegli **Nuova sfera** (proposto solo finché nessuna immagine copre l’orbe), **Carica un'immagine**, **Importa da un sito…**, che chiede l’indirizzo del sito e ne importa l’icona quando scegli **Importa**, oppure, se è impostata un’immagine, **Rimuovi l’immagine**, che chiede prima conferma perché l’immagine viene eliminata. Seleziona il nome o la chiave per modificarli: su un computer diventano un campo in cui Invio o l’uscita dal campo salva ed Esc annulla; su un telefono si apre un pannello con **Salva**. Il nome non può essere vuoto. La chiave viene convertita in maiuscolo e deve avere da 2 a 5 lettere (A–Z); altrimenti compare un errore e la chiave non viene salvata. Dopo averla cambiata, controlla gli identificativi risultanti. L’icona distingue il progetto solo nella navigazione; non cambia l’appartenenza al progetto. Membri e lettori vedono la stessa intestazione senza questi controlli.

Sotto l’intestazione compaiono le statistiche del progetto, calcolate sui suoi dati e visibili a tutte le persone del progetto. **Ritmo** confronta i ticket completati nelle ultime quattro settimane con le quattro settimane precedenti, indica se il backlog è cresciuto o diminuito in quel periodo e mostra il tempo mediano di consegna dalla creazione a **Completato** negli ultimi 90 giorni; il suo grafico mostra i ticket creati e completati ogni settimana nell’arco di dodici settimane. **Situazione attuale** suddivide tutti i ticket per stato e conta i ticket aperti in ritardo, non assegnati o fermi, cioè in corso o in revisione senza modifiche da 14 giorni. Quando ai ticket del progetto sono collegate delle pull request, **Pull request** mostra quante sono state unite, il tempo mediano per unire, la quota di ticket completati consegnati tramite una pull request unita e le unioni per settimana. **Collaboratori** elenca chi ha completato più ticket negli ultimi 90 giorni e suddivide i ticket di ogni persona per stato: quelli aperti come sono adesso, quelli chiusi in quei 90 giorni. **Grafo dei ticket** disegna i ticket aperti collegati da una relazione o da un ticket padre, colorati in base allo stato, con frecce dal ticket padre al sottoticket e dal ticket che blocca a quello bloccato. I ticket si raccolgono in una bolla colorata per obiettivo, attorno a un quadrato che rappresenta l’obiettivo e porta le sue relazioni; una linea grigia tra due obiettivi riassume i collegamenti tra i loro ticket, che compaiono passando il cursore su uno di essi. Se i ticket sono molti, restano quelli più collegati di ogni obiettivo e la bolla indica quanti sono nascosti. Seleziona un ticket per aprirlo nel pannello laterale, o il quadrato di un obiettivo per aprire l’obiettivo; **Includi ticket e obiettivi chiusi** aggiunge il lavoro completato. **Ingrandisci il grafo**, in alto a destra del grafo, lo apre a schermo intero e disegna più ticket quando la scheda ne nasconde: usa la rotellina, un pizzico o i pulsanti per lo zoom, e trascina per spostarti. Passa il puntatore su un ticket per vederne la scheda completa e gli identificativi dei ticket collegati, o sul quadrato di un obiettivo per vederne la scheda. I ticket annullati e i duplicati non contano mai come completati. Passa il cursore su una barra o mettila a fuoco per leggerne i valori esatti. Numo e i client minddy MCP leggono gli stessi numeri, insieme ai ticket in ritardo e fermi stessi.

![Sezioni Ritmo, Situazione attuale e Collaboratori di un progetto con circa mille ticket: barre settimanali dei ticket creati e completati, una barra degli stati, indicatori di salute e una barra degli stati per persona.](/documentation/it/project-statistics.webp)

![Grafo dei ticket aperti raccolti in bolle colorate per obiettivo attorno ad ancore quadrate, con frecce grigie dal ticket padre al sottoticket, frecce rosse di blocco, collegamenti Correlati tratteggiati, linee grigie tra obiettivi, la legenda, l’interruttore Includi ticket e obiettivi chiusi e il pulsante Ingrandisci il grafo in alto a destra.](/documentation/it/project-issue-graph.webp)

Le altre schede sono **Categorie**, **Membri**, **Ricorrenze**, **Smart Fill**, **Feedback**, **Git**, **Importa**, **Integrazioni** ed **Condivisione**; tranne **Membri**, le vede solo il proprietario. Segui la guida dell’attività corrispondente prima di abilitare un fornitore o lavoro automatico. Le preferenze dell’account, come la lingua dell’interfaccia, sono separate dalla configurazione del progetto.

In **Categorie**, il proprietario gestisce le categorie che classificano i ticket. Scegli **Nuova categoria** sulla riga del titolo della scheda: in cima all’elenco compare una riga con un punto colorato e un campo per il nome. Premi Invio o scegli **Aggiungi** per creare la categoria; Esc chiude la riga senza crearla. Seleziona il punto colorato di una categoria per aprire l’elenco dei colori, dove puoi digitare il nome di un colore per trovarlo; il colore scelto si applica subito (su un telefono l’elenco si apre in un pannello), oppure seleziona il nome per rinominarla sul posto. Il pulsante di eliminazione chiede conferma, poi rimuove la categoria da tutti i ticket. Quando il progetto ha almeno due categorie, ogni riga mostra una maniglia a sinistra: trascinala per spostare la categoria in su o in giù. Da tastiera, porta il focus sulla maniglia, premi Spazio, sposta la categoria con le frecce Su e Giù e premi di nuovo Spazio per rilasciarla; Esc annulla. Questo ordine è quello mostrato da tutti i menu e i filtri delle categorie, per tutto il progetto. Anche Numo e i client MCP di minddy possono leggerlo e modificarlo, per esempio quando chiedi a Numo di mettere una categoria per prima.


![Intestazione del progetto con l’icona e il suo badge di modifica, il nome, la chiave e le cifre Ticket, Membri, Obiettivi, Categorie e Creato.](/documentation/it/project-general.webp)

### Orientare Smart Fill {#ai-instructions}

La scheda **Smart Fill** ha due parti, che solo il proprietario vede e modifica. **Assegnazione** lascia scegliere a Smart Fill chi si occupa di un ticket, in base a una regola che scrivi per ogni membro ([come sceglie](/docs/issues#create-an-issue)). **Istruzioni per l'IA** contiene ciò che Smart Fill segue in questo progetto, chiunque crei il ticket e in qualunque modo: dal modulo, con Numo, con un’integrazione o con un client MCP.

**Lingua di lavoro** stabilisce la lingua in cui Smart Fill scrive i titoli dei ticket e i nomi degli obiettivi, qualunque sia la lingua della descrizione. Anche il feedback viene tradotto in questa lingua quando il progetto non ha una lingua del team. **Automatica**, il valore predefinito, lascia ogni titolo nella lingua della sua descrizione.

Le istruzioni sono facoltative: Smart Fill funziona senza. Aggiungine una quando il tuo team, o uno dei suoi membri, lavora in un modo che l’IA deve seguire. Scegli **Nuova istruzione**, poi l’argomento: **Titoli dei ticket**, **Priorità, impegno e categorie**, **Obiettivi** o **Assegnazione**. Scrivila con parole semplici, in 500 caratteri al massimo, per esempio «tutto ciò che riguarda i pagamenti ha almeno priorità alta», poi scegli **Salva**. Ognuno dei quattro argomenti accoglie un’istruzione; la croce sulla sua riga la rimuove al successivo **Salva**. L’istruzione **Assegnazione** si aggiunge alle regole per membro della parte precedente e non le sostituisce; con essa, Smart Fill sceglie tra più membri anche quando nessuno ha una regola. Un’istruzione orienta una scelta tra le categorie, gli obiettivi e i membri che esistono già nel progetto. Non può aggiungerne e non toglie alcun limite di utilizzo. Puoi anche chiedere a Numo di impostare la lingua o un’istruzione ([guida di Numo](/docs/numo#project-instructions)).
### Istruzioni suggerite {#ai-instruction-suggestions}

Una volta alla settimana, minddy conta i valori impostati da Smart Fill che qualcuno ha modificato a mano entro sette giorni. Quando la stessa proprietà è stata corretta in almeno cinque ticket di un progetto in trenta giorni, minddy cerca che cosa hanno in comune queste correzioni e, se trova uno schema, suggerisce un’istruzione al proprietario. Le modifiche fatte da Numo, da un’integrazione, da un client MCP, da una routine o dalla sincronizzazione di un repository non vengono contate.

Il suggerimento compare in cima a **Istruzioni per l'IA** nella scheda **Smart Fill**, con l’istruzione in un campo che puoi modificare. **Aggiungi istruzione** salva quel testo come istruzione del suo campo; contiene già ciò che il campo diceva prima. **Ignora** mette da parte il suggerimento. Nulla cambia finché non scegli una delle due opzioni. Dopo un suggerimento, minddy non ne fa un altro per lo stesso campo per trenta giorni, e un progetto ha un solo suggerimento alla volta. La stesura di un suggerimento usa l’IA e conta nella quota **Automazioni** del proprietario; viene saltata finché quel budget è esaurito.

### Seguire i link condivisi del progetto {#shared-items}

La scheda **Condivisione** riunisce ciò che il progetto mostra all’esterno; la vede solo il proprietario. **Bacheca di collaborazione** viene per prima. Il suo interruttore attiva un indirizzo pubblico per i [feedback](/docs/feedback#publish-a-feedback-board) e per i link che vi sono inseriti; il riquadro indica poi l’**URL pubblico**, la riga **Scheda Feedback** e il colore d’accento. Accanto all’indirizzo, **Copia link** lo copia, e **Apri** si trova nel menu accanto al pulsante. **Ordine delle schede** mostra le schede della bacheca quando sono più di una: trascina una scheda per spostarla. La riga **Scheda Feedback** indica se la bacheca include i feedback. **Impostazioni dei feedback** apre la scheda in cui il proprietario li attiva o li disattiva e imposta l’[identità dei visitatori](/docs/feedback#publish-a-feedback-board).

**Elementi condivisi** elenca ogni pagina, database e vista del progetto che ha un link. Quando la bacheca è attiva, l’interruttore **Sulla bacheca** di una riga inserisce quel link nella bacheca o lo toglie ([ciò che vedono poi i visitatori](/docs/feedback#feedback-pages-and-views)). Ogni riga indica l’elemento, il suo tipo, la sua protezione (**Password** o **Chiunque abbia il link**) e il suo accesso (**Può leggere**, **Può commentare** o **Può modificare**). **Statistiche** mostra sotto la riga i numeri del link negli ultimi 30 giorni: **Visite**, **Visitatori** e **Ultima visita**, oltre a **Commenti** e **Ospiti** se il link permette di commentare o modificare, e **Modifiche** se permette di modificare. Fai di nuovo clic per nasconderli. Un link che nessuno ha ancora aperto mostra **Nessuna visita** come ultima visita. Su un computer, una piccola linea mostra le visite al giorno non appena il link ne ha. La vista personale di un altro membro non compare qui.

Il nome di un elemento lo apre nel progetto. Il menu **Altre azioni** contiene **Apri**, **Copia link**, **Modifica** e, sotto un separatore, **Disattiva link**. Per una pagina o un database, **Modifica** apre le impostazioni del link, con i suoi ospiti, senza uscire dalle impostazioni del progetto; la riga di una vista non ha **Modifica**. **Disattiva link** chiede conferma, poi ferma subito il link: i suoi ospiti perdono l’accesso, e condividendo di nuovo l’elemento viene creato un nuovo link. Un link disattivato resta nell’elenco con i suoi numeri, in grigio e contrassegnato come **Disattivato**; il suo menu contiene solo **Apri**. Le visite sono contate per giorno, e non viene salvato alcun indirizzo IP né browser. Vedi [che cosa espone una pubblicazione](/docs/permissions-and-public-links#publication).

### Nascondere un progetto per te {#hide-project}

Nascondi un progetto che non segui più ogni giorno per toglierlo dalla tua barra laterale e dalla tua home senza lasciarlo. Nelle impostazioni generali del progetto, scegli **Nascondi** nella **Zona critica**, oppure fai clic con il tasto destro sul progetto nella barra laterale e scegli **Nascondi progetto**, poi conferma. In entrambi i casi una finestra che nomina il progetto chiede prima conferma, perché esce dalla tua navigazione; mostrarlo di nuovo non richiede conferma. Chiunque faccia parte del progetto può nasconderlo, compresi il proprietario e i lettori.

Nascondere cambia solo la tua navigazione. Fuori dal progetto stesso, minddy non propone più il progetto né i suoi ticket, obiettivi e pagine ovunque tu scelga qualcosa: la palette dei comandi, i suggerimenti di menzione dopo @, il contesto di Numo e la scelta del progetto quando crei un ticket, un obiettivo o una routine. Le menzioni e i link già scritti mantengono il loro nome e si aprono ancora. Anche Numo lo lascia fuori: a meno che tu non gli chieda di quel progetto o apra Numo dall’interno del progetto, Numo non nomina il progetto né nulla di ciò che contiene, né nelle risposte, né nel diario, né nel lavoro in background. I suoi ticket escono anche dalla bacheca **I miei ticket** e dai suoi filtri, dall’esportazione CSV di tutti i tuoi progetti e dal riempimento automatico del tuo ciclo; se scegli esplicitamente il progetto nell’esportazione, viene ancora incluso. La preferenza è salvata nel tuo account, quindi resta dopo un nuovo accesso e sugli altri tuoi dispositivi. Mantieni il tuo accesso e puoi ancora aprire e modificare il progetto da un link diretto o dalla scheda **Progetti nascosti** delle **Impostazioni account**. Gli altri membri continuano a vedere il progetto, e le sue routine, integrazioni e notifiche continuano a funzionare. Aprire un progetto nascosto non lo riporta nella tua barra laterale.

Per ritrovarlo, scegli **Mostra** in **Progetti nascosti** o nelle impostazioni generali del progetto, oppure scegli **Mostra progetto** dal suo menu nella barra laterale. Se la modifica non può essere salvata, compare un errore e il progetto torna allo stato precedente; riprova. A differenza di lasciare il progetto o spostarlo nel cestino, nasconderlo non rimuove mai accesso o contenuti.

### Lasciare ed eliminare {#project-removal}

Un membro o un lettore può scegliere **Lascia** nella zona critica, o fare clic destro sul progetto nella barra laterale e scegliere **Lascia il progetto**, per rimuovere il proprio accesso; prima una finestra che nomina il progetto chiede conferma. Chiedi a qualcuno del progetto un nuovo invito se ti servirà di nuovo. Lasciare un progetto non lo elimina per tutti. Il proprietario non può lasciare il progetto: prima [trasferisci la proprietà](#transfer-ownership) a un membro.

Rimuovere il progetto è un’azione del proprietario: nella zona critica scegli **Sposta nel cestino** accanto a **Sposta il progetto nel cestino**. La conferma nomina il progetto e indica che i suoi ticket, obiettivi e feedback vanno con esso; il progetto resta ripristinabile dal [cestino](/it/documentazione/trash-and-recovery) per 30 giorni e la sua chiave si libera subito. Leggi la conferma prima di usarla, soprattutto se il progetto contiene ticket, pagine, file o integrazioni. Se un normale salvataggio fallisce, conserva i valori desiderati, leggi l’errore e aggiorna il progetto prima di riprovare. Evita di inviare più volte un’azione distruttiva quando il suo primo risultato è incerto.

Il proprietario può anche fare clic con il tasto destro sul progetto nella barra laterale e scegliere **Sposta nel cestino**. Compare la stessa conferma e viene interessato solo il progetto su cui hai fatto clic.

## Invitare persone a un progetto {#project-members}

Il proprietario e i membri invitano persone in **Impostazioni del progetto** → **Membri**, oppure dal pulsante **Condividi** nell’intestazione di qualsiasi schermata del progetto ([pannello Condividi](#share-panel)); i lettori non possono invitare. Nel riquadro **Invita persone**, cerca un nome o inserisci l’email che la persona usa su questa istanza. Mentre scrivi, **Dai tuoi progetti** propone le persone che sono già entrate in uno dei tuoi altri progetti, come proprietario, membro o lettore, con un’email verificata; chi è stato solo invitato non viene mai proposto, così come i membri attuali e gli inviti in attesa. Compaiono in un menu sotto il campo: scegli una persona, oppure spostati con le frecce su e giù e premi Invio, per inserirla nel campo con il suo avatar e il suo nome. Chiunque altro viene invitato per email. Per invitare più persone in una volta, inserisci i loro indirizzi separati da virgole: ognuna riceve il proprio invito, e un indirizzo rifiutato resta nel campo. Poi scegli il suo ruolo e **Invita**. Una persona scelta dai tuoi progetti viene invitata tramite il suo account: minddy verifica di nuovo che sia entrata in uno dei tuoi progetti e altrimenti rifiuta con «Questa persona non fa parte dei tuoi progetti.» L’invito compare nel riquadro **Inviti in attesa** finché non viene accettato; i membri attuali sono elencati nel riquadro **Membri**, il cui titolo ne indica il numero. Nella tua riga si legge **Tu**. Scegli **Membro** per chi lavora sul progetto, oppure **Lettore** per chi si limita a seguirlo. Per un lettore, attiva **Può commentare** se deve partecipare alle discussioni. Anche un membro invita come **Membro** o **Lettore**, e l’invito conta nel limite del piano del proprietario come qualsiasi altro. Finché l’invito è in attesa, il proprietario può cambiarne il ruolo e l’opzione di commento. Ogni riga in attesa mostra quando l’invito è stato inviato e quando scade, 30 giorni dopo. **Invia di nuovo l'invito** lo rimanda per email e sposta la scadenza a 30 giorni da adesso; il proprietario può inviare di nuovo o annullare qualsiasi invito, un membro solo quelli che ha inviato. Su un’istanza senza email dell’applicazione non parte nessuna email: la scheda **Invita persone** lo dice, chi ha un account trova l’invito nella **Posta in arrivo**, gli altri hanno bisogno del [link di invito](#invite-link), e **Prolunga l'invito** prende il posto di **Invia di nuovo l'invito** per spostare la scadenza. La stessa email su un’altra istanza non dà accesso qui.

La persona invitata riceve un’email il cui link apre minddy. Se non ha effettuato l’accesso, arriva alla schermata di accesso, dove una scheda mostra l’icona del progetto, chi l’ha invitata e l’indirizzo con cui accedere. Senza un account, si registra con l’indirizzo invitato e lo conferma. Con l’accesso effettuato con quell’indirizzo, la pagina mostra il nome del progetto con un pulsante **Unisciti**, che accetta l’invito e apre il progetto. Se ha effettuato l’accesso con un altro indirizzo, la pagina indica a quale indirizzo è destinato l’invito e propone di uscire. Può anche rispondere dalla posta in arrivo, o dalla riga in cima alla **Home**: **Unisciti** apre il progetto, **Rifiuta** respinge l’invito. Chi ha inviato l’invito riceve una notifica nella posta in arrivo quando viene accettato o rifiutato. Il dialogo di ingresso iniziale aiuta a condividere la tua email con qualcuno del progetto; non permette di entrare in progetti senza invito.

Alla prima visita, chi si è unito trova una scheda di benvenuto sulla bacheca del progetto, per 14 giorni dopo l’ingresso. Indica chi l’ha invitato quando c’è qualcuno da nominare, dice cosa permette il suo ruolo e offre **Leggi le pagine** e **Chiedi a Numo da dove iniziare**. Chiudila con la sua crocetta: non ricompare.

Un invito in attesa è registrato, il che non garantisce che la sua email sia stata recapitata.

### Invitare con un link {#invite-link}

La sezione **Link di invito** si trova tra il modulo di invito e l’elenco dei membri, per il proprietario e i membri. Copia il link e invialo con qualsiasi mezzo: chiunque lo apra e acceda può unirsi al progetto. Vede **Unisciti a {project}** con il ruolo che otterrà, e sceglie se unirsi; non succede nulla prima di quella scelta. Se ha ancora un invito via email in attesa, si unisce con il ruolo dei due che dà più accesso, e chi ha inviato l’invito viene avvisato che è stato accettato. Chi non ha effettuato l’accesso arriva alla schermata di accesso, dove una scheda mostra l’icona del progetto e **Hai un invito per unirti a {project}**. Chi non ha un account si registra prima, e il link resta in attesa durante la conferma dell’email. Unirsi tramite il link conta nel limite di ospiti del proprietario; quando il limite è raggiunto, la pagina indica che il progetto è al completo invece di farlo entrare.

**Entra come** imposta il ruolo che il link assegna, **Membro** per impostazione predefinita oppure **Lettore**; per un lettore, **Può commentare** decide se può commentare. La modifica vale per le prossime persone che si uniscono, non per chi è già nel progetto. Il link non scade. Se arriva alle persone sbagliate, apri il menu accanto al link e scegli **Reimposta link**: dopo una conferma, il vecchio link smette di funzionare e uno nuovo lo sostituisce subito. Chi si è già unito resta nel progetto.


![Scheda «Invita persone» sopra la scheda Membri, che elenca tre membri dimostrativi con il proprietario indicato.](/documentation/it/project-members.webp)

### Invitare e gestire i membri da qualsiasi schermata del progetto {#share-panel}

La prima volta che una persona che può invitare apre un progetto in cui è ancora da sola, un breve tutorial indica il pulsante **Condividi**. Ogni schermata di un progetto ha un pulsante **Condividi** nell’intestazione: la bacheca, il triage, un obiettivo, una pagina o un database, una richiesta di feedback. È un pulsante a icona, chiamato **Condividi** nel suo tooltip, posto subito prima del menu della schermata quando ce n’è uno. Le schermate che riguardano più progetti, come **Home**, **I miei ticket** o **Posta in arrivo**, non lo hanno. **Condividi** apre un pannello laterale il cui titolo è **Condividi** seguito dal progetto; su un telefono il pannello sale dal basso dello schermo. Contiene la stessa gestione dei membri di **Impostazioni del progetto** → **Membri**. Come proprietario o membro, vi trovi **Invita nel progetto**, con lo stesso campo, gli stessi suggerimenti di **Dai tuoi progetti**, la scelta del ruolo e il pulsante **Invita**, poi il [**Link di invito**](#invite-link). Sotto ci sono l’elenco **Membri**, dove il proprietario cambia un ruolo o rimuove qualcuno, e **Inviti in attesa**, dove ogni riga contiene l’indirizzo, il suo ruolo, le sue date e i pulsanti che inviano di nuovo o annullano l’invito. Quando il tuo piano limita gli ospiti, il loro numero compare accanto al titolo **Membri** come due cifre, per esempio «2 di 3»; passaci sopra con il puntatore per leggere la frase completa. Raggiunto il limite, una frase sotto il modulo di invito lo indica, con il link **Visualizza piani**. Un lettore vede solo l’elenco dei membri. Come proprietario o membro, puoi aprire il pannello anche scegliendo **Invita nel progetto** nella palette dei comandi mentre sei in un progetto, oppure facendo clic con il tasto destro sul progetto nella barra laterale.

In questo pannello, un pallino sull’avatar di ogni membro indica se la persona ha il progetto aperto in questo momento: verde in tal caso (**Online**), grigio altrimenti (**Offline**). Chi è online compare per primo. La scheda **Membri** delle impostazioni non mostra pallini. Accanto a **Condividi**, l’intestazione mostra gli avatar degli altri membri che hanno il progetto aperto: fino a tre, poi il numero dei restanti; su un telefono, un avatar e quel numero. Non compare alcun avatar quando sei da solo nel progetto, e una scheda del browser nascosta non conta come aperta. In una pagina, l’intestazione mostra invece chi si trova su quella pagina, quindi gli avatar del progetto non vi sono ripetuti.

Quando la schermata mostra qualcosa che si può condividere tramite link, il pannello ha due schede e si apre sempre sulla prima. È il caso di una vista della bacheca del progetto che può essere condivisa, e di una pagina o di un database quando sei proprietario o Membro. La prima scheda porta il nome del progetto e contiene la gestione dei membri descritta sopra. La seconda porta il nome della vista, della pagina o del database sullo schermo. Sotto il titolo **Condividi solo questa vista**, **Condividi solo questa pagina** o **Condividi solo questo database**, indica che il link apre quell’elemento senza account e che il resto del progetto resta privato. Finché quell’elemento non ha un link, l’unico pulsante della scheda, **Condividi vista** o **Condividi pagina**, apre la condivisione tramite link di quella [vista](/docs/views#share-a-view) o [pagina](/docs/pages#publish-a-page). Quando un link esiste, la scheda lo dice (**Questa vista è condivisa tramite link**, o l’equivalente per una pagina o un database), precisa chi può aprirlo e mostra il link con **Copia link**; **Gestisci link** apre la stessa condivisione, dove la modifichi o la interrompi. Il triage, gli obiettivi e il feedback non hanno schede. Un ospite arrivato tramite un link di condivisione non vede né il pulsante **Condividi** né gli avatar.

### Ruoli di proprietario, membro e lettore {#member-permissions}

| Ruolo | Accesso al progetto |
| --- | --- |
| Proprietario | Uno per progetto. Tutto ciò che può fare un membro, più impostazioni del progetto, ruoli, tutti gli inviti in attesa, integrazioni, collegamento Git, routine, trasferimento della proprietà ed eliminazione del progetto. |
| Membro | Tutto il lavoro sui contenuti: ticket, piani, obiettivi, feedback, pagine e database, commenti, file, viste condivise e link di condivisione, azioni Git e sulle pull request, Numo e MCP. Invita persone per email o con il link di invito, e invia di nuovo o annulla gli inviti che ha inviato. Può lasciare il progetto. |
| Lettore | Legge i contenuti, i membri e le routine del progetto. Può nascondere il progetto, comparire tra chi sta visualizzando una pagina, usare viste personali e notifiche, e lasciare il progetto. Non può modificare i contenuti, ricevere assegnazioni, guidare un obiettivo o creare link di condivisione, e non vede le integrazioni né i token di condivisione e della bacheca. |
| Lettore con **Può commentare** | Accesso da lettore più i commenti su ticket, obiettivi, discussioni interne dei feedback e pagine: risposte, menzioni, file allegati ai propri commenti e modifica o eliminazione dei propri commenti. Le risposte pubbliche sulla bacheca dei feedback e i commenti o le reazioni sulle pull request restano non disponibili. |
| Visitatore tramite collegamento pubblico | Solo il contenuto condiviso esplicitamente attraverso quel collegamento; nessuna appartenenza al progetto. In un collegamento protetto da password a una pagina o a un database che lo consente, un visitatore che indica un nome può commentare o modificare come [ospite di quel collegamento](/docs/pages#page-guests). |

I lettori contano nel limite di ospiti per progetto del piano come i membri, e lo stesso vale per gli inviti in attesa. Non esiste una fatturazione per postazione. Gli ospiti di un collegamento di condivisione non sono membri e non contano in questo limite.

Controlla l’elenco dei membri prima di rimuovere qualcuno. La riga del proprietario non offre un’azione di rimozione; solo un [trasferimento](#transfer-ownership) cambia il proprietario. Il proprietario, o il membro che lo ha inviato, può annullare un invito in attesa prima che venga accettato, dopo averlo confermato in una finestra che nomina l’indirizzo invitato; il link nell’email smette allora di funzionare, e la persona può essere invitata di nuovo più tardi. Lo stato in attesa non rivela se quell’indirizzo ha già un account. La rimozione interrompe l’accesso come membro; non ritira esportazioni, schermate o copie già ricevute. Anche i link di condivisione del progetto restano aperti: [cambia la loro password o disattivali](/docs/permissions-and-public-links#revocation) se la persona li conosce. Le credenziali personali Git, IA e MCP restano dell’account e non si trasferiscono con il cambio di proprietario del progetto.

### Cambiare il ruolo di un membro {#change-role}

Come proprietario, apri **Impostazioni del progetto** → **Membri** e scegli il nuovo ruolo della persona: **Membro** o **Lettore**. Per un lettore, scegli se attivare **Può commentare**. Questa opzione è disattivata per impostazione predefinita e viene disattivata ogni volta che qualcuno diventa lettore, quindi controllala dopo aver cambiato un membro in Lettore. Il tuo ruolo di proprietario cambia solo tramite un trasferimento.

Cambiare un membro in Lettore annulla anche l’assegnazione dei suoi ticket aperti e lo rimuove come responsabile dei suoi obiettivi, il che toglie quei ticket dal suo ciclo personale. Riassegna quel lavoro se deve proseguire.

Un cambio di ruolo si applica alla richiesta successiva della persona, nell’applicazione, in Numo e tramite MCP. I contenuti che ha già caricato o scaricato non vengono ritirati, e un link firmato a un file che ha già aperto può restare valido per qualche minuto.

### Risolvere la mancanza di accesso {#invitation-recovery}

Se un invito manca, confronta l’email invitata con l’account connesso e verifica l’URL dell’istanza. Chiedi a chi ti ha invitato di controllare gli inviti in attesa, o di mandarti il link di invito del progetto, invece di creare ripetutamente account. Un link di invito che non funziona più è stato reimpostato: chiedi quello attuale a qualcuno del progetto. Se il tuo ruolo cambia durante una sessione aperta, ricarica la destinazione e verifica il tuo ruolo prima di riprovare a scrivere. Un lettore che deve modificare chiede al proprietario di cambiare il suo ruolo in Membro. Non condividere la sessione di un’altra persona per aggirare un errore di accesso.

## Trasferire la proprietà {#transfer-ownership}

Un progetto ha esattamente un proprietario. Per cederlo, apri **Impostazioni del progetto** → **Membri** come proprietario, scegli **Trasferisci la proprietà del progetto** per un membro esistente e conferma. Solo un Membro può ricevere la proprietà; prima invita la persona o cambia un lettore in Membro. Dopo il trasferimento, resti nel progetto come Membro.

### Cosa cambia con la proprietà {#transfer-effects}

- Le tue routine in questo progetto vengono sospese e non possono avviare nuovo lavoro. Il nuovo proprietario crea le routine che devono proseguire con il proprio budget.
- I limiti del piano per ticket e ospiti per progetto, lo spazio di archiviazione e l’IA in background, come l’assegnazione automatica e la revisione dei feedback, ora usano il piano e il budget del nuovo proprietario. I ticket e i membri esistenti vengono mantenuti.
- Abbonamenti, metodi di pagamento e chiavi e connessioni personali restano a ciascun account.
- Gli inviti in attesa restano validi.
- Il nuovo proprietario ha accesso ai [segreti](/docs/secrets#secret-access) del progetto. Tu perdi il tuo finché non te lo ridà.

Il trasferimento fallisce senza modificare nulla se lo spazio di archiviazione del nuovo proprietario non può contenere i file del progetto, oppure se possiede già un progetto con la stessa chiave. Libera spazio o cambia la chiave del progetto, quindi riprova.
