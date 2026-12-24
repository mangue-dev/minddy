---
{
  "id": "installation",
  "locale": "it",
  "title": "Riferimento per l’installazione",
  "shareHighlights": [
    {
      "text": "installazione",
      "tone": "sage",
      "icon": "checklist"
    }
  ],
  "summary": "Scegli una versione e un profilo verificati, installa il profilo completo, gestito o dai sorgenti e verifica i suoi limiti operativi.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H01",
    "H03",
    "H04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 22,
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
      "deploy/self-hosted/compatibility.json",
      "docs/container-image.md",
      "docs/self-hosting-distribution.md",
      "docs/self-hosting.md",
      "scripts/self-hosting-install.mjs",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "components/documentation/documentation-navigation.tsx",
      "components/documentation/documentation-article.tsx",
      "desktop/src/local-installer.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1222: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: translated from English revision 19; see the English fact for sources); agent:claude-code (MIN-1145: backup passphrase question and daily backup at installation checked against deploy/self-hosted/minddyctl and its tests with stub commands; no server installation run; figures carried forward unchanged); agent:claude-code (MIN-1144: one-command installation checked against deploy/self-hosted/install.sh, minddyctl and scripts/self-hosting-ops.mjs, and the source procedure kept; installer and minddyctl exercised with stub commands only, no server installation run; figures carried forward unchanged, the wizard step they show did not change); agent:claude-code (MIN-1143: environment file moved to /etc/minddy/minddy.env and the Supabase CLI and psql prerequisite, checked against scripts/self-hosting-install.mjs; no screenshot in scope; no operator rehearsal); agent:claude-code (MIN-847 installer question checked against scripts/self-hosting-install.mjs and lib/desktop/local-installer.ts); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog review recapture of install-a-server-wizard on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the introduction now points a private instance on your own computer to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: the full profile pin moved to Supabase self-hosted/v0.8.4 with PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: one sentence in #install-a-server (installation needs no AI key; personal keys or the instance AI), source audit against lib/managed-services.ts and .env.example; not checked on a server; no browser walkthrough; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1222 memory ceiling figure, in the locale's informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-654 memory ceiling sentence, in the locale's informal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (it MIN-1144 passages translated from en revision 16, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:claude-code (it MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:claude-code (it MIN-847 sentence; self-reviewed; agent review, not human acceptance); agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it figure update after the catalog review; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "authentication-and-email",
    "backups-and-restoration",
    "instance-configuration",
    "first-project"
  ],
  "aliases": [
    "self-hosted-compatibility",
    "install-a-server",
    "self-hosting",
    "managed-or-source-installation"
  ],
  "tags": [
    "Scegliere una versione e un profilo supportati",
    "Installare il profilo server di riferimento",
    "Installare con Supabase gestito o dai sorgenti"
  ],
  "figures": [
    {
      "id": "self-hosted-compatibility-flow",
      "kind": "diagram",
      "src": "/documentation/it/self-hosted-compatibility-flow.svg",
      "alt": "Schema: Tag sorgente annotato. Asset e SHA256SUMS. Firma e digest OCI ufficiali. Profilo di compatibilità scelto.",
      "caption": "Segui le fasi in questo ordine. Tag sorgente annotato. Asset e `SHA256SUMS`. Firma e digest OCI ufficiali. Profilo di compatibilità scelto.",
      "revision": 23,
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
            "title": "Tag sorgente annotato"
          },
          {
            "title": "Asset e `SHA256SUMS`"
          },
          {
            "title": "Firma e digest OCI ufficiali"
          },
          {
            "title": "Profilo di compatibilità scelto"
          }
        ]
      }
    },
    {
      "id": "install-a-server-flow",
      "kind": "diagram",
      "src": "/documentation/it/install-a-server-flow.svg",
      "alt": "Schema: Release verificata e ambiente protetto. Installer: profilo full di riferimento. Supabase ufficiale, app, scheduler. Verifica account, file e recupero.",
      "caption": "Segui le fasi in questo ordine. Release verificata e ambiente protetto. Installer: profilo full di riferimento. Supabase ufficiale, app, scheduler. Verifica account, file e recupero.",
      "revision": 23,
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
            "title": "Release verificata e ambiente protetto"
          },
          {
            "title": "Installer: profilo full di riferimento"
          },
          {
            "title": "Supabase ufficiale, app, scheduler"
          },
          {
            "title": "Verifica account, file e recupero"
          }
        ]
      }
    },
    {
      "id": "install-a-server-wizard",
      "kind": "screenshot",
      "src": "/documentation/it/install-a-server-wizard.webp",
      "alt": "Assistente pubblico di installazione con Supabase sullo stesso server selezionato.",
      "caption": "Il profilo full mantiene applicazione e Supabase sul tuo server. In questo esempio, l’accesso tramite rete privata è limitato alla rete locale.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        982
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "managed-or-source-installation-flow",
      "kind": "diagram",
      "src": "/documentation/it/managed-or-source-installation-flow.svg",
      "alt": "Schema: Il tuo progetto Supabase gestito. PostgreSQL, Auth, Storage, Realtime. Profilo OCI O applicazione dal tag. Job e backup specifici del profilo.",
      "caption": "La scelta tra immagine OCI e compilazione dai sorgenti cambia la gestione dell’applicazione, mentre il provider gestisce il backend.",
      "revision": 23,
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
            "title": "Il tuo progetto Supabase gestito"
          },
          {
            "title": "PostgreSQL, Auth, Storage, Realtime"
          },
          {
            "title": "Profilo OCI O applicazione dal tag"
          },
          {
            "title": "Job e backup specifici del profilo"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "self-hosted-compatibility-flow",
    "install-a-server-flow",
    "managed-or-source-installation-flow"
  ]
}
---

