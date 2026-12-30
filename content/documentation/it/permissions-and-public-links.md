---
{
  "id": "permissions-and-public-links",
  "locale": "it",
  "title": "Autorizzazioni e link pubblici",
  "shareHighlights": [
    {
      "text": "Autorizzazioni",
      "tone": "lavender",
      "icon": "team"
    },
    {
      "text": "link pubblici",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Come minddy controlla i ruoli di progetto a ogni operazione, che cosa espone un link pubblico o una pagina condivisa e come verificare che la revoca funzioni.",
  "topic": "Concetti tecnici",
  "type": "explanation",
  "audiences": [
    "owner",
    "integrator"
  ],
  "workflows": [
    "T02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 18,
  "sourceRevision": 18,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/pages.ts",
      "lib/server/page-publication.ts",
      "lib/server/mcp/auth.ts",
      "proxy.ts",
      "content/knowledge/settings-and-data.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/workflow-shares.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-1277: the access list of project secrets, checked against lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: what a workflow link shows, checked against lib/server/workflow-shares.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1297: a local instance offers no new shared link, checked against lib/use-public-reachability.ts and components/settings/project-shares-section.tsx; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1079: a link's guest also exports a database as a CSV table, limited to the entries of the link, checked against lib/server/pages-export.ts and its guest test and components/pages/page-document-actions.tsx; exercised in a browser on a local candidate against the preview database; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (MIN-1089: paragraph added on inviting into the project (account, role, whole project; the Share panel or Project settings, Members) versus sharing by link (no account, the shared item only; the panel's tab named after the item), and on link guests not seeing the Share button; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/it.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the diagram is unaffected and kept; no screenshot in scope); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest only reads a database's table; a guest on a Can edit link editing a shared database, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/it.json; no figure affected); agent:claude-code (MIN-1065 follow-up: prose aligned with the Share page dialog labels of messages/it.json; what a guest sees of members, activity, versions and databases written from the ticket's change description; not exercised in a browser for this review; the diagram and its SVG fallback still say publication and were left unchanged); agent:claude-code (MIN-1065: access levels, share guests, per-day link statistics and the effect of changing or revoking a link on guest sessions, checked against docs/security/project-roles.md section 8, lib/server/page-actor.ts, lib/server/share-guests.ts, lib/server/share-stats.ts and lib/server/view-shares.ts; labels checked against messages/it.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 follow-up: the guest of a link keeps Export in Page options, a Markdown file or the print view for a page and an archive for a database, limited to the pages of the link, checked against components/pages/page-document-actions.tsx, app/api/projects/[id]/pages/[pageId]/export/route.ts, lib/server/pages-export.ts and its tests, app/p/[token]/print/[pageId]/page.tsx and messages/*.json; a link that only reads shows no comments button; exercised signed out on a local candidate against the preview database: both downloads, the print view and the absence of a member's comment; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the sentence on links listed on the board checked against lib/server/feedback/public-nav.ts and messages/*.json; a protected link's named tab and password prompt were opened anonymously in a browser on a local candidate; rest of the article unchanged; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1105 passages translated from en with catalog UI labels from messages/it.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (it MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 access-level, guest, statistics and session-revocation paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: it label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: it sentence on what a guest reaches rewritten for the export, with catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: it changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "pages",
    "views",
    "encryption-and-data-boundaries"
  ],
  "aliases": [],
  "tags": [
    "Comprendere permessi e link pubblici"
  ],
  "figures": [
    {
      "id": "permissions-and-public-links-flow",
      "kind": "diagram",
      "src": "/documentation/it/permissions-and-public-links-flow.svg",
      "alt": "Schema: Permessi account e progetto. Oggetto privato o pubblicazione esplicita. Solo insieme pubblicato e file firmati. Revocare link; file scadono successivamente.",
      "caption": "La pubblicazione concede accesso solo al contenuto scelto; la revoca del link non invalida subito gli URL firmati già emessi.",
      "revision": 18,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Permessi account e progetto"
          },
          {
            "title": "Oggetto privato o pubblicazione esplicita"
          },
          {
            "title": "Solo insieme pubblicato e file firmati"
          },
          {
            "title": "Revocare link; file scadono successivamente"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "permissions-and-public-links-flow"
  ]
}
---

## Comprendere permessi e link pubblici {#permissions-and-public-links}

Il server verifica l’accesso al progetto e il tuo ruolo nel progetto per ogni operazione. Ogni progetto ha un solo proprietario, che gestisce le impostazioni riservate, i ruoli e le integrazioni. I membri lavorano sui contenuti del progetto e possono invitare persone. I lettori possono leggerli e, quando il proprietario attiva **Può commentare** per loro, commentare; non possono modificare i contenuti né creare link di condivisione, e non vedono le integrazioni né i token di condivisione e della bacheca. I [segreti](/docs/secrets#secret-access) di un progetto seguono un proprio elenco di accessi, gestito dal proprietario. La tabella dei [ruoli del progetto](/docs/projects#member-permissions) elenca l’accesso di ciascun ruolo. Nascondere un controllo nell’interfaccia non concede alcuna autorizzazione. Preferenze personali, quaderno e conversazioni private non diventano condivisi quando aggiungi contesto di progetto. MCP opera con l’account che lo ha autorizzato e segue, a ogni chiamata, il ruolo attuale di quell’account in ciascun progetto; non attribuisce privilegi di amministratore all’agente. Le integrazioni di progetto con chiavi `mdy_` non sono persone: mantengono i permessi fissi del loro tipo e non ricevono alcun ruolo.

Un cambio di ruolo o una rimozione si applica alla richiesta successiva. I contenuti già consegnati non vengono ritirati, e un URL firmato già emesso per un file privato resta valido fino alla scadenza, al massimo 10 minuti dopo.

![Schema: Permessi account e progetto. Oggetto privato o pubblicazione esplicita. Solo insieme pubblicato e file firmati. Revocare link; file scadono successivamente.](/documentation/it/permissions-and-public-links-flow.svg)

## Comprendere cosa viene pubblicato {#publication}

Una pagina, un database o una vista condivisa usa un link opaco, eventualmente protetto da password. Il proprietario e i membri possono creare e revocare questi link; i lettori no. Chi possiede il link e, quando richiesta, la password può accedere al contenuto condiviso. Revoca il link quando non serve più. In una pagina condivisa, una menzione di una pagina dell’insieme condiviso mostra il suo titolo e apre quella pagina con lo stesso link; una menzione di qualsiasi altra pagina mostra **Non disponibile** e non si apre, senza mostrare i titoli delle pagine escluse. Le URL firmate dei file riguardano solo le pagine incluse; i bucket e le route private rimangono protetti. Le menzioni possono restare testo senza un profilo accessibile. Un database condiviso include sempre le sue voci. Un’[istanza locale](/it/documentazione/install-locally#inbound-reachability) si apre su un solo computer, quindi non offre nuovi link; quelli già creati si possono ancora aprire o disattivare.

Una vista condivisa e un link aperto a chiunque sono in sola lettura. Un link protetto da password a una pagina o a un database ha inoltre un livello di accesso: **Può leggere**, **Può commentare** o **Può modificare**. Con gli ultimi due, un visitatore inserisce un nome dopo la password e diventa ospite di quel link, senza account minddy; ciò che scrive è firmato con quel nome seguito da “(ospite)”. Un ospite non è membro del progetto e non conta nel limite di ospiti per progetto del piano. Raggiunge la pagina condivisa e, se le sottopagine sono incluse, le pagine sottostanti, e nient’altro del progetto: né barra laterale, né ticket, obiettivi o altre pagine, né Numo o ricerca. **Opzioni di pagina** › **Esporta** gli dà comunque ciò che legge in un file: Markdown o PDF per una pagina, un archivio o una tabella CSV per un database, limitati alle pagine del link. Dei membri del progetto, un ospite vede solo il nome e l’avatar, mai l’indirizzo email né il ruolo. Qualunque sia il livello di accesso, un ospite non vede mai l’attività né la cronologia delle versioni di una pagina. Un ospite con un link impostato su **Può modificare** modifica un database condiviso come una pagina; agli altri livelli la tabella è in sola lettura. La [guida alle pagine](/docs/pages#page-guests) elenca che cosa consente ogni livello.

Un invito dà a un account un ruolo su tutto il progetto: il proprietario o un membro lo invia dal pannello **Condividi**, che si apre dall’intestazione di ogni schermata del progetto, oppure da **Impostazioni del progetto** → **Membri**. Anche il [link di invito](/docs/projects#invite-link) del progetto dà un ruolo su tutto il progetto, ma solo a chi accede e sceglie di unirsi; reimpostalo se arriva oltre le persone a cui era destinato. Un link non richiede un account e apre solo l’elemento condiviso: su una pagina, un database o una vista salvata che può essere condivisa, il proprietario e i membri lo creano dalla scheda di quel pannello che porta il nome dell’elemento. Un ospite arrivato tramite un link non vede il pulsante **Condividi**.

Per la [scheda **Condivisione**](/docs/projects#shared-items) del proprietario, minddy conta per link e per giorno visite, visitatori, commenti, modifiche e ospiti. Con questi conteggi non salva alcun indirizzo IP, browser o account. Per contare un visitatore una sola volta al giorno, conserva per due giorni al massimo un’impronta con chiave del suo indirizzo, che non può essere collegata tra giorni o link diversi.

Un link inserito nella [bacheca di collaborazione](/docs/feedback#feedback-pages-and-views) del progetto vi compare con il suo nome, anche se è protetto; per aprirlo serve comunque la password.

Il link di un [workflow](/docs/workflows#share-workflow) è aperto a tutti e in sola lettura. Mostra il testo completo del workflow e il nome di chi l’ha condiviso, mai il progetto, le sue conversazioni o i suoi risultati. Il proprietario e i membri lo creano e lo disattivano.

## Provare pubblicazione e revoca {#revocation}

Apri il link in una sessione separata senza login e controlla contenuti, file ed esclusioni. Revocalo e ripeti la prova. Non puoi richiamare le copie già scaricate; le URL firmate dei file rimangono valide fino alla scadenza, e gli URL dei file emessi per una pagina condivisa durano 24 ore. I link segreti conservano `noindex`, a differenza del centro di documentazione indicizzabile. `noindex` è un’indicazione per i crawler, non un controllo di accesso. Non inserire link privati in rapporti o esempi pubblici.

Cambiare la password o l’accesso di un link, o passarlo da password a pubblico o viceversa, termina le sessioni aperte con le impostazioni precedenti alla loro richiesta successiva: i visitatori inseriscono di nuovo la password, e gli ospiti anche il loro nome. Rimuovere un ospite nella finestra **Condividi pagina** termina solo la sua sessione, e l’ospite può unirsi di nuovo finché conosce la password. Revocare o disattivare il link termina tutte le sessioni.

Rimuovere un membro, o farlo diventare lettore, non chiude nessun link a una pagina, a un database o a una vista del progetto, compresi quelli che ha creato. Può ancora aprire un link che conosce, come qualsiasi visitatore, con la password se ce n’è una, e modificare il contenuto se il link concede **Può modificare**. Prima o dopo il cambiamento, controlla i link in [**Elementi condivisi**](/docs/projects#shared-items), poi cambia la password di quelli da mantenere o scegli **Disattiva link**. Il link di una vista personale invece si chiude quando il suo proprietario lascia il progetto o diventa lettore.
