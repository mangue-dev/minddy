---
{
  "id": "task-notebook",
  "locale": "it",
  "title": "Taccuino delle attività",
  "shareHighlights": [
    {
      "text": "Taccuino",
      "tone": "butter",
      "icon": "note"
    }
  ],
  "summary": "Scrivi note rapide e caselle di controllo nel tuo taccuino personale di minddy, poi trasforma un’attività in ticket di progetto con Numo quando serve monitorarla.",
  "topic": "Pianificare e trovare lavoro",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 16,
  "sourceRevision": 15,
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
      "content/knowledge/productivity.md",
      "components/scratchpad/scratchpad-modal.tsx",
      "components/scratchpad/start-tasks.ts",
      "components/scratchpad/scratchpad-task.tsx",
      "components/scratchpad/task-item-view.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/scratchpad/scratchpad-trigger.tsx",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "components/scratchpad/scratchpad-editor.tsx",
      "lib/scratchpad-search.ts",
      "components/command-palette.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "components/pages/blocks/math.ts",
      "components/editor/math-edit-menu.tsx",
      "components/editor/block-selection.ts",
      "lib/use-mention-sources.ts",
      "lib/use-numo-mentionables.ts",
      "components/agent/build-button.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/use-scratchpad-build.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/scratchpad/section-copy-extension.ts"
    ]
  },
  "review": {
    "revision": 16,
    "fact": "agent:claude-code (MIN-1331: one **Launch an agent** entry whose window also asks for the project; checked against components/agent/use-code-agent-launcher.ts and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (UI refinements branch: it text updated from en revision 14 with the same changes; facts as reviewed in en: #task-notebook replaces **Copy all as prompt** and the copy controls with the header's **Agent** button (launch minddy's code agent on a computer, open in a connected app, copy as prompt), the ⋯ menu reduced to **Remove done and dropped tasks**, the heading button **Send the section to an agent** opening the same destinations for the section, a task's **Agent** submenu, Shift+A and Shift+P on a hovered task with typing keeping its letters, and the start-on-copy option applying whatever the destination, checked against components/scratchpad/scratchpad-modal.tsx, components/agent/build-button.tsx, components/agent/build-actions.tsx, components/agent/use-scratchpad-build.tsx, components/agent/use-code-agent-launcher.ts, components/scratchpad/task-item-view.tsx, components/scratchpad/section-copy-extension.ts, components/scratchpad/scratchpad-editor.tsx and messages/en.json; rest of the article unchanged; figure task-notebook-steps not recaptured and now shows the header without the Agent button; quoted labels taken from messages/it.json); agent:claude-code (MIN-899: the notebook's `@` menu offering the pages of every non-hidden project with their project's name, opening a cited page in its project, and leaving out the notebook itself checked against lib/use-mention-sources.ts, lib/use-numo-mentionables.ts, lib/use-numo-mentionables.test.tsx and components/scratchpad/scratchpad-modal.tsx; the other mention types listed checked against lib/use-feature-mentions.ts; rest of the article unchanged since the previous review; no figure recaptured, the existing figure shows no `@` menu); agent:claude-code (Command/Ctrl+F find and replace bar in the open notebook checked against components/scratchpad/scratchpad-editor.tsx, components/editor/find-bar.tsx and lib/keyboard/find-shortcut.ts; equations (the `/` Equation entry, `$…$` typed in a line, click to edit the LaTeX with a live preview in a popover or phone sheet, red error, empty save removing it, `$… and `$` fence Markdown with prices kept as text) checked against components/pages/blocks/math.ts, components/editor/math-edit-menu.tsx and lib/pages-math.test.ts; the pointer to block selection (drag, Escape, Command/Ctrl+A) in the shared editor checked against components/editor/block-selection.ts and components/scratchpad/scratchpad-editor.tsx; rest of the article unchanged since the previous review; no figure recaptured, the existing figure does not show the changed controls); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 14, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; equivalent meaning to en revision 12; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "issues",
    "numo",
    "pages"
  ],
  "aliases": [],
  "tags": [
    "Raccogliere note nel taccuino privato"
  ],
  "figures": [
    {
      "id": "task-notebook-steps",
      "kind": "screenshot",
      "src": "/documentation/it/work-task-notebook.webp",
      "alt": "Attività personali dimostrative tradotte nel taccuino.",
      "caption": "Il taccuino segue passaggi personali fuori dalla gerarchia dei ticket del progetto. Gli stati delle attività d’esempio restano invariati.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "task-notebook-steps"
  ]
}
---

## Annotare un'idea {#task-notebook}

Apri il taccuino delle attività dai comandi personali dell’applicazione, oppure usa Command+Maiusc+K su macOS e Ctrl+Maiusc+K su Windows/Linux quando il focus è fuori dal testo modificabile. È uno spazio per appunti e caselle di spunta che appartiene al tuo account. Aggiungi il contesto, organizzalo in sezioni se utile e usa le caselle delle attività per seguire piccoli passi personali prima che diventino ticket di un progetto.

Per ritrovare un’attività, apri la palette dei comandi con Command+K su macOS o Ctrl+K su Windows/Linux e digita alcune parole dell’attività. Le attività ancora da fare compaiono sotto **Taccuino delle attività**, con la loro sezione; le attività completate o annullate e le domande non compaiono. Scegline una per aprire il taccuino su quell’attività. Finché non digiti nulla, la palette non elenca le attività del taccuino.

