---
{
  "id": "recommended-models",
  "locale": "it",
  "title": "Configurazione dei modelli consigliata",
  "shareHighlights": [
    {
      "text": "modelli",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Scarica la configurazione dei modelli IA usata da minddy Cloud, importala nella tua istanza self-hosted oppure pubblica la configurazione della tua istanza.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "app/api/recommended-models/route.ts",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/server/assistant/admin-tools.ts",
      "lib/server/recommended-models-remote.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:claude-code (MIN-1178 lot: translated from English revision 7; see the English fact for sources); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 model roles: file contents sentence, source audit against lib/ai-model-config-file.ts; no browser walkthrough); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: file contents name one language model per task difficulty, source audit against lib/ai-model-config-file.ts; no figure in scope); agent:claude-code (MIN-1097 tiers: the file carries one reasoning level per language model and three personal-key language models per provider, source audit against lib/ai-model-config-file.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-852: the admin tab quoted as AI, renamed from Models, checked against messages/*.json and lib/admin-tabs.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Importare la configurazione dei modelli consigliata"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Partire dalla configurazione di minddy Cloud {#recommended-models}

minddy Cloud pubblica la configurazione dei modelli IA che usa, sempre aggiornata: [scarica la configurazione consigliata](https://www.minddy.app/api/recommended-models?download=1). Il file usa il formato con versione di **Esporta** nella scheda **IA** dell’amministrazione (`minddy.instance-models`): il modello di ogni tipo, compreso un modello linguistico per difficoltà di attività, il livello di ragionamento di ogni modello linguistico e i modelli predefiniti delle chiavi personali, con tre modelli linguistici per fornitore e i loro livelli di ragionamento. Non contiene chiavi, account né utilizzo.

Un’istanza self-hosted segue questo file senza importarlo: ogni modello che non hai mai scelto usa quello consigliato, indicato come **Consigliato da minddy** nella scheda **IA** ([scegliere i modelli](/docs/instance-administration#models)). L’istanza legge il file al massimo ogni sei ore, con una richiesta anonima. `MINDDY_RECOMMENDED_MODELS_URL=off` interrompe la lettura, e l’indirizzo di un’altra istanza fa sì che l’istanza segua quella.

## Importarla nella tua istanza {#import}

Scarica il file, apri **IA** nell’amministrazione della tua istanza, scegli **Importa** e selezionalo. Ogni modifica viene elencata prima di scrivere qualcosa; **Applica** le scrive tutte, oppure nessuna quando un valore viene rifiutato, per esempio un modello di decisione che il tuo fornitore non offre. Le impostazioni che il file non contiene tornano al valore predefinito. Un file di una versione più recente di minddy viene rifiutato finché la tua istanza non è aggiornata. Puoi anche allegare il file in una conversazione Numo avviata da una sessione di amministratore e chiedere a Numo di importarlo: Numo mostra lo stesso elenco di modifiche e ti chiede di confermare. Vedi [l’amministrazione dell’istanza](/docs/instance-administration#models-file).

## Pubblicare la tua configurazione {#publish}

Un’istanza self-hosted non pubblica nulla per impostazione predefinita. Imposta `MINDDY_PUBLISH_MODEL_CONFIG=1` per servire la sua configurazione su `/api/recommended-models`, per esempio per configurare più istanze allo stesso modo: punta il loro `MINDDY_RECOMMENDED_MODELS_URL` a quell’indirizzo. Il file è pubblico: nomina solo i modelli e come vengono serviti.
