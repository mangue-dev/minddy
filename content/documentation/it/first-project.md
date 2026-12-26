---
{
  "id": "first-project",
  "locale": "it",
  "title": "Primi passi",
  "shareHighlights": [
    {
      "text": "Primi passi",
      "tone": "peach",
      "icon": "rocket"
    }
  ],
  "summary": "Inizia con minddy: crea un progetto o entra in uno esistente, registra un primo ticket, chiudilo dopo averne verificato il risultato e rimedia a un risultato inatteso.",
  "topic": "Primi passi",
  "type": "tutorial",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 22,
  "sourceRevision": 20,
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
      "desktop"
    ],
    "evidence": [
      "content/knowledge/core-tracker.md",
      "components/home/home-newcomer.tsx",
      "app/(app)/home/page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/project-key.ts",
      "components/create-issue-dialog.tsx",
      "components/creation-properties.tsx",
      "lib/smart-fill.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/use-onboarding.ts",
      "components/wizard/wizard-dialog.tsx",
      "components/import/import-guide.tsx",
      "lib/import-guides.ts",
      "lib/project-seed-handoff.ts",
      "components/first-run/two-factor-step.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/project-icon-picker.tsx"
    ]
  },
  "review": {
    "revision": 22,
    "fact": "agent:claude-code (MIN-1354: Home's own button creates the first project; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1297: the Project icon step offers a generated icon, the icon of a website and an upload, checked against components/project-icon-picker.tsx and components/create-project-wizard.tsx; no figure affected); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/it.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/create-project-wizard.tsx and messages/it.json); agent:claude-code (MIN-1223: an administrator's getting-started steps start with the two-factor step when it is off, checked against lib/onboarding.ts and messages/*.json and in a browser on a self-hosted development server; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 first-run profile page and phone getting-started tour before Home: checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx and lib/first-run.ts; no browser walkthrough; existing figure kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 project wizard: the origin question, the brief step and the name suggestion are gone; the wizard opens on the name and key, with I want to join a project between Continue and Back; steps in order name, icon, repository, Invite your team, Bring your issues over, Finishing touches; Back is a full button from the second step; the import step offers a tool list, a folded How to export from section and Choose the CSV file, and the import dialog opens on the new project; checked against components/create-project-wizard.tsx, lib/project-draft.ts PROJECT_WIZARD_STEPS, components/wizard/wizard-dialog.tsx, components/import/import-guide.tsx, lib/project-seed-handoff.ts, app/(app)/projects/[id]/page.tsx and messages/*.json; no browser walkthrough; the existing figure shows an issue, not the wizard, and was kept); agent:claude-code (MIN-964 tour on every platform: the new-account paragraph no longer limits the getting-started steps to a phone, and components/sidebar-onboarding.tsx left the evidence; checked against components/first-run/first-run-gate.tsx and components/first-run/onboarding-screen.tsx; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1167: an administrator's getting-started steps on a self-hosted instance start with Set up your instance, checked against lib/onboarding.ts, components/first-run/onboarding-screen.tsx and messages/*.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1250 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1223 getting-started sentence translated from en with catalog UI labels from messages/it.json, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1105 passages translated from en with catalog UI labels from messages/it.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 new-account paragraph, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 tour follow-up skip sentence with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-907 wizard steps, join sentence and import paragraph rewritten, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "accounts",
    "projects",
    "issues",
    "glossary-and-data-model"
  ],
  "aliases": [
    "core-tracker"
  ],
  "tags": [
    "Completare il primo ticket"
  ],
  "figures": [
    {
      "id": "first-project-steps",
      "kind": "screenshot",
      "src": "/documentation/it/reader-first-project.webp",
      "alt": "Ticket AUR-3 in corso, con descrizione, assegnatario, impegno e categoria.",
      "caption": "Il ticket mostra identificativo, stato e proprietà. Segnalo come completato solo dopo aver verificato il risultato atteso.",
      "revision": 22,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1096
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "first-project-steps"
  ]
}
---

## Dal progetto al ticket completato {#first-project}

Usa un account dell’istanza prevista. In questo esempio, crea un progetto dimostrativo per un sito web e un ticket per controllarne il collegamento di contatto. Puoi seguire la stessa sequenza in Cloud o su un’istanza autonoma configurata; non serve l’IA.

Se il tuo team ha già un progetto, chiedi a qualcuno che ne fa parte il suo link di invito, oppure comunicagli l'email del tuo account e accetta l'invito nella posta in arrivo, invece di creare un duplicato. Al primo passaggio della procedura guidata, **Voglio unirmi a un progetto** spiega come unirti.