Il taccuino usa lo stesso editor delle pagine del progetto, con le stesse maniglie dei blocchi: passa sopra un blocco per trascinarlo, aprirne il menu o aggiungere un blocco con **+**. Digita `/` per inserire un'attività, proposta per prima, o un titolo, un elenco, una citazione, un **Riquadro**, un blocco di codice, un'**Equazione**, un **Blocco a scomparsa** o un divisore, oppure scegli **Detta un'attività** per dettare le attività a voce. Il taccuino resta salvato in Markdown, quindi Numo e gli agenti collegati leggono le stesse attività e gli stessi stati. Seleziona del testo per formattarlo o aggiungere un link. Seleziona blocchi interi come in una pagina, trascinandoci sopra, con un rettangolo di selezione tracciato accanto o sotto gli appunti, con Esc o con Comando/Ctrl+A, come spiega la [guida alle pagine](/it/documentazione/pages#editor-formatting). Incolla o trascina un'immagine o un video, oppure scegli **Immagine** o **Video** nel menu `/`, per inserirli in una nota. Gli altri tipi di file vanno nelle pagine. Sul telefono, la barra sopra la tastiera sostituisce le maniglie dei blocchi, la barra di selezione e il menu `@` digitato; la [guida alle pagine](/it/documentazione/pages#editor-formatting) la descrive. Mentre il taccuino è aperto, Command+F su macOS o Ctrl+F su Windows/Linux apre la stessa [barra di ricerca e sostituzione](/it/documentazione/pages#find-and-replace) di una pagina.

Digita `@` in una nota per menzionare una persona, un progetto, un ticket, un obiettivo, una pagina, una pull request, una routine, un ciclo, un server MCP o una data, da uno qualsiasi dei tuoi progetti. Il menu elenca le pagine di tutti i progetti, ciascuna seguita dal nome del suo progetto per distinguere due pagine con lo stesso titolo. I progetti nascosti non compaiono. Fai clic su una menzione per aprire ciò a cui rimanda, come una pagina nel suo progetto.

Il pulsante **Agente** in cima al taccuino affida l’intero taccuino a un agente di programmazione. Il suo menu offre **Avvia un agente**, che esegue l’[agente di codice](/docs/code-agent#start-code-conversation) di minddy sul computer e nel progetto che scegli e chiude il taccuino, **Apri in** per ogni app di agente collegata all’MCP di minddy e **Copia come prompt**. **Avvia un agente** compare quando uno dei tuoi computer può eseguire l’agente in un progetto in cui puoi scrivere. Il menu **Azioni del taccuino** (`…`) offre **Rimuovi le attività completate e annullate**. La rimozione chiede una conferma, elimina le attività completate e annullate insieme ai titoli che restano vuoti e conserva le attività da fare o in corso.

Per affidare meno, posa il puntatore su un titolo e fai clic sul pulsante accanto, **Invia la sezione a un agente**: apre le stesse destinazioni per la sezione, dal titolo fino al titolo successivo dello stesso livello o di un livello superiore. Il menu di un’attività (`…`) e il suo menu del clic destro hanno un sottomenu **Agente** con le stesse destinazioni, per l’attività, le sue sottoattività e i titoli sopra di essa. Mentre il puntatore è su un’attività, Maiusc+A avvia l’agente di codice su di essa e Maiusc+P la passa alla prima app collegata, o la copia se non ne è collegata nessuna; mentre scrivi nel taccuino, questi tasti scrivono le loro lettere. Se **Avvia il ticket o l'attività quando ne copio il prompt** è attivo in **Impostazioni account** → **Ticket**, affidare un prompt, qualunque sia la destinazione, porta anche in corso le sue attività in attesa.

Il taccuino è privato. Usa una pagina del progetto per le informazioni che i colleghi devono condividere. Numo può leggere o aggiornare il taccuino quando glielo chiedi, ma l'appartenenza di un'altra persona al tuo progetto non rende condivisi i tuoi appunti.

![Attività personali dimostrative tradotte nel taccuino.](/documentation/it/work-task-notebook.webp)

## Portare un'attività nel progetto {#promote-note}

Apri il menu dell'attività e scegli **Promuovi a ticket** quando l'appunto diventa lavoro di progetto. Il taccuino si chiude e Numo si apre con una richiesta già preparata che contiene l'attività e le sue sottoattività. Se stai consultando un progetto, viene utilizzato quel progetto; da una schermata globale, specifica il progetto di destinazione nella conversazione. Controlla la richiesta prima di inviarla. Servono utilizzo IA disponibile o una chiave personale compatibile. La sola apertura non ha ancora creato un ticket. Quando Numo conferma la creazione, apri il ticket e controllane identificativo, ambito e proprietà. Aggiungi le condizioni di accettazione mancanti per conservare il contesto necessario. La richiesta preparata chiede anche a Numo di rimuovere l'attività dal taccuino una volta creato il ticket: cercala quindi nel ticket anziché nel taccuino.

Se la creazione fallisce o il risultato non è chiaro dopo un errore di rete, cerca il ticket prima di ripetere l'operazione. Quando chiedi a Numo di modificare un'attività, mantieni intatte le altre sezioni. Controlla che abbia modificato la casella prevista senza sostituire l'intero taccuino.
