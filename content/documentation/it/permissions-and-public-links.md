---
{
  "id": "permissions-and-public-links",
  "locale": "it",
  "title": "Autorizzazioni e link pubblici",
  "summary": "Come minddy controlla i ruoli di progetto a ogni operazione, che cosa espone un link pubblico o una pagina pubblicata e come verificare che la revoca funzioni.",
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
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.45.1 (MIN-1074 release review)",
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
      "components/public-page-body.tsx"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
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
      "revision": 9,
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

Il server verifica l’accesso al progetto e il tuo ruolo nel progetto per ogni operazione. Ogni progetto ha un solo proprietario, che gestisce le impostazioni riservate, i membri, i ruoli e le integrazioni. I membri lavorano sui contenuti del progetto. I lettori possono leggerli e, quando il proprietario attiva **Può commentare** per loro, commentare; non possono modificare i contenuti né pubblicare link, e non vedono le integrazioni né i token di condivisione e della bacheca. La tabella dei [ruoli del progetto](/docs/projects#member-permissions) elenca l’accesso di ciascun ruolo. Nascondere un controllo nell’interfaccia non concede alcuna autorizzazione. Preferenze personali, quaderno e conversazioni private non diventano condivisi quando aggiungi contesto di progetto. MCP opera con l’account che lo ha autorizzato e segue, a ogni chiamata, il ruolo attuale di quell’account in ciascun progetto; non attribuisce privilegi di amministratore all’agente. Le integrazioni di progetto con chiavi `mdy_` non sono persone: mantengono i permessi fissi del loro tipo e non ricevono alcun ruolo.

Un cambio di ruolo o una rimozione si applica alla richiesta successiva. I contenuti già consegnati non vengono ritirati, e un URL firmato già emesso per un file privato resta valido fino alla scadenza, al massimo 10 minuti dopo.

![Schema: Permessi account e progetto. Oggetto privato o pubblicazione esplicita. Solo insieme pubblicato e file firmati. Revocare link; file scadono successivamente.](/documentation/it/permissions-and-public-links-flow.svg)

## Comprendere cosa viene pubblicato {#publication}

Una pagina pubblicata o una vista condivisa usa un link opaco, eventualmente protetto da password. Il proprietario e i membri possono pubblicare e revocare questi link; i lettori no. Chi possiede il link e, quando richiesta, la password può accedere al contenuto pubblicato. Revoca il link quando non serve più. In una pagina pubblicata, una menzione di una pagina dell’insieme pubblicato mostra il suo titolo e apre quella pagina con lo stesso link; una menzione di qualsiasi altra pagina mostra **Sottopagina non pubblicata** e non si apre, senza mostrare i titoli delle pagine escluse. Le URL firmate dei file riguardano solo le pagine incluse; i bucket e le route private rimangono protetti. Le menzioni possono restare testo senza un profilo accessibile. Un database pubblico mostra soltanto le voci del ramo pubblicato.

## Provare pubblicazione e revoca {#revocation}

Apri il link in una sessione separata senza login e controlla contenuti, file ed esclusioni. Revocalo e ripeti la prova. Non puoi richiamare le copie già scaricate; le URL firmate dei file rimangono valide fino alla scadenza, e gli URL dei file emessi per una pagina pubblicata durano 24 ore. I link segreti conservano `noindex`, a differenza del centro di documentazione indicizzabile. `noindex` è un’indicazione per i crawler, non un controllo di accesso. Non inserire link privati in rapporti o esempi pubblici.