Un nuovo account chiede prima il tuo nome e la tua immagine in **Come dovremmo chiamarti?**. Seguono i primi passi, una pagina alla volta: crea il progetto dal primo passaggio, oppure scegli **Salta l'onboarding**, conferma e segui questo esempio da Home. Consulta [Creare un account e accedere](/it/documentazione/accounts#account-access). Su un’istanza self-hosted, i primi passi di un amministratore iniziano con **Attiva l’autenticazione a due fattori** se non è attiva, poi **Configura la tua istanza** ([configurare l’istanza](/it/documentazione/instance-administration#instance-setup)).

1. Apri Home dopo l'accesso e scegli **Crea un progetto**, o **Nuovo progetto** nella navigazione se ne hai già uno. La procedura guidata si apre su **Come si chiama il tuo progetto?**: inserisci un nome e una chiave di due-cinque lettere, poi scegli **Continua**.
2. Mantieni l'icona generata in **Icona del progetto** e scegli **Continua**. Puoi anche usare l'icona del tuo sito, che **Continua** importa dall'indirizzo che inserisci, o caricare un'immagine. In **Collega un repository**, scegli **Salta** per questo esempio manuale. Dal secondo passaggio in poi, **Indietro**, sotto **Continua**, torna al passaggio precedente.
3. In **Porta qui i tuoi ticket**, scegli **Salta**: questo esempio parte senza ticket. Per partire da un altro strumento, consulta il paragrafo dopo questi passaggi.
4. In **Ultimi ritocchi**, controlla **Assegna i ticket automaticamente**. Scegli **Fine**, attendi la creazione e apri il progetto. Per lavorare con altre persone, invitale in seguito da **Condividi** nell’intestazione del progetto ([invitare persone](/docs/projects#project-members)).
5. Apri il progetto e crea un ticket. Assegna un titolo concreto, come «Controllare il collegamento di contatto del sito». Descrivi la pagina, la destinazione prevista e come verificherai il risultato. Se l’interruttore Smart Fill è visibile e attivo, disattivalo per questo esempio manuale prima di creare il ticket. Questo interruttore controlla la compilazione di questo ticket e non cambia l’assegnazione automatica del progetto né le sue routine.
6. Scegli un assegnatario, una priorità e un impegno se aiutano a pianificare l’attività. Conferma la creazione, apri il ticket ottenuto e controlla progetto e identificativo.
7. Imposta lo stato «In corso» quando inizi il lavoro. Esegui il controllo e registra il risultato in un commento. Usa «In revisione» se qualcuno deve ancora esaminarlo.
8. Imposta «Completato» dopo aver verificato il risultato previsto. I tabelloni nascondono la colonna **Completato** per impostazione predefinita: seleziona **Completato** nel filtro **Stato** del tabellone, oppure cerca l’identificativo del ticket, per confermare il cambiamento.

Per portare i ticket da un altro strumento, sceglilo nell'elenco di **Porta qui i tuoi ticket**: Linear, Jira, Notion, GitHub, Trello o minddy. **Come esportare da …** apre i passaggi di esportazione dello strumento scelto. Esporta lì il CSV, poi scegli **Scegli il file CSV**. Il file scelto compare con un pulsante per rimuoverlo. Viene importato quando il progetto esiste: il progetto si apre con una finestra di importazione che contiene il file, dove abbini le colonne e confermi l'importazione. Una bozza salvata della procedura guidata non conserva il file; se riprendi la creazione più tardi, sceglilo di nuovo.

![Ticket AUR-3 in corso, con descrizione, assegnatario, impegno e categoria.](/documentation/it/reader-first-project.webp)

## Risolvere un risultato inatteso {#first-use-recovery}

Un invito riguarda un account e un’istanza specifici. Se manca, verifica l’indirizzo email che hai comunicato e apri la posta in arrivo sulla stessa istanza. Conoscere il nome di un progetto non permette di entrarvi; un link di invito funziona solo finché nessuno lo reimposta. Se un ticket scompare dal tabellone dopo un cambio di stato, rimuovi i filtri della vista o cerca il suo identificativo prima di crearne un’altra copia. I ticket completati e annullati escono dal tabellone per impostazione predefinita; seleziona **Completato** o **Annullato** nel filtro **Stato** per mostrarli.

Sul telefono, apri il menu di navigazione per raggiungere il progetto e usa i controlli dei ticket. I selettori di stato e proprietà permettono di svolgere la stessa attività senza scorciatoie da tastiera desktop. Salva le decisioni specifiche del progetto in una pagina e collegala al ticket quando l’attività richiede un contesto duraturo.
