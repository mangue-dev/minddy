---
{
  "id": "instance-administration",
  "locale": "it",
  "title": "Amministrazione dell’istanza",
  "summary": "Amministra un’istanza minddy: ottieni l’accesso amministratore con MFA, assisti gli account, controlla i costi, scegli i modelli IA e controlla lo stato dell’istanza, esegui il backup, riavviala e modifica le sue variabili.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 38,
  "sourceRevision": 38,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "app/(app)/admin/page.tsx",
      "app/(app)/admin/layout.tsx",
      "components/admin/admin-dashboard.tsx",
      "lib/admin-tabs.ts",
      "lib/server/admin.ts",
      "docs/self-hosting-auth.md",
      "lib/ai-model-config.ts",
      "app/api/admin/app-config/route.ts",
      "lib/server/decisions/model-validation.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/model-capability-validation.ts",
      "app/api/cron/issue-index/route.ts",
      "lib/server/issue-semantic-search.ts",
      "components/admin/admin-accounts-dashboard.tsx",
      "components/admin/admin-costs-dashboard.tsx",
      "lib/admin-costs.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "lib/server/model-config.ts",
      "lib/server/assistant/admin-tools.ts",
      "lib/instance-variables.ts",
      "lib/server/instance-variables.ts",
      "app/api/admin/instance-variables/route.ts",
      "components/admin/admin-instance-dashboard.tsx",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/conversation-config.ts",
      "lib/decision-engine.ts",
      "lib/server/decisions/engine.ts",
      "lib/local-owner-admin.ts",
      "components/admin/admin-two-factor-required.tsx",
      "app/api/admin/users/role/route.ts",
      "components/admin/admin-instance-status.tsx",
      "lib/instance-ops.ts",
      "lib/server/instance-ops/view.ts",
      "lib/server/instance-ops/operations.ts",
      "app/api/admin/instance/status/route.ts",
      "app/api/admin/instance/operations/route.ts",
      "deploy/self-hosted/minddyctl",
      "lib/server/scheduled-job-runs.ts",
      "deploy/self-hosted/install.sh",
      "lib/use-admin-capabilities.ts",
      "lib/managed-services.ts",
      "lib/server/agent/models-catalog.ts",
      "components/admin/admin-git-section.tsx",
      "app/api/admin/git/route.ts",
      "components/git/git-availability.tsx",
      "components/admin/admin-models-rows.tsx",
      "components/admin/admin-usage-plans.tsx",
      "lib/server/instance-usage-plans.ts",
      "app/api/admin/usage-plans/route.ts",
      "app/api/admin/usage-plans/assignments/route.ts",
      "lib/server/usage.ts",
      "supabase/migrations/20270109200234_instance_usage_plans.sql",
      "components/admin/admin-push-section.tsx",
      "app/api/admin/push/route.ts",
      "lib/server/push/instance-vapid.ts",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts"
    ]
  },
  "review": {
    "revision": 38,
    "fact": "agent:claude-code (MIN-1160: #instance-health, the Server image row of the local instance's Updates section, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/view.ts, desktop/src/local-backend.ts and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded, mirrored from en revision 23: article text unchanged, labels checked against messages/it.json; instance-administration-flow recaptured in it and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate); agent:claude-code (MIN-1167: the Set up your instance step of an administrator's getting-started steps, its AI, Git and Email items, the dialogs it opens, the local list, the two-factor note and Later closing it for the whole instance, checked against components/first-run/instance-setup-step.tsx, components/first-run/onboarding-screen.tsx, lib/onboarding.ts, lib/server/instance-setup.ts, app/api/me/instance-setup/route.ts, messages/*.json and their tests; not walked through on a fresh instance; no figure affected; agent review, not human acceptance)",
    "language": "agent:claude-code (it MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-929 passage translated from en with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (it MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1131 routing passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-857 admin access and role passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1148 role passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it passaggi MIN-1146 sullo stato dell’istanza con le etichette del catalogo; riletto dall’agente; revisione dell’agente, non accettazione umana); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1167 instance setup section translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-15"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Usare la console di amministrazione dell’istanza"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/it/instance-administration-overview.webp",
      "alt": "Scheda Account con il numero di account e la ricerca di un account tramite email esatta.",
      "caption": "Account mostra il numero di account e la ricerca per il supporto; l’immagine proviene da un’istanza dimostrativa.",
      "revision": 38,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-models",
      "kind": "screenshot",
      "src": "/documentation/it/instance-administration-models.webp",
      "alt": "Scheda IA con una scheda per tipo di modello: modelli linguistici per attività semplici, standard e complesse, embedding, voce e decisioni.",
      "caption": "IA mostra i modelli di ogni tipo per tutta l’istanza, con un modello linguistico e un livello di ragionamento per difficoltà di attività. Per questa immagine non è stata modificata alcuna impostazione di modello o fornitore.",
      "revision": 38,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-instance",
      "kind": "screenshot",
      "src": "/documentation/it/instance-administration-instance.webp",
      "alt": "Variabili dell’istanza nella scheda Istanza, con l’origine di ogni variabile, una chiave Resend mascherata impostata qui e gli indirizzi degli amministratori presi dal file.",
      "caption": "Istanza mostra da dove viene ogni valore; i segreti mostrano solo gli ultimi caratteri. Questa cattura proviene da un’istanza self-hosted locale usa e getta.",
      "revision": 38,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "instance-administration-flow"
  ]
}
---

