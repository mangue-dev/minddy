---
{
  "id": "update-an-instance",
  "locale": "it",
  "title": "Aggiornamenti dell’istanza",
  "shareHighlights": [
    {
      "text": "Aggiornamenti",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Aggiorna un’istanza minddy self-hosted una release pubblicata alla volta: esegui il backup, applica le migrazioni e verifica il recupero prima di riaprire il servizio.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "docs/self-hosting-distribution.md",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "components/admin/admin-instance-status.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (0.60.2 release review: translated from English revision 24; see the English fact for sources); agent:claude-code (0.60.1 release review: translated from English revision 23; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1264: translated from English revision 21; see the English fact for sources); agent:claude-code (MIN-1247: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: the first official release with the Storage signed-URL fix and the last ones with PostgreSQL 17.6 read in the upstream self-hosted/v0.8.7 Compose file and changelog; that release run on the preview server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the full profile's ES256 session signing keys, the ensureSigningKeys step and their addition by minddyctl up and update checked against deploy/self-hosted/compose.full.yml, scripts/self-hosting-install.mjs and scripts/self-hosting-ops.mjs with their unit tests; a full-profile instance installed without keys on a disposable server, then given its keys through minddy-ops render-env: sessions opened before kept working, new ES256 sessions accepted by the application, PostgREST and Realtime, forged tokens refused; the renewal after a rollback read in lib/session-revocation.ts, not exercised; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1222: the full profile's on-demand services (Studio and postgres-meta in profile studio; Supavisor, imgproxy and Edge Functions in profile supabase-unused), the removed Edge Functions bundle step and the rm line checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl with docker compose config and the minddyctl stub tests; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1191: GHSA-96wh-5j83-x95c and GHSA-3m3f-pjv4-x2fp ranges read on the GitHub advisories, storage-api v1.89.12 in self-hosted/v0.8.4 and v1.98.7 in self-hosted/v0.8.6 read in the upstream Compose files, the single-tenant JWT_JWKS fallback read in the storage-api v1.89.12 source, the JWT_JWKS merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-853: #minddyctl rewritten for minddyctl update, minddyctl rollback, the Updates section of the Instance tab and install.sh --update, with a pointer from #update-an-instance; checked against deploy/self-hosted/minddyctl, deploy/self-hosted/install.sh, scripts/self-hosting-ops.mjs, components/admin/admin-instance-status.tsx and messages/*.json with their unit tests and stub commands; no update run on a real server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: backups of a minddyctl server now point to minddyctl backup, checked against deploy/self-hosted/minddyctl; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1144: minddyctl adopt and the installer's refusal to change an installed release checked against deploy/self-hosted/minddyctl, install.sh and scripts/self-hosting-ops.mjs with their tests, stub commands only; no server adopted; figure carried forward unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-891: GHSA-2p28-q2vx-mw6w ranges read on the GitHub advisory, storage-api v1.81.0 read in the pinned self-hosted/v0.8.3 Compose file, S3_PROTOCOL_ENABLED merge checked with docker compose config against the overlay; no operator rehearsal; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-936: GHSA-fgvp-cqg6-q8h2 range and fix read on the GitHub advisory, storage-api v1.81.0 in self-hosted/v0.8.3 and v1.89.12 in self-hosted/v0.8.4 read in the upstream Compose files, token issuers checked in the installer, the overlays and the code that writes auth users; check commands not run on a self-hosted instance; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-986: CVE-2026-6460 fixed minors read in the PostgreSQL announcement, supabase/postgres:17.6.1.136 read in the self-hosted/v0.8.3 and v0.8.4 Compose files, 17.12.0.000 index digest and amd64/arm64 manifests read on Docker Hub; a 17.6.1.136 data volume restarted on 17.12.0.000 on a local Docker host, data kept and supabase_vault updated with the documented command; full profile not reinstalled; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: v0.40.0 named as the release that pins self-hosted/v0.8.4 and PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-654 changed sentences translated from en; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (it MIN-654 changed passages translated from en; self-reviewed against the locale glossary and the informal register; agent review, not human acceptance); agent:claude-code (it MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (it MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (it MIN-1144 section translated from en revision 13, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Aggiornare conservando la possibilità di recupero"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/it/update-an-instance-flow.svg",
      "alt": "Schema: Fermare scritture e job. Sigillare backup completo precedente. Migrazioni destinazione, poi applicazione. Verificare recupero e riaprire.",
      "caption": "Segui le fasi in questo ordine. Fermare scritture e job. Sigillare backup completo precedente. Migrazioni destinazione, poi applicazione. Verificare recupero e riaprire.",
      "revision": 24,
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
            "title": "Fermare scritture e job"
          },
          {
            "title": "Sigillare backup completo precedente"
          },
          {
            "title": "Migrazioni destinazione, poi applicazione"
          },
          {
            "title": "Verificare recupero e riaprire"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "update-an-instance-flow"
  ]
}
---

## Aggiornare conservando la possibilità di recupero {#update-an-instance}

Su un server installato con `minddyctl`, usa [`minddyctl update`](#minddyctl) al posto dei passaggi seguenti. Aggiorna una release pubblicata alla volta. Leggi note di release, migrazioni e matrice di compatibilità. Non combinare l’aggiornamento di minddy con una nuova versione principale di PostgreSQL o con la sostituzione di singole immagini Supabase. Quando la voce di destinazione fissa una nuova release ufficiale di Supabase, [sposta la copia di Supabase](#supabase-release) durante la stessa interruzione. Verifica sorgenti, asset e digest della destinazione e prepara una directory separata con dipendenze bloccate. Annuncia la finestra di manutenzione e il termine per annullare l’intervento. Conferma un backup esterno utilizzabile e una prova di ripristino recente. Mantieni l’applicazione e l’ambiente attuali pronti per il recupero.

Alcune migrazioni eliminano definitivamente i dati di funzionalità dismesse. L’aggiornamento da v0.11.0 a v0.20.0 rimuove i record dei domini personalizzati, le esecuzioni e le conversazioni dell’agente di codice con cronologia e connessioni, e le viste salvate della palette dei comandi (segnalibri personali; le viste delle board restano). Dopo queste migrazioni, solo il backup completo precedente all’aggiornamento può recuperarli.

![Schema: Fermare scritture e job. Sigillare backup completo precedente. Migrazioni destinazione, poi applicazione. Verificare recupero e riaprire.](/documentation/it/update-an-instance-flow.svg)

## Aggiornare il profilo full {#full}

Usa il contesto Compose full dell’articolo sul backup a freddo. Ferma ingressi, scritture, worker e scheduler, poi crea una copia sigillata completa. Copia l’ambiente con permessi `0600` in `TARGET_ENV_FILE` e modifica solo `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` e `MINDDY_ENV_FILE` secondo le identità verificate della destinazione. Conserva URL, credenziali, chiavi e scelte di funzionalità. Elimina `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` e le variabili Vercel Sandbox `VERCEL_TOKEN`, `VERCEL_TEAM_ID` e `VERCEL_PROJECT_ID` se una release precedente li ha lasciati: l’applicazione non li legge più e `--remove-orphans` rimuove il container dismesso `agent-runner`. La sequenza avvia il backend, applica le migrazioni e controlla l’applicazione mentre Caddy e scheduler rimangono fermi. Il profilo full non avvia più Studio, postgres-meta, Supavisor, imgproxy né Edge Functions, che minddy non usa; la riga `rm` dopo l’ultimo `compose up` rimuove i container lasciati da una release precedente. Su un server `minddyctl`, `sudo minddyctl studio` apre Studio quando ti serve.

Nell’aggiornamento da v0.10.30 a v0.11.0, la versione di destinazione introduce `MINDDY_DATA_ROOT_KEY`. Aggiungi la chiave soltanto se la configurazione esistente non contiene una radice e conserva tutti i segreti già usati per cifrare le credenziali. Il comando seguente scrive una nuova radice di 32 byte direttamente nel file di destinazione protetto, senza mostrarla, e rifiuta di sostituire un valore salvato non valido. Se l’origine è v0.11.0 o successiva, la radice normalmente esiste già e il comando si limita a verificarla. La sola radice non attiva la cifratura dei contenuti: un ambiente senza `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` la mantiene disattivata.

Le release successive alla v0.50.0 firmano le sessioni del profilo full con una coppia di chiavi ES256 propria dell’istanza, così l’applicazione verifica da sola ogni sessione invece di interrogare Auth a ogni richiesta. La chiave privata, in `JWT_KEYS`, arriva solo ad Auth; la chiave pubblica, in `JWT_JWKS`, va a PostgREST e Realtime. Il passaggio `ensureSigningKeys` qui sotto aggiunge entrambe al file di destinazione quando non ne contiene e non sostituisce mai chiavi già impostate. Le sessioni aperte prima dell’aggiornamento restano valide, e Storage continua a verificare gli URL firmati con il solo secret JWT.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node --input-type=module <<'NODE'
import {readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnvironment} from './scripts/self-hosting-install.mjs';
const file = process.env.TARGET_ENV_FILE;
const text = readFileSync(file, 'utf8');
const values = parseEnvironment(text);
if (Object.hasOwn(values, 'MINDDY_DATA_ROOT_KEY')) {
  if (!/^[a-f0-9]{64}$/i.test(values.MINDDY_DATA_ROOT_KEY)) {
    throw new Error('Recover the valid existing root key; do not replace it.');
  }
} else {
  writeFileSync(file, text + '\nMINDDY_DATA_ROOT_KEY=' + randomBytes(32).toString('hex') + '\n', {mode: 0o600});
  chmodSync(file, 0o600);
}
NODE
node --input-type=module -e '
  import {ensureSigningKeys} from "./scripts/self-hosting-install.mjs";
  ensureSigningKeys(process.env.TARGET_ENV_FILE);
'
SUPABASE_DB_URL="$(node --input-type=module -e '
  import {readFileSync} from "node:fs";
  import {parseEnvironment,fullBootstrapDatabaseUrl} from "./scripts/self-hosting-install.mjs";
  console.log(fullBootstrapDatabaseUrl(parseEnvironment(readFileSync(process.env.TARGET_ENV_FILE,"utf8"))));
')"
node -- scripts/bootstrap-supabase.mjs --db-url "$SUPABASE_DB_URL" \
  --env-file "$TARGET_ENV_FILE" --existing-env --supabase-url http://127.0.0.1:8001 --enable scheduler
unset SUPABASE_DB_URL
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
export MINDDY_ENV_FILE="$TARGET_ENV_FILE"
compose pull minddy
compose up -d --wait --remove-orphans minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

## Passare a una nuova release fissata di Supabase {#supabase-release}

La v0.20.1 fissa Supabase ufficiale `self-hosted/v0.8.3` al posto di `self-hosted/v0.7.2` e risolve così gli avvisi di sicurezza di Storage e Realtime di ottobre 2026. La v0.40.0 fissa `self-hosted/v0.8.4` al posto di `self-hosted/v0.8.3`; esegui la stessa sequenza quando aggiorni dalla v0.30.1. La v0.60.0 fissa `self-hosted/v0.8.7` al posto di `self-hosted/v0.8.4` e porta così le correzioni di Storage e Auth descritte più avanti; esegui la stessa sequenza quando aggiorni dalla v0.50.0 o da una versione precedente. Quando la voce di destinazione fissa un’altra release di Supabase, esegui i comandi seguenti nel profilo full, dopo il backup sigillato e prima della sequenza di aggiornamento precedente. Non estrarre mai il nuovo commit nella directory di Supabase esistente, che contiene i file del database e di Storage. Scaricalo in una nuova directory con gli strumenti della destinazione, poi sposta i dati mentre tutti i servizi sono fermi. Da `self-hosted/v0.8.3` Envoy sostituisce Kong e il servizio gateway si chiama `api-gw`, quindi la sequenza rimuove il container fermo `supabase-kong`. L’ambiente protetto non richiede nuove variabili.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_SUPABASE_DIR=/srv/minddy/supabase-vX.Y.NEXT
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node scripts/fetch-official-supabase.mjs --destination "$TARGET_SUPABASE_DIR"
compose stop
SOURCE_VOLUMES="$SUPABASE_DIR/docker/volumes"
TARGET_VOLUMES="$TARGET_SUPABASE_DIR/docker/volumes"
test ! -e "$TARGET_VOLUMES/db/data"
sudo mv "$SOURCE_VOLUMES/db/data" "$TARGET_VOLUMES/db/data"
if [ -d "$SOURCE_VOLUMES/storage" ]; then
  sudo find "$SOURCE_VOLUMES/storage" -mindepth 1 -maxdepth 1 ! -name .gitkeep \
    -exec mv -t "$TARGET_VOLUMES/storage" {} +
fi
if [ -d "$SOURCE_VOLUMES/snippets" ]; then
  sudo mv "$SOURCE_VOLUMES/snippets" "$TARGET_VOLUMES/snippets"
fi
docker rm supabase-kong 2>/dev/null || true
export SUPABASE_DIR="$TARGET_SUPABASE_DIR"
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
```

Esegui poi la sequenza di aggiornamento del profilo full. Conserva la directory di Supabase precedente finché l’istanza riaperta non supera i controlli. Per tornare indietro, ripristina il backup sigillato con la release precedente e il suo commit di Supabase salvato.

Le release ufficiali di Supabase fino a `self-hosted/v0.8.3` inclusa includono una versione di Storage interessata da GHSA-2p28-q2vx-mw6w: una richiesta S3 firmata intercettata può essere rinviata dopo la scadenza. minddy non usa l’endpoint S3 di Storage, quindi le release successive alla v0.20.1 lo disattivano nel profilo full e rifiutano `/storage/v1/s3` in Caddy. Sulla v0.20.1 o precedenti, aggiungi questo blocco al `compose.full.yml` della directory della release attuale, poi esegui `compose up -d --wait storage`. Se usi un tuo Supabase per il profilo managed, aggiorna Storage alla 1.84.14 o successiva, oppure imposta `S3_PROTOCOL_ENABLED=false`. Un progetto Supabase Cloud riceve la correzione da Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

La versione di Storage di `self-hosted/v0.8.3` è interessata anche da GHSA-fgvp-cqg6-q8h2: una richiesta con un token firmato validamente con `role: "none"` aggira la sicurezza a livello di riga delle tabelle di Storage. Solo un emittente di token di cui l’istanza si fida può firmare un token simile, e i profili di riferimento non ne hanno: minddy firma solo le chiavi `anon` e `service_role`, e Auth firma il ruolo salvato per ogni utente, che minddy non modifica mai. La v0.40.0 porta il profilo full a `self-hosted/v0.8.4`, che include lo Storage corretto; non aggiornare l’immagine di Storage da sola. Sulla v0.30.1 o precedenti, verifica che il servizio `auth` non imposti nessuna variabile `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` e che ogni utente abbia il ruolo `authenticated`. Se un hook è attivo, rimuovilo o fagli emettere un ruolo di database esistente; i token già firmati restano validi finché non è trascorso `JWT_EXPIRY`. Se usi un tuo Supabase per il profilo managed, aggiorna Storage alla 1.89.9 o successiva. Un progetto Supabase Cloud riceve la correzione da Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

Storage prima della 1.105.1 accetta un URL firmato con una qualsiasi chiave del set di chiavi di cui si fida (GHSA-96wh-5j83-x95c). La prima release ufficiale di Supabase con la correzione è `self-hosted/v0.8.7`. Solo chi possiede la parte privata di una di quelle chiavi può falsificare un URL del genere. I profili di riferimento non danno a Storage alcun set di chiavi: verifica gli URL firmati con il solo secret JWT, e chi possiede quel secret controlla già l’istanza. Le release successive alla v0.50.0 fissano un set vuoto su `storage` nel profilo full, così una chiave aggiunta in seguito per un altro servizio non raggiunge Storage. Sulla v0.50.0 o precedenti, il comando seguente deve stampare `no key set` o `{"keys":[]}`; altrimenti aggiungi il blocco seguente al `compose.full.yml` della directory della release attuale, poi esegui `compose up -d --wait storage`. Storage fino alla 1.89.9 inclusa permette anche a un URL di upload S3 prefirmato di copiare qualsiasi oggetto (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` include Storage 1.89.12 e il profilo full disattiva il protocollo S3. Se usi un tuo Supabase per il profilo managed, aggiorna Storage alla 1.105.1 o successiva, che corregge entrambi. Un progetto Supabase Cloud riceve le correzioni da Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

Auth prima della 2.200.0 accetta i token del proprio server OAuth 2.1 su endpoint riservati alla sessione dell’utente (GHSA-3vm6-7667-4q5h). Un’applicazione autorizzata dall’utente poteva così modificare i dati del suo account e, in alcune configurazioni, la sua password. La prima release ufficiale di Supabase con la correzione è `self-hosted/v0.8.7`. Un’istanza è esposta solo se questo server OAuth è attivo. È disattivato per impostazione predefinita e minddy non lo usa: gli agenti collegati tramite MCP passano dal server OAuth dell’applicazione. Le release successive alla v0.50.0 lo tengono disattivato nel profilo full e sull’istanza locale. Sulla v0.50.0 o precedenti, nel profilo full, il comando seguente deve stampare `false` o `not set`; altrimenti aggiungi il blocco seguente al `compose.full.yml` della directory della release attuale, poi esegui `compose up -d --wait auth`. I token già emessi restano validi finché non è trascorso `JWT_EXPIRY`. Se usi un tuo Supabase per il profilo managed, aggiorna Auth alla 2.200.0 o successiva, oppure tieni disattivato il suo server OAuth. Un progetto Supabase Cloud riceve la correzione da Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

Auth prima della 2.199.0 può consegnare un account che ha un indirizzo email e un numero di telefono quando solo uno dei due è confermato (GHSA-r7g6-jjgr-mh3q): una registrazione con quello non confermato apre l’account senza la sua password. La prima release ufficiale di Supabase con la correzione è `self-hosted/v0.8.6`. minddy non crea mai un account di questo tipo. L’API di amministrazione di Auth, Studio, una query SQL o il collegamento manuale degli account possono farlo. Il collegamento manuale è disattivato per impostazione predefinita, e le release successive alla v0.50.0 lo tengono disattivato nel profilo full e sull’istanza locale. Nel profilo full, esegui i comandi seguenti. Sulla v0.50.0 o precedenti, il primo deve stampare `false` o `not set`; altrimenti aggiungi questa variabile con il valore `"false"` al `compose.full.yml`, accanto a `GOTRUE_OAUTH_SERVER_ENABLED` come sopra, poi esegui `compose up -d --wait auth`. Finché Auth è precedente alla 2.199.0, il secondo deve stampare `0`; altrimenti verifica con il titolare di ogni account l’indirizzo o il numero non confermato, poi conferma o rimuovi quell’indirizzo o quel numero. Se usi un tuo Supabase per il profilo managed, aggiorna Auth alla 2.199.0 o successiva. Un progetto Supabase Cloud ha già la correzione.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Le versioni ufficiali di Supabase fino a `self-hosted/v0.8.7` inclusa includono PostgreSQL 17.6, interessato da CVE-2026-6460: un ruolo del database che può creare oggetti può eseguire codice sul server del database. Dalla v0.40.0, le versioni fissano l’immagine corretta `supabase/postgres:17.12.0.000` su `db` nel profilo full. Resta su PostgreSQL 17, quindi i dati esistenti si avviano così come sono, senza conversione. Sulla v0.30.1 o precedenti, fai un backup sigillato, aggiungi la riga `image` qui sotto sotto `db` nel `compose.full.yml` della tua directory di release attuale, poi esegui `compose up -d --wait`.

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc "select e.extname from pg_extension e join pg_available_extensions a on a.name = e.extname where a.default_version <> e.extversion"
compose exec db psql -U postgres -Atc "alter extension supabase_vault update"
```

Il primo comando deve stampare 17.12 o successiva. Il secondo elenca le estensioni da aggiornare; partendo da 17.6 elenca `supabase_vault`, che il terzo comando aggiorna. Se gestisci un tuo Supabase per il profilo managed, porta PostgreSQL a 17.12 o successiva (15.20 su PostgreSQL 15). Un progetto Supabase Cloud si aggiorna dalla sua dashboard quando Supabase offre la 17.12.

## Distinguere managed e sorgenti {#managed-source}

Per managed OCI, segui la stessa sequenza di ambiente e immagine usando backup e migrazioni del database e dello Storage gestiti dal provider, senza avviare servizi database locali. Dai sorgenti, compila il tag scelto, blocca le API, salva un backup logico o del provider, applica il bootstrap della destinazione e avvia il server dietro la manutenzione. Non sostituire OCI con un server dai sorgenti per verificarne il funzionamento. Usa il vecchio codice sul nuovo schema solo se la release ne garantisce esplicitamente la compatibilità.


I comandi Compose locali della procedura dai sorgenti seguente riguardano solo un backend controllato dall’operatore. Con Supabase gestito sostituisci arresto, avvio e accesso alle migrazioni del backend con le operazioni supportate dal provider. Conserva l’ambiente minddy protetto e il backup completo del provider, poi avvia l’applicazione di destinazione verificata.


Per la procedura dai sorgenti, imposta `MINDDY_REPO` sul repository versionato, `SUPABASE_COMPOSE_DIR` sul backend controllato descritto nel [contesto del backup logico](/it/documentazione/backups-and-restoration#outage), `TO_TAG` sul prossimo tag effettivamente pubblicato e verificato e `TARGET_RELEASE_DIR` sul suo checkout distinto già compilato. Fornisci in privato le variabili database e API pubblica corrispondenti. Dopo bootstrap e verifica, avvia la destinazione con `pnpm start` o con il supervisore esistente dietro la manutenzione; riapri solo dopo i controlli seguenti.

```bash
test "$(git -C "$TARGET_RELEASE_DIR" rev-parse HEAD)" = \
  "$(git -C "$MINDDY_REPO" rev-parse "${TO_TAG}^{commit}")"
test -d "$TARGET_RELEASE_DIR/.next"
cd "$SUPABASE_COMPOSE_DIR"
docker compose up -d storage imgproxy
cd "$TARGET_RELEASE_DIR"
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
curl --fail --silent --show-error "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/health"
```

## Server gestiti da minddyctl {#minddyctl}

Un server installato con [un solo comando](/it/documentazione/installation#one-command) conserva la configurazione in `/etc/minddy` e la release in `/opt/minddy/current`. Si aggiorna con un pulsante o un comando; le procedure qui sopra valgono per le istanze che `minddyctl` non gestisce.

Nella [console di amministrazione](/it/documentazione/instance-administration#instance-health), la scheda **Istanza** ha una sezione **Aggiornamenti**. Quando esce una release, mostra **Aggiornamento disponibile** con un link alle note di release. **Aggiorna** chiede una conferma e il tuo codice di autenticazione a due fattori, poi l’agente del server esegue l’aggiornamento: la sezione mostra ogni passaggio, e la pagina torna appena la nuova versione risponde. **Ultimo aggiornamento** indica poi come è finito. Sul server, lo stesso aggiornamento è un solo comando; `--check` dice soltanto quale release viene dopo:

```bash
sudo minddyctl update --check
sudo minddyctl update
```

`minddyctl update` scarica la release e ne verifica la firma come fa il programma di installazione, poi controlla il passaggio con la tabella di compatibilità della release. Esegue il backup del server con [`minddyctl backup`](/it/documentazione/backups-and-restoration#minddyctl), scrive i nuovi riferimenti delle immagini in `/etc/minddy/minddy.env`, scarica le immagini, applica le migrazioni e avvia la nuova versione. Finisce verificando che l’applicazione risponda con quella versione.

Le release si installano una alla volta: `update` passa alla release successiva a quella installata, mai oltre. Rilancialo per ogni release fino alla più recente. `--to` nomina esplicitamente la release successiva e rifiuta qualsiasi altra. Quando la release successiva sposta i file ufficiali di Supabase del profilo completo, `update` si ferma prima di cambiare qualcosa; le note di quella release indicano i passaggi.

Se un passaggio fallisce prima che la nuova release sia al suo posto, non è cambiato nulla e la versione installata continua a funzionare. Se la nuova versione non parte o non risponde, `minddyctl` rimette i file e la configurazione della release precedente e la riavvia, con gli stessi dati: le migrazioni di ogni release restano compatibili con la release precedente. Per tornare indietro a mano dopo un aggiornamento riuscito, esegui `sudo minddyctl rollback`. Se nemmeno la release precedente funziona con i dati, ripristina il backup fatto prima dell’aggiornamento con [`minddyctl restore`](/it/documentazione/backups-and-restoration#minddyctl-restore).

Nel profilo full, `minddyctl up` e `minddyctl update` aggiungono anche le [chiavi di firma delle sessioni](#full) a `/etc/minddy/minddy.env` quando non ne contiene. Un rollback rimette la configurazione salvata prima dell’aggiornamento, senza queste chiavi: ogni browser rinnova allora la sua sessione una volta, senza un nuovo accesso.

Su un server il cui `minddyctl` non ha ancora il comando `update`, esegui il programma di installazione con `--update`. Verifica e colloca la release più recente, o quella indicata da `MINDDY_VERSION`, poi esegue il `minddyctl update` di quella release:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Reinstallare senza `--update` non cambia mai la release di un server installato. Lo stesso comando completa un’installazione della v0.60.0, il cui programma di installazione si ferma prima della passphrase dei backup, del backup giornaliero e dell’agente del server: porta il server all’ultima release e li configura.

Un’istanza installata dai sorgenti può passare sotto `minddyctl` senza reinstallarla. Il suo ambiente protetto deve essere `/etc/minddy/minddy.env` (permessi `0600`); se si trova altrove, spostalo lì prima. Esegui il programma di installazione con `--adopt`: verifica e colloca i file della release, poi adotta l’istanza invece di farti le domande di installazione. L’applicazione mantiene la versione fissata da `MINDDY_IMAGE` nell’ambiente. Per il profilo full, `--supabase-dir` indica la directory ufficiale di Supabase che contiene `docker/volumes`. Poi riavvia lo stack dai file della release e verificalo:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

Il progetto Compose mantiene il suo nome, quindi `up` ricrea gli stessi container e ne conserva i dati. `adopt` controlla le variabili richieste, scrive `minddy.env.app` e `minddyctl.conf` e non modifica nient’altro. Da quel momento Compose legge i file di questa release da `/opt/minddy/current`.

Nel profilo full, Auth firma le sessioni con una chiave propria dell’istanza. Le release successive alla v0.60.2 permettono di sostituirla; fallo una volta all’anno. L’API si ferma per circa un secondo, gli aggiornamenti in tempo reale per qualche secondo in più, e nessuno viene disconnesso:

```bash
sudo minddyctl signing-key rotate
# Un’ora dopo, quando i token di accesso della chiave precedente sono scaduti:
sudo minddyctl signing-key retire
```

`rotate` firma le nuove sessioni con una nuova chiave e accetta ancora quelle della precedente; `retire` smette di accettarle. Nessuno dei due sostituisce `JWT_SECRET`: se `/etc/minddy/minddy.env` o un backup decifrato è trapelato, non bastano.

## Verificare il risultato {#verify}

Esegui doctor in manutenzione prima di riaprire ingressi e job, poi eseguilo normalmente dopo la riapertura. Accedi, controlla gli identificatori conservati, crea o modifica dati demo e trasferisci un allegato verificandone lo SHA-256. Prova Realtime e un job innocuo; una chiave revocata deve ancora fallire. Registra digest e storia delle migrazioni. Se la verifica fallisce, mantieni lo stack fermo. Un rollback incompatibile ripristina l’insieme completo precedente su una destinazione vuota. Non vengono generate migrazioni inverse.