Per installare minddy sul tuo server, scegli una release verificata e un profilo con Supabase completo, gestito o un’applicazione compilata dai sorgenti. Su un server Linux con Docker basta [un solo comando](#one-command). Verifica prima la compatibilità, poi segui la procedura scelta. Prima di accogliere utenti, verifica autenticazione, file e ripristino. Per eseguire invece un’istanza privata sul tuo computer, usa il programma di installazione dell’app desktop descritto in [Istanze locali](/it/documentazione/install-locally#install-locally).

## Disponibilità di MCP e accesso alla rete {#mcp-network-access}

MCP è incluso in minddy self-hosted e si avvia con l’applicazione. Funziona subito su `/api/mcp`, all’origine dell’istanza configurata con `MINDDY_PUBLIC_APP_URL`. Include il rilevamento OAuth e la registrazione dinamica dei client: non servono un server MCP separato, un’applicazione OAuth dedicata o un proxy di minddy Cloud. Collega il client MCP all’endpoint della tua istanza, accedi e concedi l’accesso tramite il consenso nel browser.

La disponibilità del servizio non ne garantisce la raggiungibilità in rete. Sia il client MCP sia il browser usato per l’autorizzazione devono poter raggiungere gli URL MCP e OAuth annunciati. Se imposti esplicitamente `OAUTH_ISSUER`, anche quell’origine deve essere raggiungibile. Il client deve supportare la connessione, il flusso OAuth e il percorso di rete scelto; alcuni client richiedono HTTPS anche nelle reti private.

Scegli un’origine raggiungibile dal client MCP e dal browser di autorizzazione. Sullo stesso computer, un client compatibile può usare `http://localhost:6463/api/mcp`. Da un altro computer della LAN/VPN, usa l’indirizzo configurato del server, per esempio `http://192.168.1.50/api/mcp`, con indirizzo di ascolto, porta dell’applicazione, firewall e instradamento che consentano l’accesso. `localhost` e `127.0.0.1` indicano sempre il computer che avvia la connessione, quindi l’URL localhost del server non funziona lì. Un processo limitato al loopback resta irraggiungibile direttamente. Fuori dalla rete privata, usa un endpoint HTTPS raggiungibile come `https://tickets.example.com/api/mcp` o un percorso di rete supportato, secondo i requisiti del client. Anche un agente ospitato ha bisogno di quel percorso; l’hosting locale non espone automaticamente l’istanza a Internet.

[Leggi la guida all’accesso di rete di MCP prima di collegare un client remoto](/docs/minddy-mcp#network-access).

## Scegliere una versione e un profilo supportati {#self-hosted-compatibility}

Usa una versione immutabile del repository pubblico `mangue-dev/minddy` e leggi i requisiti nella voce di `deploy/self-hosted/compatibility.json` il cui `minddyRelease` corrisponde a quella versione. Una versione del package senza una propria voce non è una release self-hosted supportata. Ogni voce pubblicata supporta server Linux amd64 e arm64, Node.js 24, `pnpm` 10.34.10 (10.28.0 fino alla v0.50.0), Docker Engine da 27.0.0 e plugin Compose da 2.29.0. Dalla v0.60.0, full fissa Supabase ufficiale `self-hosted/v0.8.7` al commit `9a003b4ac08434d9b2cdce9d024ebf3785f653ca` e ne sostituisce l’immagine `db` con `supabase/postgres:17.12.0.000`; dalla v0.40.0 alla v0.50.0 fissa `self-hosted/v0.8.4` con la stessa immagine `db`, e dalla v0.20.1 alla v0.30.1 `self-hosted/v0.8.3`. Mantieni l’intero insieme di immagini: aggiornare un singolo servizio crea una variante gestita dall’operatore.

managed usa un progetto Supabase su supabase.com che deve fornire PostgreSQL, Auth, Storage e Realtime e superare la verifica della versione. PostgreSQL da solo non basta. Lo stack locale Supabase CLI serve a sviluppo e valutazione, non alla produzione pubblica.


![Schema: Tag sorgente annotato. Asset e SHA256SUMS. Firma e digest OCI ufficiali. Profilo di compatibilità scelto.](/documentation/it/self-hosted-compatibility-flow.svg)

### Verificare prima di eseguire {#verify-release}

Verifica tag annotato, file della release, `SHA256SUMS` e firma OCI ufficiale prima di installare dipendenze o eseguire codice. I comandi Bash partono dal checkout del tag scelto e impostano `IMAGE` con il digest verificato. Fermati se un controllo fallisce. Installa prima Cosign seguendo la documentazione ufficiale. La verifica dimostra l’identità di codice e immagine, non il funzionamento del sistema.

```bash
set -euo pipefail
export SOURCE_DIR="$PWD"
export RELEASE_TAG="$(git describe --tags --exact-match)"
git rev-parse "$RELEASE_TAG^{tag}"
export RELEASE_ASSETS="$(mktemp -d)"
ASSET_BASE="https://github.com/mangue-dev/minddy/releases/download/$RELEASE_TAG"
for ASSET in SHA256SUMS RELEASE_NOTES.md UPDATE.md release-manifest.json \
  "minddy-$RELEASE_TAG-container.txt" "minddy-$RELEASE_TAG-source.tar.gz" \
  "minddy-$RELEASE_TAG-migrations.tar.gz"; do
  curl --fail --show-error --location "$ASSET_BASE/$ASSET" --output "$RELEASE_ASSETS/$ASSET"
done
cd "$RELEASE_ASSETS"
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum --check SHA256SUMS
else
  shasum -a 256 --check SHA256SUMS
fi
test "$(node -p 'require("./release-manifest.json").release.tag')" = "$RELEASE_TAG"
test "$(node -p 'require("./release-manifest.json").release.commit')" = \
  "$(git -C "$SOURCE_DIR" rev-parse "$RELEASE_TAG^{commit}")"
export IMAGE="$(node -p 'require("./release-manifest.json").container.reference')"
test "$IMAGE" = "$(sed -n 's/^reference=//p' "minddy-$RELEASE_TAG-container.txt")"
printf '%s\n' "$IMAGE" | LC_ALL=C grep -Eq '^ghcr\.io/mangue-dev/minddy@sha256:[a-f0-9]{64}$'
cosign verify \
  --certificate-identity 'https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  "$IMAGE"
cd "$SOURCE_DIR"
```

```bash
gh attestation verify "oci://$IMAGE" --repo mangue-dev/minddy
docker buildx imagetools inspect "$IMAGE" \
  --format '{{ json .SBOM }}' > minddy.sbom.spdx.json
test -s minddy.sbom.spdx.json
```

### Pianificare gestione e aggiornamenti {#support}

Installa una versione pubblicata alla volta. Le migrazioni procedono solo in avanti; un rollback incompatibile ripristina insieme database, Storage, configurazione e applicazione corrispondenti. minddy mantiene gli strumenti di release e offre assistenza senza garanzia per difetti riproducibili del nucleo. Gestisci tu DNS, TLS, capacità, backup, prove di ripristino e fornitori opzionali. Tag mobili e stack Supabase derivati non ereditano il contratto di supporto.

I profili pubblicati in v0.11.0 avviano anche un servizio `agent-runner` che fallisce prima che l’applicazione diventi integra. Le release successive rimuovono completamente questo runner e le sue sandbox di codice: Numo non esegue codice e nessun servizio riceve il socket Docker. Installa una di queste release invece di adattare v0.11.0.


## Installare il profilo server di riferimento {#install-a-server}

Installa con [un solo comando](#one-command) oppure parti da tag verificato e digest immutabile. Linux amd64 e arm64 sono supportati. Riserva 4 GB RAM, due core e 20 GB SSD con Supabase gestito; 8 GB, quattro core e 60 GB se condivide l’host. I profili di riferimento limitano la memoria di ogni container: 2 GB per minddy, al massimo 1 GB per gli altri servizi, nessun limite per PostgreSQL. Così un servizio che esaurisce la memoria si ferma da solo. Il servizio pubblico richiede DNS e HTTPS su origini proprie. HTTP è consentito solo a `localhost` o IPv4 privata. Limitalo a una LAN affidabile senza inoltro porte del router. full espone in questo caso applicazione sulla porta 80 e API su 8000. L’installazione non richiede alcuna chiave IA: ogni persona aggiunge la propria chiave di un fornitore in **Impostazioni account** → **IA**, oppure condividi una chiave OpenRouter con tutti gli account come [IA dell’istanza](/docs/instance-configuration#instance-ai).


![Schema: Release verificata e ambiente protetto. Installer: profilo full di riferimento. Supabase ufficiale, app, scheduler. Verifica account, file e recupero.](/documentation/it/install-a-server-flow.svg)


![Assistente pubblico di installazione con Supabase sullo stesso server selezionato.](/documentation/it/install-a-server-wizard.webp)

### Installare con un solo comando {#one-command}

Su un server Linux con Docker Engine 27.0.0 o successivo e il plugin Compose 2.29.0 o successivo, esegui come root il comando seguente. Non servono Git, Node.js, `pnpm`, la CLI di Supabase né `psql`. Lo script scarica il bundle dell’ultima release, ne verifica la firma Sigstore rispetto al workflow di release di minddy prima di estrarlo, lo colloca in `/opt/minddy/releases/` e crea il collegamento `/usr/local/bin/minddyctl`. Poi ti fa tre domande: l’indirizzo, il profilo (`full` o `managed`) e l’email dell’amministratore. Per il profilo managed chiede anche l’URL del progetto Supabase, le chiavi e l’URL di PostgreSQL.

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh
```

Se Docker manca su Debian o Ubuntu, lo script propone di installare Docker Engine dal repository di Docker, dopo aver confrontato la chiave di firma del repository con l’impronta pubblicata da Docker; `--install-docker` accetta senza chiedere. Su un’altra distribuzione, installa prima Docker.

Per controllare prima il programma di installazione stesso, scaricalo dalla release, verificalo con Cosign (qui in un container), poi eseguilo. Imposta `VERSION` sul tag della release che installi; `MINDDY_VERSION` fa scaricare quella release al programma di installazione:

```bash
VERSION=vX.Y.Z
curl -fsSLO "https://github.com/mangue-dev/minddy/releases/download/$VERSION/install.sh"
curl -fsSLO "https://github.com/mangue-dev/minddy/releases/download/$VERSION/install.sh.sigstore.json"
sudo docker run --rm --user "$(id -u):$(id -g)" --tmpfs /tmp --env HOME=/tmp -v "$PWD:/work:ro" \
  ghcr.io/sigstore/cosign/cosign:v3.1.6@sha256:7d08ec40d6f6fd9ced81a498c367ee6d4dd90d73218f58a791f78661bdbef769 \
  verify-blob --bundle /work/install.sh.sigstore.json \
  --certificate-identity https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com /work/install.sh
sudo MINDDY_VERSION=$VERSION sh install.sh
```

Dopo il comando puoi aggiungere qualsiasi opzione del programma di installazione, per esempio `--mode full --app-url https://tickets.example.com --admin-email ops@example.com`. La crittografia dello spazio di lavoro e le [variabili dell’istanza modificabili dalla dashboard di amministrazione](/docs/instance-administration#instance-variables) sono attive; `--encryption disabled` o `--config-overrides disabled` le disattiva al momento dell’installazione.

Domande, segreti e migrazioni vengono eseguiti nell’immagine `minddy-ops`, fissata per digest nella release, che non riceve mai il socket Docker. La configurazione va in `/etc/minddy`: `minddy.env` con i segreti generati, `minddy.env.app` con le sole variabili lette dall’applicazione e `minddyctl.conf`. Con il profilo full, i file ufficiali di Supabase e i loro dati si trovano in `/var/lib/minddy/supabase`. Il programma di installazione scarica poi le immagini, avvia lo stack, applica le migrazioni e mostra l’indirizzo. Subito prima chiede la passphrase dei backup, o ne genera una se premi Invio, e attiva un backup giornaliero. Registrati con l’email dell’amministratore: quell’account diventa l’amministratore dell’istanza.

Gestisci l’istanza con `minddyctl`: `status`, `logs`, `doctor`, `migrate`, `up` dopo aver modificato `/etc/minddy/minddy.env`, e `down`. Per il backup e il ripristino del server, vedi [Backup e ripristino](/it/documentazione/backups-and-restoration#minddyctl). Il programma di installazione non sposta un server installato su un’altra release; vedi [Aggiornamenti dell’istanza](/it/documentazione/update-an-instance#minddyctl).

### Installare dai sorgenti {#install}

Questa procedura richiede sul server Node.js 24, `pnpm`, la CLI di Supabase e `psql`. Esegui `pnpm self-host:install` dalla directory della release. Seleziona il profilo managed o full, l’origine dell’applicazione e l’indirizzo dell’amministratore. Per il profilo full, recupera prima il checkout upstream fissato. Il programma di installazione scrive un file di ambiente con permessi `0600`, genera i segreti mancanti con valori distinti, scarica le immagini del profilo scelto, avvia i servizi ed esegue un bootstrap idempotente. Mantiene il riferimento fissato dell’immagine e i segreti già presenti. Il programma chiede anche se cifrare i contenuti dello spazio di lavoro: `--encryption enabled` (predefinito) o `--encryption disabled` risponde senza interazione e scrive `MINDDY_CONTENT_ENCRYPTION_ENABLED` con una `MINDDY_DATA_ROOT_KEY` indipendente. Una nuova esecuzione mantiene la scelta salvata e rifiuta una scelta diversa; consulta la [crittografia dello spazio di lavoro](/it/documentazione/workspace-encryption#workspace-encryption) prima di modificarla. Chiede anche se gli amministratori possono modificare le variabili dell’istanza dalla dashboard di amministrazione; `--config-overrides enabled` (predefinito) o `--config-overrides disabled` risponde senza interazione e scrive `MINDDY_CONFIG_OVERRIDES`. Vedi [modificare le variabili dell’istanza](/docs/instance-administration#instance-variables). L’esempio usa il digest `IMAGE` verificato nell’articolo sulla compatibilità. Per ricevere davvero le email di Auth, aggiungi inizialmente `--skip-start`, poi configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_ADMIN_EMAIL` e `SMTP_SENDER_NAME` nel file protetto prima di ripetere l’installazione. Mantieni `ENABLE_EMAIL_AUTOCONFIRM=false`. Il valore `supabase-mail` è un segnaposto e non corrisponde a una casella di posta per la produzione.


Prima dell’avvio, confronta `MINDDY_RELEASE` e `MINDDY_IMAGE` nel file protetto con la voce di compatibilità scelta e l’asset container verificato. Il programma di installazione copia `MINDDY_RELEASE` dal modello di distribuzione della release e `--image` cambia soltanto il riferimento dell’immagine; non esiste un’opzione `--release`. Il modello di v0.11.0, per esempio, indica ancora 0.10.30. Se il valore differisce dalla release che installi, prepara il file con `--skip-start`, imposta esplicitamente `MINDDY_RELEASE` su quella release e conserva il riferimento immutabile verificato. Non sostituire le credenziali generate né le chiavi di cifratura.

```bash
sudo install -d -m 0700 -o "$(id -un)" /etc/minddy
node scripts/fetch-official-supabase.mjs --destination /srv/minddy/supabase
pnpm self-host:install -- --non-interactive --mode full \
  --app-url http://192.168.1.50 --admin-email ops@example.com \
  --supabase-dir /srv/minddy/supabase --image "$IMAGE" --skip-start
```


Il comando precedente crea `/etc/minddy/minddy.env` fuori dalla directory della release, così le release successive leggono lo stesso file; la prima riga crea la cartella una sola volta. Prima di scrivere qualsiasi cosa, il programma di installazione verifica che siano installati la CLI di Supabase e `psql`, necessari al bootstrap. Modifica questo file protetto, poi esegui di nuovo lo stesso comando senza `--skip-start` per avviare il profilo ed eseguire il bootstrap. Origini, immagine e segreti esistenti rimangono nel file protetto.

Se esegui questo profilo full su macOS con Docker Desktop, applica l’[override del volume per Storage su filesystem](/it/documentazione/storage-and-attachments#docker-desktop) prima del primo avvio e conserva `RESTORE_OVERRIDE` in ogni operazione Compose successiva. Il bind mount su un host Linux e questo profilo con volume con nome richiedono archivi dei byte diversi: usa la procedura di backup e ripristino corrispondente.

### Verificare prima di accogliere utenti {#accept}

I profili di riferimento includono lo scheduler; non contengono alcun runner di codice e non montano il socket Docker. Non esporre su Internet PostgreSQL né le porte dei servizi interni. Esegui il doctor con il file di ambiente dell’istanza e il file Compose upstream del profilo full. Verifica la conferma dell’account, l’accesso, l’autenticazione MFA, la reimpostazione della password, la creazione di progetti e ticket, il caricamento e il download degli allegati e Realtime in due sessioni. Una risposta 200 da `/api/health` dimostra soltanto che l’applicazione è attiva. Se l’installazione si interrompe, esegui di nuovo l’installer con lo stesso contesto Compose e il file di ambiente protetto; non azzerare i dati. Prima di accogliere un team, prepara un backup su un altro host e verifica il ripristino su una destinazione vuota.




## Installare con Supabase gestito o dai sorgenti {#managed-or-source-installation}

Supabase gestito indica chi opera il backend. Può essere usato sia con l’immagine OCI ufficiale sia con un server compilato dai sorgenti. Distingui questi deployment nei registri di installazione e accettazione. Il backend deve fornire PostgreSQL, Auth, Storage e Realtime. Il percorso OCI managed guidato richiede un progetto su supabase.com, la sua URL pubblica, le chiavi anon e service-role e una connessione PostgreSQL raggiungibile dagli strumenti di bootstrap. Usa un progetto di tua proprietà, mai credenziali minddy Cloud.

![Schema: Il tuo progetto Supabase gestito. PostgreSQL, Auth, Storage, Realtime. Profilo OCI O applicazione dal tag. Job e backup specifici del profilo.](/documentation/it/managed-or-source-installation-flow.svg)

### Configurare Supabase gestito {#managed}

Esegui il comando seguente dalla release verificata. `IMAGE` è il digest controllato nell’articolo sulla compatibilità; ... indica valori di esempio che devi sostituire. Recupera le credenziali reali in privato e tienile fuori dalla cronologia della shell e dai log condivisi. L’installer conserva l’ambiente esistente, include lo scheduler e non attiva servizi opzionali senza configurazione. Configura separatamente SMTP Auth e i redirect esatti nel progetto Supabase.

Il profilo OCI `managed` pubblicato in v0.11.0 contiene lo stesso runner difettoso del profilo `full`, quindi l’installer invariato non può completare l’avvio. Usa una release successiva senza runner. Il comando seguente prepara la configurazione con `--skip-start`. Rileggi il file protetto conservando l’immagine verificata e i segreti generati, poi esegui di nuovo il comando senza `--skip-start`. Verifica il profilo `managed` prima di ammettere utenti. Non eseguire i comandi di backend locale del profilo full su un progetto del provider.

```bash
pnpm self-host:install -- --non-interactive --mode managed \
  --app-url https://tickets.example.com --admin-email ops@example.com \
  --supabase-url https://project.supabase.co --anon-key '...' \
  --service-role-key '...' --db-url 'postgresql://postgres:...@db.example.com:5432/postgres' \
  --image "$IMAGE" --skip-start
```

### Completare il deployment dai sorgenti {#source}

Per installare dai sorgenti, installa le dipendenze bloccate del tag, fornisci l’ambiente minddy e Supabase, esegui bootstrap e build e avvia il server di produzione dietro un proxy. Imposta `MINDDY_PUBLIC_*` prima dell’avvio. Devi fornire uno scheduler persistente con le chiamate autenticate descritte nell’articolo sulla rete: un build non esegue i job. Verifica migrazioni e Storage, poi Auth, ticket, byte degli allegati e Realtime. Per il backup usa la procedura logica o del provider. Un server dai sorgenti non valida l’installazione OCI.

```bash
pnpm install --frozen-lockfile
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm build
pnpm start
```
