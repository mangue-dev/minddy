---
{
  "id": "self-hosted-diagnostics",
  "locale": "it",
  "title": "Diagnostica dell’istanza",
  "shareHighlights": [
    {
      "text": "Diagnostica",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnostica un’istanza minddy self-hosted: esegui il doctor in sola lettura dalla release installata e associa ogni sintomo a un controllo sicuro.",
  "topic": "Gestire un’istanza",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "scripts/self-hosting-doctor.mjs",
      "docs/self-hosting.md",
      "docs/self-hosting-clean-room.md",
      "deploy/self-hosted/scheduler.mjs",
      "lib/instance-alerts.ts",
      "lib/server/instance-ops/alerts.ts",
      "lib/server/instance-ops/alert-messages.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1294: new #alerts section, checked against lib/instance-alerts.ts, lib/server/instance-ops/alerts.ts and lib/server/instance-ops/alert-messages.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1178 lot: translated from English revision 12; see the English fact for sources); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (it MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-857 doctor passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Diagnosticare un’installazione self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Diagnosticare un’installazione self-hosted {#self-hosted-diagnostics}

Esegui il doctor di sola lettura dalla release installata con il suo ambiente protetto. Per `--mode full` passa il Compose upstream; per managed fornisci la connessione del provider. Il doctor controlla compatibilità, configurazione, container, DNS, TLS, applicazione, disco (directory di distribuzione e directory dati di Docker) e scheduler. Le verifiche di database, migrazioni e Storage richiedono una connessione. Il rapporto oscura i segreti, ma devi comunque controllarlo prima di condividerlo. La salute dei servizi non prova consegna email, decifratura o recupero dei file.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Ricevere un avviso in caso di problemi {#alerts}

minddy controlla il proprio server e avverte tutti gli amministratori quando qualcosa non va, e di nuovo quando tutto torna alla normalità: una notifica nella posta in arrivo, con il suo avviso push, e un’email se l’istanza [invia email](/it/documentazione/instance-configuration#optional-providers). Ogni problema invia un solo avviso, per quanto duri.

| Avviso | Inviato quando |
| --- | --- |
| Disco | Meno del 10% del disco è libero. |
| Memoria | Meno del 10% della memoria è disponibile per circa dieci minuti. |
| Servizio | Nessun container di un servizio funziona da circa cinque minuti. Un aggiornamento in corso non conta. |
| Backup giornaliero | L’ultimo backup non è riuscito o ha più di 30 ore. |
| Modifiche dopo il backup | Con i [backup continui](/it/documentazione/backups-and-restoration), una modifica aspetta l’invio da più di dieci minuti. |
| Attività pianificate | Da 15 minuti non viene comunicata nessuna esecuzione. |
| Agente del server | L’agente non risponde da cinque minuti. |

minddy controlla ogni cinque minuti, quindi un avviso, o il ritorno alla normalità, può richiedere fino a dieci minuti in più. Senza l’agente del server vengono controllate solo le attività pianificate. Anche un servizio che hai fermato di proposito invia un avviso.

Gli avvisi partono dal server stesso. Se l’intero server, la sua rete o il suo database non funziona, non viene inviato nulla: controlla l’indirizzo dell’istanza da un’altra macchina se vuoi sapere anche questo.

Gli avvisi sono attivi per impostazione predefinita. Per disattivarli per tutti gli amministratori, apri la scheda **Istanza** della dashboard di amministrazione e disattiva **Avvisa gli amministratori** sotto **Avvisi**. Le categorie delle impostazioni dell’account non hanno effetto su di loro.

## Associare sintomi e controlli {#symptoms}

Se dopo un ripristino ricevi molti 401, verifica che JWT, chiavi anon e service-role appartengano allo stesso stack. Per upload falliti o 404 confronta policy, record, byte e chiavi. Se mancano relazioni, conserva il primo errore di migrazione e controlla spazio, lock e URL del database; ripeti il bootstrap dopo aver corretto la causa. Non segnare manualmente come applicate migrazioni fallite. Per Realtime controlla publication, JWT, WebSocket e log. Per cron inattivo o 401 verifica in privato scheduler, origine e `CRON_SECRET`. `docker compose logs scheduler` mostra una riga per chiamata con la route, il codice HTTP e la durata, e il motivo quando una chiamata fallisce. Se il controllo di compatibilità della versione fallisce, confronta `MINDDY_RELEASE` con una voce di `deploy/self-hosted/compatibility.json` e `MINDDY_IMAGE` con quella voce o con il digest immutabile verificato. Il programma di installazione copia `MINDDY_RELEASE` dal modello di distribuzione.

## Preservare il recupero {#recovery}

Correggi Docker, CLI o valori API e ripeti l’installer idempotente mantenendo l’ambiente esistente. Dopo una correzione delle URL runtime, ricrea l’applicazione senza ricompilare OCI. Non cancellare bucket pieni, dati o chiavi radice per eliminare un avviso. Le funzionalità opzionali disattivate possono essere normali. Il doctor legge solo il file d’ambiente. Quando quel file imposta `MINDDY_CONFIG_OVERRIDES=1`, un valore salvato nella scheda **Variabili** della dashboard di amministrazione sostituisce quello del file. Il doctor lo segnala allora nei risultati che un valore simile può cambiare e riporta un `ADMIN_EMAILS` mancante come avviso anziché come errore. Controlla quella scheda prima di cambiare un servizio opzionale nel file; vedi [modificare le variabili dell’istanza](/docs/instance-administration#instance-variables). Condividi release, profilo, orari, codici e log depurati; escludi password, token, header `Authorization`, cookie, URL private e contenuti degli utenti.

Il doctor controlla anche l’autenticazione a due fattori, che serve agli amministratori prima di aprire la dashboard di amministrazione. Fallisce quando `GOTRUE_MFA_TOTP_ENROLL_ENABLED` o `GOTRUE_MFA_TOTP_VERIFY_ENABLED` vale `false` nel file d’ambiente o in un file Compose; rimuovi l’impostazione e riavvia il servizio di autenticazione. Avvisa quando il file imposta `MINDDY_LOCAL_OWNER_ADMIN` su un’istanza il cui indirizzo dell’app non è locale: quel valore vale solo per l’istanza locale dell’app desktop e il server lo ignora altrove, quindi rimuovilo.



Se il primo download si interrompe con un lungo log di avanzamento e senza errori del registro, l’installer v0.11.0 può aver superato il buffer di output del sottoprocesso. Gli installer successivi scaricano in modalità silenziosa con un buffer più ampio e, se l’output lo supera comunque, si fermano con un’istruzione esplicita. In entrambi i casi esegui `compose pull --quiet` nel contesto Compose esatto dell’installazione, poi ripeti lo stesso installer con `--skip-pull` per usare le immagini locali, conservando l’ambiente. Questo non risolve errori del registro né firme non valide.

Se la compilazione offline segnala una versione `jose` diversa, fermati. Gli strumenti di v0.11.0 richiedono 6.2.3, mentre la dipendenza diretta bloccata risolve 6.2.12; ottieni una combinazione corretta di release e strumenti prima di accettare quell’installazione. Nelle release successive il riferimento fissato corrisponde alla dipendenza bloccata, quindi una differenza indica che `pnpm install --frozen-lockfile` non è terminato in quel checkout. Non allentare silenziosamente il controllo d’identità.


Anche il runner OCI v0.11.0 non si avvia: `agent-runner-storage.mjs` manca dall’immagine runtime, quindi l’applicazione non diventa mai integra. Le release successive rimuovono questo runner e le sue sandbox di codice. Aggiorna a una di queste release invece di montare file del runner o indebolire l’isolamento dei container.
