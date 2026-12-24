---
{
  "id": "backups-and-restoration",
  "locale": "it",
  "title": "Backup e ripristino",
  "shareHighlights": [
    {
      "text": "Backup",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Eseguire il backup di un server minddyctl senza fermarlo e ripristinarlo sullo stesso server o su uno nuovo, oppure conservare a mano database, Storage, configurazione e chiavi e ripristinarli su una destinazione vuota.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H11",
    "H12",
    "H14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "content/knowledge/self-hosting-operations.md"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-654: #minddyctl-continuous and #minddyctl-restore-moment, checked against deploy/self-hosted/minddyctl, compose.continuous.yml and continuous-backup.mjs; turned on, restored to a chosen moment, restored to the last change and restored from an archive on a disposable server; no screenshot in scope); agent:claude-code (MIN-1222: the restore sequence compiles the offline main function only for a release up to 0.50 and no longer starts imgproxy, checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: new minddyctl section checked against deploy/self-hosted/minddyctl, install.sh, scripts/self-hosting-ops.mjs and scripts/self-hosting-backup.mjs, their unit tests with stub commands and the CI integration test that backs up, restores and verifies against the Supabase CLI stack; no backup or restore run on a real server; no screenshot in scope); agent:claude-code (MIN-1143: example MINDDY_ENV_FILE aligned on the installer default /etc/minddy/minddy.env from scripts/self-hosting-install.mjs; command change only; no screenshot in scope); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, translated from en in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (it MIN-1145 new minddyctl section translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (it MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "update-an-instance"
  ],
  "aliases": [
    "back-up-the-reference-instance",
    "self-hosting-operations",
    "logical-and-provider-backups",
    "restore-and-roll-back"
  ],
  "tags": [
    "Backup e ripristino di un server installato con minddyctl",
    "Eseguire un backup a freddo del profilo full su file",
    "Creare backup logici o gestiti dal provider",
    "Ripristinare un insieme completo su una destinazione vuota",
    "Ripristinare un insieme completo su destinazione vuota"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/it/restore-and-roll-back-flow.svg",
      "alt": "Schema: Backup completo esterno verificato. Destinazione vuota isolata e versioni uguali. Ripristinare database, byte e chiavi insieme. Verificare account, contenuti e file prima di aprire.",
      "caption": "Segui le fasi in questo ordine. Backup completo esterno verificato. Destinazione vuota isolata e versioni uguali. Ripristinare database, byte e chiavi insieme. Verificare account, contenuti e file prima di aprire.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Backup completo esterno verificato"
          },
          {
            "title": "Destinazione vuota isolata e versioni uguali"
          },
          {
            "title": "Ripristinare database, byte e chiavi insieme"
          },
          {
            "title": "Verificare account, contenuti e file prima di aprire"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "restore-and-roll-back-flow"
  ]
}
---

Un backup recuperabile comprende database, byte di Storage, configurazione e chiavi corrispondenti. Scegli la procedura fisica del profilo full oppure quella logica o del provider in base alla tua installazione. Il ripristino richiede una destinazione vuota e sostituisce i suoi dati; prova l’insieme completo prima di affidarti alla copia.

## Backup e ripristino di un server installato con minddyctl {#minddyctl}

Un server installato con [un solo comando](/it/documentazione/installation#one-command) esegue il proprio backup ogni notte senza fermarsi. Ogni backup è un archivio cifrato che contiene il database, i file di Storage, la configurazione di `/etc/minddy` e le chiavi che aprono i dati: `MINDDY_DATA_ROOT_KEY` e il segreto JWT. Il database viene letto da un unico snapshot: il tuo team continua a lavorare durante il backup e l’archivio corrisponde a un solo istante. Le procedure delle sezioni seguenti restano valide per le istanze installate dai sorgenti e come ultima risorsa.

### Eseguire un backup ora {#minddyctl-backup}

```bash
sudo minddyctl backup
```

L’archivio viene scritto in `/var/lib/minddy/backups`. Il suo nome riporta la data e la release che l’ha creato, per esempio `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Imposta `MINDDY_BACKUP_DIR` in `/etc/minddy/backup.env` per scriverlo altrove. Prima di iniziare, il backup controlla lo spazio libero e si ferma se il disco non può contenere circa il doppio del database più i file di Storage. Un backup non riuscito termina con un codice diverso da zero, mostra il motivo e lo registra in `/var/lib/minddy/status/backup.json`. I backup pianificati scrivono anche in `journalctl -u minddy-backup`.

Con il profilo managed, l’archivio contiene solo la configurazione e le chiavi. Il database e i file restano nel tuo progetto Supabase: per loro affidati ai suoi backup.

### Conservare la passphrase {#minddyctl-passphrase}

Gli archivi sono cifrati con una passphrase (AES-256-GCM, con una chiave derivata con scrypt). Il programma di installazione te la chiede, o ne genera una se premi Invio, e la salva in `/etc/minddy/backup.passphrase` con modalità `0600`. Conservane una copia fuori dal server, per esempio in un gestore di password. Senza di essa nessuno può leggere un archivio, e un ripristino su un nuovo server ne ha bisogno. Per cambiarla:

```bash
sudo minddyctl backup passphrase
```

I nuovi archivi usano la nuova passphrase. Quelli precedenti mantengono la vecchia: conservala finché non scadono.

### Pianificazione, conservazione e copia fuori dal server {#minddyctl-schedule}

L’installazione attiva un backup giornaliero alle 03:30 con il timer systemd `minddy-backup.timer`. Può partire fino a 10 minuti più tardi e viene eseguito all’avvio successivo se a quell’ora il server era spento. Per cambiare l’orario, disattivarlo o vedere la prossima esecuzione:

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

Su un host senza systemd, avvia `minddyctl backup` dal tuo pianificatore. Dopo ogni backup, minddy conserva l’archivio più recente di ciascuno degli ultimi 7 giorni che ne hanno uno e di ciascuna delle ultime 4 settimane, ed elimina gli altri. Imposta `MINDDY_BACKUP_KEEP_DAILY` e `MINDDY_BACKUP_KEEP_WEEKLY` in `/etc/minddy/backup.env` per conservarne di più o di meno.

Questi archivi stanno sul disco del server e vanno persi con esso. Per copiare ogni archivio in un bucket compatibile con S3, aggiungi la destinazione a `/etc/minddy/backup.env`:

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

L’indirizzo deve usare `https://`. Se la copia non riesce, il backup non riesce. La conservazione elimina solo gli archivi sul server: imposta una regola di scadenza sul bucket per le copie.

### Inviare ogni modifica al bucket {#minddyctl-continuous}

Con il profilo completo, minddy può anche inviare le modifiche al bucket per tutta la giornata. Se il server va perso, al database mancano al massimo circa 5 minuti di modifiche invece di un giorno, e puoi riportarlo a un momento scelto. Imposta i valori `MINDDY_BACKUP_S3_` qui sopra, poi attivalo:

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` scarica WAL-G da GitHub, controlla che il bucket accetti un file cifrato, poi riavvia il database: minddy non risponde per circa 20 secondi. Il server invia quindi le modifiche del database almeno ogni 5 minuti, i nuovi file di Storage ogni ora e una copia del database ogni notte. Tutto viene cifrato prima di lasciare il server.

Esegui `sudo minddyctl backup` subito dopo l’attivazione e conserva quell’archivio e la sua passphrase fuori dal server. L’archivio contiene la chiave che apre il contenuto del bucket, e un ripristino su un nuovo server parte da un archivio: mantieni quindi anche il backup giornaliero.

minddy conserva almeno gli ultimi 21 giorni ed elimina ciò che è più vecchio. Per cambiare questa durata, imposta `MINDDY_BACKUP_CONTINUOUS_DAYS` in `/etc/minddy/backup.env`, da 7 a 365, poi esegui `sudo minddyctl up`. Se il bucket ha una regola di scadenza, limitala agli archivi, il cui nome inizia con `minddy/minddy-` con il prefisso qui sopra. Una regola che copre anche la cartella `continuous/` rende impossibili i ripristini.

Finché il bucket non risponde, le modifiche restano in attesa sul disco del server: fino a 5 GB al giorno su un server poco attivo, di più su uno molto usato. La scheda **Istanza** dell’amministrazione mostra **In ritardo** quando una di esse aspetta da più di dieci minuti.

### Verificare un archivio {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

La verifica decifra l’archivio e controlla lo SHA-256 di ogni file. Ripristina il database in un container PostgreSQL usa e getta senza accesso alla rete, confronta le tabelle e il loro numero di righe con l’archivio e controlla l’ultima migrazione. Poi apre un campione delle chiavi dati salvate con la `MINDDY_DATA_ROOT_KEY` archiviata. L’istanza in esecuzione non viene toccata. Il risultato viene scritto in `/var/lib/minddy/status/verify.json`. Verifica un archivio dopo il primo backup pianificato e dopo ogni cambio di passphrase.

### Ripristinare sullo stesso server {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Digita `RESTORE` per confermare, oppure aggiungi `--yes` in uno script. minddy si ferma durante il ripristino e le modifiche fatte dopo il backup vanno perse. Il comando controlla l’archivio prima di cambiare qualsiasi cosa. Sposta il database e i file di Storage attuali in `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` e conserva la configurazione attuale come `/etc/minddy/minddy.env.before-restore-<date>`. Poi avvia un nuovo database, applica le migrazioni fino all’ultima dell’archivio, carica tutte le righe in un’unica transazione e confronta il numero di righe con l’archivio. Infine applica le migrazioni più recenti, rimette a posto i file di Storage e avvia minddy. Elimina le cartelle `before-restore` dopo aver controllato l’istanza.

Il ripristino rifiuta un archivio creato da una release di minddy più recente o con un’altra versione di Supabase. Ripristinalo con la release indicata nel nome del file, poi aggiorna.

### Tornare a un momento scelto {#minddyctl-restore-moment}

Con i [backup continui](#minddyctl-continuous), indica una data e un’ora con il fuso orario, `Z` per UTC o uno scarto come `+01:00`, oppure `latest` per l’ultima modifica:

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Tutte le modifiche fatte al database dopo quel momento vanno perse. minddy resta in funzione durante il download e si ferma mentre riapplica le modifiche. I file di Storage eliminati da allora tornano al loro posto e quelli aggiunti da allora restano. Il database sostituito viene messo da parte in `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>`: elimina quella cartella dopo aver controllato l’istanza. Se le modifiche non possono essere riapplicate, torna il database attuale.

Su un nuovo server con la stessa architettura di processore, ripristina prima un archivio, come descritto più avanti. Alla fine, il comando mostra il comando `minddyctl restore --to latest --from` che riapplica le modifiche fatte dopo quell’archivio.

Dopo un ripristino, i backup proseguono in una nuova cartella sotto `continuous/` nel bucket. Elimina tu la cartella precedente quando non ti serve più tornare a un momento che copre.

### Ripristinare su un nuovo server {#minddyctl-new-server}

Usa questa procedura quando il server è perso o per spostare minddy su un altro server. Copia l’archivio e il file della passphrase sul nuovo server, per esempio in `/root`. Poi installa la release indicata nel nome dell’archivio con `--restore`, invece di rispondere alle domande di installazione:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

Il programma di installazione verifica e colloca la release come per un’installazione, poi ripristina la configurazione, il database e i file. La passphrase diventa quella di questo server e il backup giornaliero viene attivato. La configurazione ripristinata mantiene l’indirizzo dell’istanza: punta il suo nome DNS al nuovo server, e Caddy ottiene il certificato appena il nome viene risolto. Accedi e scarica un allegato prima di aprire l’istanza al tuo team.

## Eseguire un backup a freddo del profilo full su file {#back-up-the-reference-instance}

Su un server installato con minddyctl usa invece [`minddyctl backup`](#minddyctl-backup): lì questo backup a freddo resta l’ultima risorsa. Questa procedura Linux riguarda solo il profilo full con lo Storage filesystem della distribuzione Supabase ufficiale fissata dalla matrice. Il ripristino fisico richiede la stessa architettura e l’esatta immagine PostgreSQL. Per managed, S3 e installazioni dai sorgenti usa il percorso logico o del provider. Annuncia l’interruzione delle scritture e ferma anche i worker esterni. Scegli una destinazione cifrata, sufficientemente capiente e fuori dai dati attivi. Non eseguire mai `down --volumes` sulla fonte. La copia comprende database, Auth, metadati e byte Storage, migrazioni, policy, chiavi Vault, configurazione e identità delle versioni.

### Impostare il contesto Compose installato {#context}

Sostituisci i percorsi e la release dell’esempio con quelli dell’istanza installata. Imposta `MODE=full` e conserva l’eventuale override di ripristino in ogni comando Compose. Usare soltanto il Compose upstream omette l’overlay e l’ambiente minddy. Non eseguire il file di ambiente come codice shell e non stamparlo. La sequenza seguente ferma tutti i servizi prima di copiare i file PostgreSQL.

```bash
set -euo pipefail
export MODE=full
export CURRENT_RELEASE_DIR=/srv/minddy/releases/vX.Y.Z
export SUPABASE_DIR=/srv/minddy/supabase
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
compose() {
  local files=()
  if [ "$MODE" = full ]; then
    files+=(-f "$SUPABASE_DIR/docker/docker-compose.yml")
  fi
  files+=(-f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.$MODE.yml")
  if [ -n "${RESTORE_OVERRIDE:-}" ]; then
    files+=(-f "$RESTORE_OVERRIDE")
  fi
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
compose ps
```

### Completare e verificare il backup {#backup}

Esegui la copia seguente mentre le scritture sono ferme. Registra codice e immagini, archivia i dati e il volume `db-config` e conserva i file di deployment e l’ambiente protetto. Se non trovi `db-config`, interrompi la procedura. Conserva gli asset verificati, i digest OCI e l’immagine database per digest. Poiché il backup comprende sia la chiave radice sia i dati cifrati, la sua riservatezza dipende dalla cifratura esterna e dai controlli di accesso.

```bash
export BACKUP_DIR="$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR"
compose ps --format json > "$BACKUP_DIR/services.json"
compose images --format json > "$BACKUP_DIR/images.json"
git -C "$CURRENT_RELEASE_DIR" rev-parse HEAD > "$BACKUP_DIR/source-commit.txt"
git -C "$SUPABASE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
DB_CONTAINER="$(compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
test -n "$DB_CONFIG_VOLUME"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/postgres-image-id.txt"
STORAGE_CONTAINER="$(compose ps -q storage)"
test -n "$STORAGE_CONTAINER"
STORAGE_VOLUME="$(docker inspect "$STORAGE_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/storage"}}{{.Name}}{{end}}{{end}}')"
compose stop
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
if [ -n "$STORAGE_VOLUME" ]; then
  docker run --rm --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$STORAGE_VOLUME,dst=/objects,readonly" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /objects . \
    > "$BACKUP_DIR/storage-volume.tar.gz"
fi
tar -C "$CURRENT_RELEASE_DIR" -czf "$BACKUP_DIR/deployment.tar.gz" deploy/self-hosted
if [ -n "${RESTORE_OVERRIDE:-}" ]; then
  install -m 0600 "$RESTORE_OVERRIDE" "$BACKUP_DIR/source-volume-override.yml"
fi
sudo chown "$(id -u):$(id -g)" "$BACKUP_DIR/supabase-docker.tar.gz"
(
  cd "$BACKUP_DIR"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --check SHA256SUMS
)
```

### Verificare il risultato {#verify}

Copia l’insieme sigillato su un disco o host indipendente e verifica `SHA256SUMS` sulla destinazione. Una seconda copia sullo stesso host non protegge dalla perdita dell’host. Conserva separatamente i certificati TLS se la tua politica lo richiede. Se stai eseguendo solo un backup, riavvia con `compose up -d --wait` dopo la verifica. Prima di affidarti alla copia, ripristinala su una destinazione vuota e isolata, accedi con MFA e controlla ticket e allegati con gli stessi SHA-256. Conserva anche le chiavi storiche.


Il comando di backup a freddo rileva anche un volume con nome per Storage su filesystem e ne archivia i byte separatamente. Un bind mount rimane incluso in `supabase-docker.tar.gz`. Nessuno dei due casi copre un backend S3 o gestito da un fornitore.

## Creare backup logici o gestiti dal provider {#logical-and-provider-backups}

Per installazioni dai sorgenti, database gestiti e Storage personalizzato, associa comandi di database, byte e proxy alla stessa istanza. `self-host:backup`, `self-host:update` e `self-host:restore` sono controlli preliminari di sola lettura: non eseguono queste operazioni. Un backup completo conserva PostgreSQL con auth, storage e storia delle migrazioni, byte grezzi dei file, configurazione, chiavi e identità esatte di minddy e Supabase allo stesso punto, senza scritture concorrenti.

### Supabase gestito da un provider {#provider}

Per Supabase gestito registra progetto, versione database, identificatore del backup o snapshot e punto di recupero. Chiudi minddy, worker e scritture pianificate; usa poi i controlli di coerenza o manutenzione supportati dal provider per le scritture dirette di Auth, PostgREST e Storage. Se non sono disponibili, documenta il limite: fermare soltanto l’applicazione non basta. Usa gli export SQL seguenti solo se ruolo database e provider li supportano, includendo Auth, metadati Storage, storia delle migrazioni e policy gestite. Conserva separatamente i byte grezzi degli oggetti tramite export supportato o snapshot immutabile del backend. Conserva ambiente protetto e chiavi minddy, oltre alle impostazioni Auth/SMTP, URL, proxy e job sotto il tuo controllo. Ruoli di piattaforma e chiavi `pgsodium` possono appartenere al provider: non presentarli come file locali. I blocchi seguenti con `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` e tar filesystem riguardano solo un backend controllato dall’operatore. Valida il ripristino completo in un progetto vuoto separato prima di affidarti alla copia. Per questa revisione non è stato eseguito alcun backup o ripristino del provider.

### Bloccare scritture ed esportare SQL {#outage}

Chiudi l’applicazione, i worker, lo scheduler e l’API pubblica. Fermare solo il server web lascia aperte le scritture di PostgREST e Storage. Imposta `SUPABASE_DB_URL` in privato, `FROM_TAG` sul tag della release attualmente installata e scegli una `BACKUP_DIR` nuova e cifrata. Esporta SQL con gli strumenti della versione installata. Ogni file SQL deve essere non vuoto; `data.sql` deve contenere le istruzioni `COPY` per `auth.users`, `storage.objects` e le tabelle dell’applicazione. L’export ordinario omette la storia delle migrazioni: servono i due export separati mostrati. Conserva anche le policy gestite di Storage e Realtime.

```bash
set -euo pipefail
export MINDDY_REPO=/srv/minddy/source
export MINDDY_CURRENT_DIR=/srv/minddy/current
export SUPABASE_COMPOSE_DIR=/srv/supabase/docker
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
export FROM_TAG=v0.11.0
```

```bash
export BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)-${FROM_TAG}"
export BACKUP_DIR="$BACKUP_ROOT/$BACKUP_ID"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR/database" "$BACKUP_DIR/config"
git -C "$MINDDY_CURRENT_DIR" rev-parse HEAD > "$BACKUP_DIR/minddy-commit.txt"
git -C "$MINDDY_CURRENT_DIR" describe --tags --always --dirty > "$BACKUP_DIR/minddy-version.txt"
cd "$SUPABASE_COMPOSE_DIR"
git -C "$SUPABASE_COMPOSE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
docker compose images > "$BACKUP_DIR/supabase-images.txt"
docker compose ps > "$BACKUP_DIR/supabase-services.txt"
```

```bash
cd "$MINDDY_REPO"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/data.sql" --use-copy --data-only \
  -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_data.sql" --use-copy --data-only \
  --schema supabase_migrations
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At \
  -f scripts/export-managed-policies.sql \
  > "$BACKUP_DIR/database/managed_policies.sql"
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc "
  select jsonb_build_object(
    'auth.users', (select count(*) from auth.users),
    'public.projects', (select count(*) from public.projects),
    'public.issues', (select count(*) from public.issues),
    'public.attachments', (select count(*) from public.attachments),
    'storage.buckets', (select count(*) from storage.buckets),
    'storage.objects', (select count(*) from storage.objects)
  )::text
" > "$BACKUP_DIR/database/counts.json"
```

### Conservare byte e configurazione {#bytes}

Se gestisci uno Storage filesystem, ferma storage e `imgproxy` dopo l’export SQL e archivia la directory preservando proprietari numerici, ACL e attributi estesi. Su S3 crea uno snapshot o una versione immutabile dei byte grezzi. Non ripristinare tramite `/storage/v1/s3`, che crea metadati in conflitto con quelli ripristinati. Il provider controlla ruoli e file di piattaforma: usa la sua procedura supportata e registrane la portata. Copia in privato configurazione minddy e Supabase, proxy, job, template Auth, SMTP ed eventuale chiave radice `pgsodium`. Includi `MINDDY_DATA_ROOT_KEY` e gli altri segreti conservati. L’SQL non contiene i byte degli allegati.

Per il backend fissato e controllato dall’operatore, conserva l’intero volume `db-config` invece del solo file `pgsodium_root.key`. L’helper seguente preserva proprietari numerici, permessi, ACL e attributi estesi; conserva la sua esatta immagine PostgreSQL per il recupero. Un diverso mount delle chiavi richiede una procedura verificata specifica del backend. Non omettere le chiavi e non presumere che una nuova radice possa leggere i dati Vault ripristinati.

```bash
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/config/minddy.env"
install -m 0600 "$SUPABASE_COMPOSE_DIR/.env" "$BACKUP_DIR/config/supabase.env"
tar --exclude='./volumes' --exclude='./.git' \
  -C "$SUPABASE_COMPOSE_DIR" \
  -czf "$BACKUP_DIR/config/supabase-compose.tar.gz" .
cd "$SUPABASE_COMPOSE_DIR"
DB_CONTAINER="$(docker compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/config/postgres-image-id.txt"
if [ -z "$DB_CONFIG_VOLUME" ]; then
  echo "This key mount needs a verified backend-specific backup and restore procedure." >&2
  exit 1
fi
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /keys . \
  > "$BACKUP_DIR/config/db-config.tar.gz"
```

```bash
cd "$SUPABASE_COMPOSE_DIR"
docker compose stop storage imgproxy
test -d "$SUPABASE_COMPOSE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$SUPABASE_COMPOSE_DIR/volumes" \
  -czf "$BACKUP_DIR/storage-files.tar.gz" storage
tar -tzf "$BACKUP_DIR/storage-files.tar.gz" > "$BACKUP_DIR/storage-files.list"
cd "$BACKUP_DIR"
find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
```

### Verificare il risultato {#logical-and-provider-backups-verify}

Genera e verifica `SHA256SUMS` sull’insieme completo, cifralo, copialo fuori dall’host e verifica di nuovo. Registra versioni, immagini, conteggi e hash dei campioni. Un export riuscito non prova il ripristino. Esegui una prova su una destinazione vuota con le versioni e la configurazione salvate prima di affidarti al backup; documenta i limiti del provider.

## Ripristinare un insieme completo su una destinazione vuota {#restore-and-roll-back}

Ripristina un archivio creato da `minddyctl backup` con [`minddyctl restore`](#minddyctl-restore), sullo stesso server o [su uno nuovo](#minddyctl-new-server). Il ripristino sostituisce i dati della destinazione e non unisce due istanze. Recupera la copia esterna sigillata, verifica `SHA256SUMS` e lascia intatta la fonte. Ferma ingressi, scheduler e worker della destinazione. Il ripristino fisico full richiede l’architettura e l’immagine database salvate. Prepara il tag e l’upstream fissato in directory nuove, con dipendenze bloccate. Accertati che non esistano directory database, oggetti Storage o un volume `db-config` di destinazione. Non avviare il normale installer o bootstrap prima di estrarre il backup fisico.

![Schema: Backup completo esterno verificato. Destinazione vuota isolata e versioni uguali. Ripristinare database, byte e chiavi insieme. Verificare account, contenuti e file prima di aprire.](/documentation/it/restore-and-roll-back-flow.svg)

### Ripristinare i file del profilo full {#physical}

Prima della sequenza fisica, definisci il contesto Compose della fonte come nell’articolo sul backup a freddo. Usa poi percorsi e volumi di destinazione nuovi. La sequenza rimuove i container della fonte già fermi senza rimuoverne i volumi, ripristina insieme PostgreSQL a freddo e Storage, recupera `db-config` con l’immagine salvata e confronta l’immagine prima dell’avvio. Nel file protetto cambia solo percorsi, origini e redirect Auth. Conserva JWT, password, chiavi Vault e dell’applicazione e identità di release e immagine. Includi sempre `RESTORE_OVERRIDE`: ometterlo può selezionare i volumi della fonte. Con una release fino alla 0.50, ricompila prima la funzione offline; poi avvia dipendenze e applicazione e verifica in manutenzione prima di aprire gli ingressi.


Prima del primo `compose down`, definisci [il contesto Compose installato dell’istanza fonte](/it/documentazione/backups-and-restoration#context), includendo l’override esistente.

Se esiste `storage-volume.tar.gz`, ripristinalo in un nuovo volume Linux con nome e collega quel volume esatto tramite l’override persistente prima di avviare Storage. Il controllo che la destinazione sia vuota si applica anche a questo volume.

```bash
compose down
export CURRENT_RELEASE_DIR=/srv/minddy/releases/saved-source
export SUPABASE_DIR=/srv/minddy/supabase-restored
export MINDDY_ENV_FILE=/etc/minddy/restored.env
export RESTORE_OVERRIDE=/etc/minddy/restore-volumes.yml
export RESTORE_DB_CONFIG=minddy-restored-db-config
(cd "$BACKUP_DIR"; sha256sum --check SHA256SUMS)
test ! -d "$SUPABASE_DIR/docker/volumes/db/data"
test -z "$(find "$SUPABASE_DIR/docker/volumes/storage" -type f -print -quit 2>/dev/null)"
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing restore volume." >&2
  exit 1
fi
sudo tar --numeric-owner --acls --xattrs -xzf "$BACKUP_DIR/supabase-docker.tar.gz" \
  -C "$SUPABASE_DIR"
install -m 0600 "$BACKUP_DIR/instance.env" "$MINDDY_ENV_FILE"
cat > "$RESTORE_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
  deno-cache:
    name: minddy-restored-deno-cache
  caddy_data:
    name: minddy-restored-caddy-data
  caddy_config:
    name: minddy-restored-caddy-config
EOF
compose() {
  local files=(
    -f "$SUPABASE_DIR/docker/docker-compose.yml"
    -f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.full.yml"
    -f "$RESTORE_OVERRIDE"
  )
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" -xzf - -C /keys < "$BACKUP_DIR/db-config.tar.gz"
if [ -f "$BACKUP_DIR/storage-volume.tar.gz" ]; then
  export RESTORE_STORAGE_VOLUME=minddy-restored-filesystem-storage
  if docker volume inspect "$RESTORE_STORAGE_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to overwrite an existing Storage restore volume." >&2
    exit 1
  fi
  docker volume create "$RESTORE_STORAGE_VOLUME"
  docker run --rm -i --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$RESTORE_STORAGE_VOLUME,dst=/objects" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /objects \
    < "$BACKUP_DIR/storage-volume.tar.gz"
  cat >> "$RESTORE_OVERRIDE" <<EOF
  $RESTORE_STORAGE_VOLUME:
    external: true
services:
  storage:
    volumes:
      - $RESTORE_STORAGE_VOLUME:/var/lib/storage
EOF
fi
compose create db
test "$(docker inspect "$(compose ps --all -q db)" --format '{{.Image}}')" = \
  "$BACKUP_HELPER_IMAGE"
cd "$CURRENT_RELEASE_DIR"
pnpm install --frozen-lockfile
if [ -f scripts/prepare-self-hosted-functions.mjs ]; then
  node -- scripts/prepare-self-hosted-functions.mjs --supabase-dir "$SUPABASE_DIR" \
    --env-file "$MINDDY_ENV_FILE"
fi
compose up -d --wait db database-access api-gw auth rest storage
compose up -d --wait minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

### Ripristinare un insieme logico {#logical}

Per un ripristino logico, prepara uno stack vuoto con versioni, configurazioni e chiavi registrate. Prima di importare SQL, verifica l’identità del database e del backend Storage grezzo di destinazione. Ripristina ruoli, schema e dati in transazione, poi storia delle migrazioni e policy. Ferma Storage e recupera i file o lo snapshot S3 in un backend nuovo e vuoto; non caricarli tramite API. Managed richiede il processo supportato dal provider, non l’estrazione filesystem dell’esempio. Usa il commit minddy salvato e configura chiavi e origini della destinazione isolata.


I comandi seguenti per estrazione logica, `run.sh` e Storage filesystem riguardano solo un backend controllato dall’operatore. Con Supabase gestito ripristina database e byte grezzi su una destinazione vuota del provider con il suo processo supportato, poi configura e avvia minddy con [la procedura dai sorgenti](/it/documentazione/installation#source). Non eseguire Compose locale per un progetto supabase.com.

Prima del primo avvio del database, la sequenza seguente ripristina l’archivio delle chiavi in un nuovo volume e aggiunge un file univoco `docker-compose.restore-keys.*.yml` all’elenco Compose installato. Mantieni questo override in ogni operazione successiva. I vecchi backup contenenti solo `pgsodium_root.key` richiedono una procedura verificata che ripristini proprietari, permessi e mount originali prima dell’avvio; la sequenza si ferma invece di generare chiavi sostitutive.

Prepara prima il checkout Supabase originale salvato con i suoi file statici sotto `volumes/`, poi imposta `RESTORE_SUPABASE_DIR` sulla sua directory `docker`. L’archivio di configurazione esclude volutamente `volumes/` e non può preparare da solo questo checkout. I controlli seguenti richiedono il commit salvato e i file di inizializzazione e rifiutano dati già presenti nel database o in Storage. Mantieni chiuso l’accesso pubblico ed esegui la sequenza Bash con `set -euo pipefail`, così un controllo o un’estrazione falliti interrompono la procedura prima dell’avvio.

```bash
set -euo pipefail
export RESTORE_DB_URL='postgresql://postgres:...@restore-db:5432/postgres'
export RESTORE_SUPABASE_URL='https://restore-supabase.example.test'
export RESTORE_APP_URL='https://restore-tickets.example.test'
export RESTORE_ANON_KEY='...'
export RESTORE_SERVICE_ROLE_KEY='...'
export RESTORE_SUPABASE_DIR=/srv/restore/supabase/docker
test "$(git -C "$RESTORE_SUPABASE_DIR" rev-parse HEAD)" = \
  "$(cat "$BACKUP_DIR/supabase-commit.txt")"
for file in volumes/db/realtime.sql volumes/db/webhooks.sql volumes/db/roles.sql \
  volumes/db/jwt.sql volumes/db/_supabase.sql volumes/db/logs.sql \
  volumes/db/pooler.sql volumes/api/envoy/envoy.yaml volumes/api/envoy/cds.yaml \
  volumes/api/envoy/lds.template.yaml volumes/api/envoy/docker-entrypoint.sh \
  volumes/pooler/pooler.exs; do
  test -f "$RESTORE_SUPABASE_DIR/$file"
done
test ! -d "$RESTORE_SUPABASE_DIR/volumes/db/data"
if [ -e "$RESTORE_SUPABASE_DIR/volumes/storage" ]; then
  STORAGE_FIRST_OBJECT="$(find "$RESTORE_SUPABASE_DIR/volumes/storage" -type f -print -quit)"
  test -z "$STORAGE_FIRST_OBJECT"
fi
tar -C "$RESTORE_SUPABASE_DIR" \
  -xzf "$BACKUP_DIR/config/supabase-compose.tar.gz"
install -m 0600 "$BACKUP_DIR/config/supabase.env" "$RESTORE_SUPABASE_DIR/.env"
cd "$RESTORE_SUPABASE_DIR"
if [ -f "$BACKUP_DIR/config/pgsodium_root.key" ] && \
   [ ! -f "$BACKUP_DIR/config/db-config.tar.gz" ]; then
  echo "Legacy standalone key backup: restore its original ownership and mount before startup." >&2
  exit 1
fi
test -f "$BACKUP_DIR/config/db-config.tar.gz"
test -f "$BACKUP_DIR/config/postgres-image-id.txt"
export RESTORE_DB_CONFIG=minddy-logical-restored-db-config
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing key restore volume." >&2
  exit 1
fi
RESTORE_KEYS_OVERRIDE="$(mktemp docker-compose.restore-keys.XXXXXX.yml)"
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/config/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /keys \
  < "$BACKUP_DIR/config/db-config.tar.gz"
cat > "$RESTORE_KEYS_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
EOF
sh run.sh config add "$RESTORE_KEYS_OVERRIDE"
sh run.sh start
psql "$RESTORE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc \
  'select current_database(), inet_server_addr(), version()'
```

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/history_schema.sql" \
  --file "$BACKUP_DIR/database/history_data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/managed_policies.sql" \
  --dbname "$RESTORE_DB_URL"
```

```bash
cd "$RESTORE_SUPABASE_DIR"
docker compose stop storage imgproxy
test -d "$RESTORE_SUPABASE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$RESTORE_SUPABASE_DIR/volumes" \
  -xzf "$BACKUP_DIR/storage-files.tar.gz"
docker compose up -d storage imgproxy
```

```bash
export RESTORE_RELEASE_DIR="/srv/restore/minddy/releases/$BACKUP_ID"
git -C "$MINDDY_REPO" worktree add --detach "$RESTORE_RELEASE_DIR" \
  "$(cat "$BACKUP_DIR/minddy-commit.txt")"
cd "$RESTORE_RELEASE_DIR"
install -m 0600 "$BACKUP_DIR/config/minddy.env" .env.local
export MINDDY_PUBLIC_SUPABASE_URL="$RESTORE_SUPABASE_URL"
export MINDDY_PUBLIC_SUPABASE_ANON_KEY="$RESTORE_ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$RESTORE_SERVICE_ROLE_KEY"
export MINDDY_PUBLIC_APP_URL="$RESTORE_APP_URL"
pnpm install --frozen-lockfile
pnpm build
pnpm verify:supabase --db-url "$RESTORE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```


Dopo il build dai sorgenti e la verifica precedente, avvia l’applicazione recuperata con `pnpm start` o con il supervisore registrato nella [procedura dai sorgenti](/it/documentazione/installation#source). Mantieni ingressi pubblici e job chiusi fino al superamento dei controlli seguenti.

### Verificare il risultato {#restore-and-roll-back-verify}

Confronta i conteggi, accedi con gli account e la MFA ripristinati, leggi progetto, ticket e pagina cifrati e scarica un campione di ogni bucket verificandone lo SHA-256. Prova integrazioni, revoche, Realtime, job, OAuth, MCP e callback. Registra percorsi, volumi, versioni, durata e finestra di perdita dei dati osservata. Dopo un errore di migrazione, usa l’insieme precedente. Le scritture successive alla copia possono andare perse durante il rollback. Non inventare SQL inverso e non considerare i container sani una prova di ripristino.