## Usare la console di amministrazione dell’istanza {#instance-administration}

Amministrare l’istanza è diverso da possedere un progetto. `ADMIN_EMAILS` elenca gli account confermati autorizzati lato server; anche `app_metadata.role=admin` firmato è una fonte valida. Sono richiesti `aal2`, MFA verificata e controlli aggiornati su account e sessione. Se questi controlli falliscono, l’accesso viene negato. Accedi, completa TOTP e apri `/admin`. Non alterare i ruoli nel database per aggirare MFA. La console e le API private rimangono `noindex`.

Un amministratore senza autenticazione a due fattori che apre `/admin` vede **Attiva l’autenticazione a due fattori per amministrare questa istanza** al posto della console; **Apri le impostazioni di sicurezza** porta all’[impostazione](/docs/accounts#account-security). Nel frattempo la voce di menu resta visibile. Un’eccezione: sull’istanza che l’app desktop installa sul tuo computer, l’app scrive `MINDDY_LOCAL_OWNER_ADMIN=1` in `.env.local`, e i suoi amministratori aprono la console senza secondo fattore. Il server tiene conto di questo valore solo nell’edizione self-hosted e quando `MINDDY_PUBLIC_APP_URL` è un indirizzo locale come `http://localhost:6463`; altrove lo ignora e lo segnala nei log. La scheda **Istanza** non può modificare questo valore.


![Scheda Account con il numero di account e la ricerca di un account tramite email esatta.](/documentation/it/instance-administration-overview.webp)

![Scheda IA con una scheda per tipo di modello: modelli linguistici per attività semplici, standard e complesse, embedding, voce e decisioni.](/documentation/it/instance-administration-models.webp)

## Configurare l’istanza dai primi passi {#instance-setup}

Su un’istanza self-hosted, i primi passi di un amministratore si aprono su **Configura la tua istanza**, dopo la pagina del profilo e prima del primo progetto. Il passaggio elenca IA, Git ed email, con un segno di spunta accanto a ciò che funziona già. **Configura**, oppure **Modifica** quando l’IA funziona, apre sopra il passaggio i fornitori dell’IA dell’istanza ([aggiungere i fornitori](/it/documentazione/instance-administration#ai-providers)). Sulla riga Git, l’interruttore **Relay di minddy** collega GitHub e GitLab tramite minddy; disattivato, mostra i campi dell’app GitHub e dell’applicazione GitLab proprie dell’istanza ([scegliere come si collega Git](/it/documentazione/instance-administration#git)). Disattivarlo chiede conferma appena l’istanza si è registrata presso il relay. **Configura** accanto all’email mostra la chiave Resend e i due mittenti; **Salva** li scrive e sceglie Resend. Un campo lasciato vuoto mantiene il suo valore. Un’IA aggiunta qui serve subito tutti gli account: il passaggio **Scopri Numo** segue quindi negli stessi primi passi. Git ed email si modificano qui solo se il file di ambiente imposta `MINDDY_CONFIG_OVERRIDES=1` ([modificare le variabili dell’istanza](/it/documentazione/instance-administration#instance-variables)); altrimenti le loro righe dicono solo se funzionano. Su un’istanza che apre solo il proprio computer, come quella installata dall’app desktop, l’elenco contiene solo IA e Git. Un amministratore che non ha attivato l’autenticazione a due fattori vede l’elenco senza alcun comando, con ciò che manca indicato come **Da configurare** e una nota che chiede di attivarla prima.

**Più tardi** passa al passaggio successivo; quando tutti gli elementi sono pronti, il pulsante diventa **Continua**. In entrambi i casi il passaggio si chiude per tutta l’istanza e non torna, né per quell’amministratore né per un altro. Le stesse impostazioni restano nella dashboard di amministrazione, nelle schede **IA** e **Istanza**. Gli account che non sono amministratori, e tutti gli account di minddy Cloud, non vedono mai questo passaggio.

## Usare i controlli disponibili {#panels}

La console ha quattro schede: **Account**, **Costi**, **IA** e **Istanza**. **Costi** resta nascosta quando l’istanza non condivide un’IA con i suoi account: compare su minddy Cloud e su un’istanza self-hosted con un’[IA dell’istanza](/docs/instance-configuration#instance-ai). I link alle vecchie schede Panoramica, Utenti, Finanze e Modelli aprono **Account**, **Costi** o **IA**. Regalare un piano dipende da una fatturazione configurata o da un override esistente. Un’istanza self-hosted senza fornitori commerciali non ottiene la fatturazione Cloud aprendo la console. Le modifiche amministrative riguardano l’intera istanza, non un progetto; verificale con account dimostrativi.

## Assistere un account {#accounts}

**Account** mostra quanti account ha l’istanza. Sotto, trova un account solo tramite il suo indirizzo email esatto con **Cerca account**. Aprilo per vedere lo stato di conferma della sua email, controllare o **Azzera**re il suo budget di utilizzo IA, oppure **Regala un piano** alla condizione sopra. Su un’istanza self-hosted con un’IA dell’istanza, l’account mostra anche il suo **Piano di utilizzo**, che puoi cambiare lì, e quanto ha speso questo mese rispetto al limite del piano. La scheda non mostra attività, iscrizioni, onboarding, numero di progetti né contenuti personali; apri un account solo per un’attività di supporto o di fatturazione.

**Ruolo di amministratore**, in un account aperto, gli dà il ruolo di amministratore con **Rendi amministratore** o glielo toglie con **Rimuovi ruolo**, dopo una conferma. L’istanza tiene sempre un amministratore: togliere il ruolo all’ultimo viene rifiutato. Cambiare un ruolo chiede il tuo codice a due fattori se non l’hai inserito negli ultimi minuti; sull’istanza locale dell’app desktop, se il tuo account non ha l’autenticazione a due fattori, l’app ti fa accedere di nuovo da sola. Un account il cui indirizzo è in `ADMIN_EMAILS` amministra l’istanza qualunque sia il suo ruolo; modifica quell’elenco nel file o nella scheda **Istanza**. Anche un nuovo amministratore deve attivare l’autenticazione a due fattori, tranne sull’istanza locale dell’app desktop.

## Seguire i costi dell’istanza {#costs}

**Costi** mostra quanto i fornitori di IA costano all’istanza, in dollari, come li fatturano, e si aggiorna da solo finché resta aperto. Scegli il periodo nel menu in alto a destra del pannello e restringi tutto con il pulsante **Filtri** accanto, per funzione, modello o fornitore, quando l’istanza ne usa più di uno, o per **Piano di utilizzo** quando l’istanza ha dei piani. Le chiamate effettuate con le chiavi personali dei membri non vengono mai registrate, quindi non compaiono qui. Su un’istanza self-hosted, questa scheda segue la spesa dell’IA dell’istanza; i [piani di utilizzo](#usage-plans) limitano quanto spende ogni account, e un tetto di credito su ogni chiave, presso il suo fornitore, limita l’intera istanza. Seguono quattro cifre, ognuna con la sua tendenza e la variazione rispetto al periodo precedente: spesa totale, richieste, token e costo per milione di token. OpenRouter restituisce il prezzo di ogni chiamata; gli altri fornitori no, quindi minddy calcola il prezzo delle loro chiamate dai token, alle tariffe che OpenRouter pubblica per lo stesso modello. Un modello che OpenRouter non elenca, per esempio quello di un endpoint compatibile con OpenAI, ha un prezzo sconosciuto. Sotto le cifre, una nota conta le chiamate calcolate così e quelle di prezzo sconosciuto, che la spesa esclude. Con più fornitori, **Fornitori più costosi** li ordina accanto alle funzioni e ai modelli. Poi vengono le funzioni e i modelli più costosi, quindi la spesa al giorno per modello e per famiglia di funzioni, le richieste al giorno per modello, **Ripartizione tra modelli** e le esecuzioni recenti, che si aprono sulle loro chiamate. **Ripartizione tra modelli** mostra, per le attività semplici, standard e complesse, la loro quota delle chiamate di testo, le loro richieste, le loro chiamate e la loro spesa, e i modelli usati da ciascuna; poi come è stata scelta la difficoltà di ogni richiesta (dal tipo di attività, dal modello di decisione o dalle regole fisse), come si ripartiscono le richieste a Numo classificate e quanto è costato classificarle, fatturato sotto la funzione **Classificazione delle attività**. Copre sempre tutto il periodo, qualunque siano i filtri. **Esporta i costi in CSV**, il pulsante accanto a **Filtri**, scarica la spesa al giorno, poi per funzione, per modello e per fornitore, con richieste, token, costo e le richieste di prezzo sconosciuto, per il periodo e i filtri mostrati. Ricavi, abbonamenti e margini non sono mostrati: la fatturazione Stripe si gestisce in Stripe. Le chiavi OpenRouter per account che nessun account usa più vengono eliminate ogni notte.

## Limitare gli account con i piani di utilizzo {#usage-plans}

Su un’istanza self-hosted con un’IA dell’istanza, **Piani di utilizzo**, in fondo a **Costi**, limita quanto ogni account spende sull’IA dell’istanza. Per impostazione predefinita non ce n’è nessuno, e ogni account usa l’IA dell’istanza senza limiti. **Nuovo piano** chiede un nome e un **Limite mensile (USD)**; disattiva **Accesso all’IA dell’istanza** per un piano che non ne dà. Assegna un piano a un account dalla sua scheda in [Account](#accounts), in **Piano di utilizzo**; **Illimitato** lo toglie. **Piano per i nuovi account** assegna un piano a ogni account creato da quel momento, e gli account esistenti mantengono il loro. Eliminare un piano rende illimitati i suoi account. minddy Cloud non ha piani di utilizzo: i suoi piani limitano la sua IA.

Un piano conta quanto l’account ha speso sull’IA dell’istanza dal 1° del mese (UTC), o dall’ultimo azzeramento del suo budget in **Account**. Un piano cambiato a metà mese mantiene la spesa del mese, quindi un limite più basso può fermare subito l’account. Raggiunto il limite, l’IA dell’istanza rifiuta le chiamate dell’account fino al mese successivo, nelle conversazioni, nelle routine e nelle automazioni come per Numo in background. Un piano senza accesso le rifiuta tutte. Le chiamate fatte con la chiave dell’account continuano a funzionare: minddy non le registra mai, quindi non contano mai. Neanche le chiamate con prezzo sconosciuto contano, quindi un piano non può limitare un fornitore che non pubblica i suoi prezzi.

Un account limitato vede quanto gli resta del limite in percentuale nella barra laterale, con il nome del piano e **Usa la mia chiave API**, mai l’importo. Un account illimitato non vede alcun indicatore. In **Costi**, il filtro **Piano di utilizzo** restringe le cifre agli account di un piano, o a quelli illimitati, secondo il piano che ogni account ha adesso; **Ripartizione tra modelli** e le esecuzioni recenti restano sull’intera istanza.

## Aggiungere i fornitori dell’IA dell’istanza {#ai-providers}

Su un’istanza self-hosted, **IA** si apre su **Fornitori**: i fornitori su cui funziona l’[IA dell’istanza](/docs/instance-configuration#instance-ai), per ogni account che non ha una propria chiave. **Aggiungi fornitore** offre gli stessi fornitori delle impostazioni IA dell’account: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen e **Generico (compatibile con OpenAI)**, che chiede anche l’indirizzo dell’endpoint. Il fornitore verifica la chiave prima del salvataggio: una chiave rifiutata non viene salvata, e una chiave salvata indica a quanti modelli linguistici, di embedding e di trascrizione dà accesso. Quando il fornitore non risponde, la chiave viene salvata e l’elenco indica che non è ancora confermata. **Modifica** sostituisce una chiave e **Rimuovi** toglie il fornitore dopo una conferma. Ogni modifica chiede il tuo codice a due fattori se non l’hai inserito negli ultimi minuti; sull’istanza locale dell’app desktop, se il tuo account non ha l’autenticazione a due fattori, l’app ti fa accedere di nuovo da sola. Gli altri amministratori vengono avvisati di ogni modifica, come per una [variabile dell’istanza](#instance-variables).

Le chiavi sono salvate cifrate, e l’elenco ne mostra solo i primi caratteri. Una chiave OpenRouter impostata nel file d’ambiente (`OPENROUTER_API_KEY`) compare come **Impostato nel file di configurazione**: **Modifica** la sostituisce con una chiave salvata qui, e si può rimuovere solo dal file. Le modifiche si applicano entro un minuto, senza riavvio. minddy Cloud non ha la scheda **Fornitori**.

## Scegliere i modelli {#models}

**IA** ha una scheda per tipo di modello. **Modelli linguistici** contiene tre modelli, uno per difficoltà di attività, e ogni attività di testo ne usa uno. **Attività semplici** serve per i titoli delle conversazioni, Smart Fill e i suoi titoli, Smart Assign, le decisioni sulle relazioni, lo smistamento eventi, il riepilogo della home, i messaggi di commit di merge e la pulizia delle dettature. **Attività standard** serve per la ricerca web, la mappatura degli import CSV, la revisione dei feedback e il riquadro delle domande della FAQ. **Attività complesse** serve per la scomposizione dei brief. Ogni richiesta a Numo, in una conversazione, un commento o una routine, viene classificata prima di essere eseguita: il [modello di decisione](#decision-model) la legge e sceglie semplice, standard o complessa. Quando non è sicuro, si usa la più impegnativa delle due difficoltà che ritiene più probabili. Una richiesta viene classificata come complessa solo se il modello di decisione le dà almeno il 35 % di probabilità e, per Numo in background, solo se ne è sicuro. Quando il modello di decisione non risponde entro 2,5 secondi o le decisioni passano per un modello linguistico, regole fisse decidono in base alla lunghezza della richiesta, agli allegati, alle skill scelte e alla formulazione, e in background scelgono sempre standard; una richiesta di poche parole va direttamente a queste regole. Ognuno dei tre selettori stabilisce anche il livello di ragionamento del suo modello, tra i livelli che quel modello offre; una richiesta a Numo gira al livello della sua difficoltà. La stessa scheda contiene **Turni in background al giorno**, che limita i turni che [Numo in background](/docs/numo#background) fa per un membro in 24 ore: 20 se vuoto, 0 per disattivare Numo in background per tutti; il file dei modelli non lo contiene né lo reimposta. **Embedding** stabilisce l’unico modello di embedding per ticket e feedback, **Voce** il modello di riconoscimento vocale e **Decisioni** il [modello di decisione](#decision-model). Nessuna attività ha un modello proprio. Un’istanza che aveva impostato un unico modello linguistico, o un modello predefinito di categoria, in una versione precedente continua a usarlo per le attività semplici: **Attività semplici** lo mostra, e salvare quel campo lo sostituisce. **Attività standard** e **Attività complesse** partono dal loro modello predefinito. Un livello di ragionamento impostato in una versione precedente vale per tutti e tre; salvarne uno cambia solo quello. **Chiavi personali** è chiuso in fondo: per ogni fornitore, contiene i modelli che la chiave di un membro usa quando il membro non ne ha scelto nessuno, con tre modelli linguistici, uno per difficoltà di attività. Per OpenAI, Anthropic e Google, ognuno di questi tre ha anche un livello di ragionamento; **Livello dell’istanza** segue il livello di questa scheda per quella difficoltà. L’unico modello linguistico di un fornitore impostato in una versione precedente riempie tutti e tre; salvarne uno cambia solo quello.

Su minddy Cloud e sull’IA dell’istanza di un’istanza self-hosted, ogni membro usa i modelli e i livelli di ragionamento della scheda **Modelli linguistici**, che i membri non possono cambiare. Una chiave personale dà a un membro la scelta di tre modelli linguistici, uno per difficoltà di attività, ognuno con il suo livello di ragionamento; servono Numo e ogni attività di testo di quel membro, classificate allo stesso modo. Una difficoltà lasciata sul predefinito dell’app usa il modello del fornitore in **Chiavi personali**; con una chiave OpenRouter, usa il modello di questa scheda per quella difficoltà, come minddy Cloud. Finché il membro non sceglie un livello, vale quello del fornitore in **Chiavi personali**, altrimenti quello di questa scheda per quella difficoltà.

Su un’istanza self-hosted, **Modelli linguistici**, **Embedding** e **Voce** iniziano con **Fornitore**, come nelle impostazioni IA dell’account: un fornitore per i tre modelli linguistici, uno per il modello di embedding e uno per il modello di trascrizione. Elenca i [fornitori](#ai-providers) dell’istanza che offrono quel tipo di modello, e i selettori sotto elencano i modelli di quel fornitore. Scegliere un altro fornitore riporta i modelli della scheda ai predefiniti di quel fornitore. Quando nessun fornitore dell’istanza offre quel tipo di modello, per esempio gli embedding con solo Anthropic, la scheda lo indica e non mostra alcun modello da scegliere. Quando il fornitore scelto viene rimosso, la scheda lo indica e i suoi modelli passano da un altro fornitore, con i predefiniti di quel fornitore, finché non scegli di nuovo. Il modello di decisione passa sempre da OpenRouter: senza OpenRouter, le decisioni vanno al modello linguistico delle **Attività semplici** e le regole fisse classificano le richieste a Numo.

## Esportare e importare la configurazione dei modelli {#models-file}

In alto a destra del pannello **IA**, **Esporta** scarica la configurazione dei modelli come file JSON con versione (formato `minddy.instance-models`): il modello di ogni tipo, il livello di ragionamento di ogni modello linguistico, il motore delle decisioni e i modelli predefiniti delle chiavi personali. Non contiene chiavi API né account. **Importa** legge un file del genere ed elenca ogni modifica prima di scrivere qualcosa; **Applica** le scrive tutte, o nessuna se un valore viene rifiutato, per esempio un modello che non è di decisione. Un’importazione sostituisce la configurazione: le impostazioni che il file omette tornano al valore predefinito. Un file di una versione precedente di minddy viene aggiornato al formato attuale: il suo unico modello linguistico, o il suo modello predefinito della categoria Assistente, riempie **Attività semplici**, il suo livello di ragionamento riempie i tre modelli linguistici, il modello linguistico di ogni fornitore delle chiavi personali riempie i tre di quel fornitore, il suo modello predefinito della categoria Embedding riempie quello di embedding, e i suoi modelli per attività, scorciatoie di instradamento e modelli consigliati vengono elencati e saltati. Un file di una versione più recente viene rifiutato finché l’istanza non viene aggiornata. Il file registra il fornitore dei modelli linguistici, del modello di embedding e del modello di trascrizione. Importata su un’istanza a cui manca quel fornitore, la scelta viene mantenuta, e i modelli passano da un altro fornitore con i suoi predefiniti finché il fornitore non viene aggiunto.

## Amministrare l’istanza con Numo {#numo}

In una conversazione Numo avviata da una sessione di amministratore, Numo può leggere i costi IA dell’istanza, con le stesse cifre e gli stessi filtri di **Costi**, leggere e modificare la configurazione dei modelli, visualizzare in anteprima e applicare un’importazione, anche di un file di configurazione allegato alla conversazione, trovare un account tramite il suo indirizzo email esatto, leggerne il piano e il budget di utilizzo IA, regalare o ritirare un piano e, su un’istanza self-hosted, leggere i [piani di utilizzo](#usage-plans) e assegnarne uno a un account. La sessione di amministratore viene verificata di nuovo prima di ognuna di queste azioni, e Numo ti fa confermare ogni modifica prima di eseguirla. Questi strumenti non restituiscono attività, progetti o contenuti di un altro account. Anche [Numo in background](/docs/numo#background) li riceve finché il tuo account è amministratore con l’autenticazione a due fattori attiva: legge da solo la configurazione dei modelli, i costi e i piani di utilizzo, e ogni altra azione richiede uno dei tuoi ricordi, che sostituisce la tua conferma. Le menzioni di @Numo, le routine e l’aiuto pubblico della documentazione non li ricevono mai.

## Controllare l’istanza e avviare operazioni {#instance-health}

La scheda **Istanza** si apre sullo stato dell’istanza. **Stato** mostra i servizi fermi o in errore e lo spazio libero su disco, con un avviso sotto il 10%. **Aggiornamenti** mostra la versione installata e, quando esce una release, **Aggiornamento disponibile** con le sue note di release e il pulsante **Aggiorna**, descritti in [Aggiornamenti dell’istanza](/it/documentazione/update-an-instance#minddyctl). Sull’istanza locale dell’app desktop, mostra la versione dell’app, **Immagine del server**, l’immagine con cui gira l’istanza e il suo identificativo quando è stata compilata su questo computer, e **Controlla gli aggiornamenti…**: l’istanza locale si aggiorna con l’app. **Funzionalità** elenca ciò che la configurazione attiva; una funzionalità incompleta nomina le variabili mancanti, ognuna collegata alla sua riga in **Variabili dell’istanza** quando quella sezione è attiva. **Backup** mostra l’ultimo backup e l’ultimo test di ripristino, **Attività pianificate** l’ultima esecuzione di ogni attività, e **Operazioni recenti** chi ha richiesto ogni operazione dalla scheda e come è finita.

Su un server installato con `minddyctl`, un agente del server scrive questo stato ogni minuto ed esegue le operazioni che la scheda richiede: **Aggiorna** in **Aggiornamenti**, **Esegui backup ora**, **Riavvia** in **Manutenzione** e **Avvia** accanto a **Diagnostica**, che esegue i controlli di `minddyctl doctor`. Ognuna chiede il tuo codice di autenticazione a due fattori se non l’hai inserito negli ultimi minuti, **Aggiorna** e **Riavvia** chiedono prima una conferma, e gira una sola operazione alla volta. L’agente accetta solo queste quattro operazioni, e l’app non ha mai accesso a Docker. Su un server installato prima di questa versione, esegui `sudo minddyctl agent install`. Fino ad allora, o quando l’agente non si fa sentire da cinque minuti, ogni sezione mostra il comando da eseguire sul server al posto del suo pulsante. Per sapere se è uscita una versione più recente, l’agente interroga GitHub al massimo ogni sei ore; `MINDDY_UPDATE_CHECK=0` in `/etc/minddy/minddyctl.conf` lo disattiva.

Sull’istanza locale dell’app desktop, **Riavvia** la riavvia tramite l’app; backup e diagnostica non sono ancora disponibili lì. minddy Cloud mostra solo **Funzionalità**.

**Attività pianificate** elenca ogni attività con l’ultima esecuzione, la prossima e, dopo un successo più recente, l’ultimo errore. Lo scheduler comunica ogni esecuzione all’app, quindi la sezione funziona allo stesso modo su un server e sull’istanza locale dell’app desktop. Se per 15 minuti non viene comunicata nessuna esecuzione, mostra **Nessuno scheduler è in esecuzione**; su un server indica il comando che mostra il log dello scheduler. Le esecuzioni perse nel frattempo vengono recuperate una volta quando lo scheduler riparte.

## Scegliere come si collega Git {#git}

**Git**, nella scheda **Istanza** di un'istanza self-hosted, mostra per GitHub e per GitLab se i nuovi collegamenti usano la tua app, il relay di minddy o niente. La riga **Relay di minddy** elenca cosa passa da minddy e cosa resta sull'istanza. Finché si usa il relay, **Registrazione presso il relay** indica se l'istanza è registrata: **Registra ora** la registra prima del primo collegamento e, dopo un errore, la riga indica la causa, per esempio un relay che non risponde, con **Riprova**. Su un'istanza non raggiungibile da internet, **Eventi in tempo reale** avvisa che i ticket sincronizzati e le menzioni di Numo fatte sulla forge non arrivano. Con `MINDDY_CONFIG_OVERRIDES=1`, l'interruttore **Relay di minddy** disattiva il relay dopo una conferma, o lo riattiva; senza questa variabile, la riga mostra la riga del file di ambiente che lo fa. Le impostazioni sono descritte in [Collegare Git ed esecuzione del codice](/docs/instance-configuration#git-and-code); minddy Cloud non ha la sezione **Git**.

Quando GitHub e GitLab non si possono collegare, le schermate di collegamento portano un amministratore a questa sezione e chiedono a un membro di rivolgersi all'amministratore dell'istanza.

## Controllare le notifiche push {#push}

**Notifiche push**, nella scheda **Istanza** di un'istanza self-hosted, mostra se i browser possono ricevere notifiche dall'istanza. I browser le ricevono direttamente dall'istanza: senza chiavi VAPID nel file di ambiente, l'istanza crea le proprie al primo avvio e le conserva nel suo database. **Browser** indica quali chiavi firmano le notifiche, o perché non ne può partire nessuna, per esempio un indirizzo che non è HTTPS. **Contatto fornito ai servizi push** mostra ciò che vedono i servizi push dei produttori di browser: `VAPID_SUBJECT` o, in sua assenza, l'indirizzo dell'istanza. **Rigenera** sostituisce le chiavi dell'istanza dopo una conferma e un codice a due fattori recente: i browser smettono di ricevere notifiche finché minddy non viene riaperto in ciascuno di essi, e gli altri amministratori ne vengono avvisati nella loro posta in arrivo. Le chiavi impostate nel file di ambiente si modificano solo lì. **App per iOS, macOS e Windows** ricorda che queste app non possono ricevere notifiche da un'istanza self-hosted. Le impostazioni sono descritte in [Configurare i provider completi](/docs/instance-configuration#configure); minddy Cloud non ha la sezione **Notifiche push**.

## Modificare le variabili dell’istanza {#instance-variables}

Su un’istanza self-hosted il cui file d’ambiente imposta `MINDDY_CONFIG_OVERRIDES=1`, la sezione **Variabili dell’istanza** della scheda **Istanza** cambia alcune delle sue variabili senza modificare il file: gli indirizzi degli amministratori, il fornitore e i mittenti email, le tue app GitHub e GitLab, le statistiche, il nome e l’indirizzo di contatto dell’istanza e la pubblicazione della configurazione dei modelli. La guida d’installazione chiede se consentirlo, e l’app desktop lo attiva per l’istanza che installa sul tuo computer. Solo il file lo attiva o lo disattiva; minddy Cloud non lo offre mai. Le chiavi dell’IA dell’istanza non sono variabili dell’istanza: aggiungile nella scheda **IA** ([aggiungere i fornitori](#ai-providers)), che questa sezione sia attiva o no.

![Variabili dell’istanza nella scheda Istanza, con l’origine di ogni variabile, una chiave Resend mascherata impostata qui e gli indirizzi degli amministratori presi dal file.](/documentation/it/instance-administration-instance.webp)

Il campo di ricerca sopra l’elenco trova una variabile per nome, etichetta o descrizione. Un valore salvato nella scheda sostituisce quello del file, e **Rimuovi** riporta il valore del file. Ogni variabile indica da dove viene il suo valore; i segreti mostrano solo gli ultimi caratteri. La maggior parte delle modifiche si applica entro un minuto; la scheda segnala quelle che si applicano dopo il riavvio dell’istanza, e un avviso sopra l’elenco propone allora **Riavvia**, o il comando da eseguire sul server. L’accesso al database, le chiavi di cifratura, l’indirizzo dell’app e i valori fissati in compilazione si impostano solo nel file, quindi un valore sbagliato nella scheda non ti blocca mai fuori: rimuovilo, oppure imposta `MINDDY_CONFIG_OVERRIDES=0` nel file per tornare ai suoi valori.

Salvare un segreto o gli indirizzi degli amministratori chiede il tuo codice a due fattori se non l’hai inserito negli ultimi minuti, e non puoi rimuovere il tuo indirizzo. Sull’istanza locale dell’app desktop, se il tuo account non ha l’autenticazione a due fattori, l’app ti fa accedere di nuovo da sola. Ogni modifica compare nella Posta in arrivo degli altri amministratori, compresi quelli con il ruolo di amministratore, e via email a tutti gli amministratori, te compreso, se l’istanza invia email. Salvare un valore invariato non registra nulla. Ogni variabile conserva le sue ultime versioni, con chi l’ha modificata e quando; **Ripristina** ne rimette una. I valori sono salvati nel database, cifrati quando la cifratura dello spazio di lavoro è attiva.

## Scegliere il modello di decisione IA {#decision-model}

In **IA**, **Decisioni**, **Modello di decisione** stabilisce l’unico modello di decisione che risponde a tutte le decisioni IA dell’istanza: Smart Assign, decisioni sulle relazioni, smistamento eventi e revisione dei feedback. Smart Fill lo salta e interroga direttamente il modello linguistico: nella scelta delle categorie il modello di decisione restava incerto sulla maggior parte dei ticket, e interrogarlo prima aggiungeva soprattutto una chiamata e un’attesa. Non esiste una scelta per progetto o funzione; un membro può scegliere un altro modello di decisione per la propria chiave OpenRouter nelle impostazioni IA. Il selettore elenca solo i modelli OpenRouter che pubblicano la capacità di decisione; i modelli di chat, embedding e trascrizione non compaiono mai. Il salvataggio prova il candidato con una decisione rappresentativa. Un modello che non è di decisione, rifiuta la richiesta, restituisce una risposta non valida o impiega più di 5 secondi viene rifiutato, e il modello attuale resta in uso. Quando il catalogo non può essere caricato, ogni modifica viene rifiutata. Le istanze self-hosted la cui IA dell’istanza non ha OpenRouter tra i fornitori non hanno un catalogo delle decisioni e mantengono il predefinito, Jev.

**Usa un modello linguistico per le decisioni**, nella stessa scheda, manda invece ogni decisione al modello linguistico delle **Attività semplici** e nasconde **Modello di decisione**. È il predefinito di ogni membro, che può scegliere diversamente nelle proprie [impostazioni IA](/docs/ai-settings-and-usage#ai-keys-and-models). Attivalo quando la tua istanza non ha alcun modello di decisione disponibile, per esempio un’istanza self-hosted senza IA dell’istanza i cui membri usano le proprie chiavi.

Le nuove decisioni usano il modello salvato entro circa un minuto su ogni processo server. Quando il modello fallisce o risponde sotto la soglia di confidenza, la decisione ripiega sul modello linguistico. La soglia è stata calibrata su Jev e gli altri modelli di decisione distribuiscono la confidenza in modo diverso: dopo un cambio, verifica la concordanza per modello nella vista `ai_decision_evaluations_weekly` del database. Le righe di utilizzo registrano il modello che ha risposto.

## Configurare le relazioni di Smart Fill {#smart-fill-relations}

Dopo il salvataggio di un ticket, Smart Fill può indicizzarlo e collegarlo ai ticket correlati. **Modello di embedding**, in **IA**, **Embedding**, trasforma titolo e descrizione dei ticket, e i feedback, in vettori. Il predefinito è `openai/text-embedding-3-small`. Cambiarlo avvia una nuova versione dell’indice: vettori vecchi e nuovi non vengono mai confrontati. Il job orario `/api/cron/issue-index` indicizza poi i ticket esistenti, 100 per esecuzione, e li addebita al proprietario di ogni progetto; non crea mai relazioni. Lo stesso modello trasforma ogni query della ricerca per significato in un vettore, con le impostazioni del fornitore IA del membro che cerca, e le query vengono confrontate solo con i vettori della versione attuale dell’indice. Finché un ticket non viene reindicizzato, la ricerca dei ticket correlati e la ricerca per significato lo trovano solo per le sue parole. Lo stesso job cifra i vettori salvati in chiaro appena il loro progetto viene cifrato. Le decisioni sulle relazioni usano il [modello di decisione](#decision-model) e ripiegano sul modello linguistico quando fallisce o è incerto.

I campi di embedding e di trascrizione rifiutano al salvataggio un modello della famiglia sbagliata, per esempio un modello di chat in un campo di embedding, e il modello attuale resta in uso. Questo controllo richiede il catalogo della piattaforma: se non può essere caricato, come su un’istanza self-hosted senza IA dell’istanza, la scelta non può essere verificata e viene accettata. Per i membri che eseguono le automazioni con la propria chiave, i valori predefiniti per provider includono `issue_embedding_model`: `text-embedding-3-small` per OpenAI e `gemini-embedding-001` per Google.

## Mantenere responsabilità operative {#responsibilities}

Rimangono tue responsabilità privilegi minimi, recupero MFA, segreti, backup, conservazione, incidenti e costi. La console non sostituisce il ripristino di database e Storage né la configurazione SMTP. Se l’accesso viene rifiutato, controlla email confermata, allowlist, MFA e sessione prima di cambiare la configurazione. Una sessione revocata o un account bloccato non conserva i privilegi grazie a un JWT ancora valido. Evita screenshot con dati privati di altri utenti, fattori MFA o dettagli finanziari.
