---
{
  "id": "update-an-instance",
  "locale": "es",
  "title": "Actualizaciones de la instancia",
  "shareHighlights": [
    {
      "text": "Actualizaciones",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Actualiza una instancia autoalojada de minddy una versión publicada cada vez: haz una copia de seguridad, aplica las migraciones y verifica la recuperación antes de reabrir.",
  "topic": "Administrar una instancia",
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
    "language": "agent:claude-code (es 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-654 changed sentences translated from en; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (es MIN-654 changed passages translated from en; self-reviewed against the locale glossary and the informal register; agent review, not human acceptance); agent:claude-code (es MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (es MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (es MIN-1144 passages translated from en revision 13, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Actualizar una instancia conservando la recuperación"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/es/update-an-instance-flow.svg",
      "alt": "Diagrama: Parar escrituras y tareas. Sellar copia completa anterior. Migraciones destino, luego aplicación. Verificar recuperación y reabrir.",
      "caption": "Sigue las etapas en este orden. Parar escrituras y tareas. Sellar copia completa anterior. Migraciones destino, luego aplicación. Verificar recuperación y reabrir.",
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
            "title": "Parar escrituras y tareas"
          },
          {
            "title": "Sellar copia completa anterior"
          },
          {
            "title": "Migraciones destino, luego aplicación"
          },
          {
            "title": "Verificar recuperación y reabrir"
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

## Actualizar una instancia conservando la recuperación {#update-an-instance}

En un servidor instalado con `minddyctl`, usa [`minddyctl update`](#minddyctl) en lugar de los pasos siguientes. Actualiza una versión publicada cada vez. Revisa las notas, las diferencias de migraciones y las entradas de compatibilidad. No combines una actualización de minddy con una nueva versión principal de PostgreSQL ni con el cambio de imágenes Supabase sueltas. Cuando la entrada de destino fija una nueva versión oficial de Supabase, [traslada la copia de Supabase](#supabase-release) durante la misma interrupción. Verifica el código de destino, las sumas de los archivos y el digest OCI y prepara un directorio de versión independiente con dependencias fijadas. Anuncia la interrupción y el plazo para cancelar. Confirma una copia externa utilizable y una restauración reciente. Conserva la aplicación actual lista para reiniciar y su entorno protegido.

Algunas migraciones eliminan definitivamente datos de funciones retiradas. La actualización de v0.11.0 a v0.20.0 elimina los registros de dominios personalizados, las ejecuciones y conversaciones del agente de código con su historial y sus conexiones, y las vistas guardadas de la paleta de comandos (marcadores personales; las vistas de tablero se conservan). Después de estas migraciones, solo la copia completa anterior a la actualización puede recuperarlos.

![Diagrama: Parar escrituras y tareas. Sellar copia completa anterior. Migraciones destino, luego aplicación. Verificar recuperación y reabrir.](/documentation/es/update-an-instance-flow.svg)

## Actualizar el perfil full {#full}

Utiliza [el contexto Compose full de la copia en frío](/es/documentacion/backups-and-restoration#context). Detén las entradas públicas, todas las escrituras, los workers y el planificador; después crea la copia sellada completa. Copia el entorno actual con permisos `0600` a `TARGET_ENV_FILE` y modifica solo `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` y `MINDDY_ENV_FILE` para el destino verificado. Conserva las URL, las credenciales, las claves de cifrado y las opciones de funcionalidades. Elimina `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` y las variables de Vercel Sandbox `VERCEL_TOKEN`, `VERCEL_TEAM_ID` y `VERCEL_PROJECT_ID` si una versión anterior los dejó: la aplicación ya no los lee, y `--remove-orphans` elimina el contenedor retirado `agent-runner`. La secuencia siguiente arranca las dependencias del backend, aplica las migraciones del destino y verifica la aplicación mientras el planificador y Caddy permanecen detenidos. El perfil full ya no inicia Studio, postgres-meta, Supavisor, imgproxy ni Edge Functions, que minddy no utiliza; la línea `rm` tras el último `compose up` elimina los contenedores que dejó una versión anterior. En un servidor `minddyctl`, `sudo minddyctl studio` abre Studio cuando lo necesites.

Al actualizar de v0.10.30 a v0.11.0, la versión de destino introduce `MINDDY_DATA_ROOT_KEY`. Añade la clave solo si la configuración existente no contiene una raíz y conserva todos los secretos que ya cifran las credenciales. El comando siguiente escribe una nueva raíz de 32 bytes directamente en el archivo de destino protegido, sin mostrarla, y se niega a sustituir un valor guardado no válido. Si el origen es v0.11.0 o posterior, la raíz normalmente ya existe y el comando solo la comprueba. La raíz por sí sola no activa el cifrado del contenido: un entorno sin `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` lo mantiene desactivado.

Las versiones posteriores a la v0.50.0 firman las sesiones del perfil full con un par de claves ES256 propio de la instancia, así que la aplicación comprueba cada sesión por sí misma en lugar de preguntar a Auth en cada petición. La clave privada, en `JWT_KEYS`, solo llega a Auth; la clave pública, en `JWT_JWKS`, va a PostgREST y Realtime. El paso `ensureSigningKeys` de abajo añade las dos al archivo de destino cuando no tiene ninguna y nunca sustituye claves ya definidas. Las sesiones abiertas antes de la actualización siguen siendo válidas, y Storage sigue comprobando las URL firmadas solo con el secreto JWT.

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

## Pasar a una nueva versión fijada de Supabase {#supabase-release}

La v0.20.1 fija Supabase oficial `self-hosted/v0.8.3` en lugar de `self-hosted/v0.7.2`, lo que corrige los avisos de seguridad de Storage y Realtime de octubre de 2026. La v0.40.0 fija `self-hosted/v0.8.4` en lugar de `self-hosted/v0.8.3`; ejecuta la misma secuencia al actualizar desde la v0.30.1. La v0.60.0 fija `self-hosted/v0.8.7` en lugar de `self-hosted/v0.8.4`, lo que incorpora las correcciones de Storage y Auth descritas más abajo; ejecuta la misma secuencia al actualizar desde la v0.50.0 o una versión anterior. Cuando la entrada de destino fija otra versión de Supabase, ejecuta los comandos siguientes en el perfil full, después de la copia sellada y antes de la secuencia de actualización anterior. Nunca extraigas el nuevo commit en el directorio de Supabase existente, que contiene los archivos de la base de datos y de Storage. Descárgalo en un directorio nuevo con las herramientas de destino y luego traslada los datos con todos los servicios detenidos. Desde `self-hosted/v0.8.3`, Envoy sustituye a Kong y el servicio de pasarela se llama `api-gw`, por lo que la secuencia elimina el contenedor detenido `supabase-kong`. El entorno protegido no necesita ninguna variable nueva.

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

Después ejecuta la secuencia de actualización del perfil full. Conserva el directorio anterior de Supabase hasta que la instancia reabierta supere sus comprobaciones. Para volver atrás, restaura la copia sellada con la versión anterior y su commit de Supabase guardado.

Las versiones oficiales de Supabase hasta `self-hosted/v0.8.3` incluida traen una versión de Storage afectada por GHSA-2p28-q2vx-mw6w: una petición S3 firmada interceptada puede reenviarse después de caducar. minddy no usa el endpoint S3 de Storage, así que las versiones posteriores a la v0.20.1 lo desactivan en el perfil full y rechazan `/storage/v1/s3` en Caddy. En la v0.20.1 o anteriores, añade este bloque al `compose.full.yml` de tu directorio de release actual y ejecuta `compose up -d --wait storage`. Si usas tu propio Supabase para el perfil managed, actualiza Storage a la 1.84.14 o posterior, o define en él `S3_PROTOCOL_ENABLED=false`. Un proyecto de Supabase Cloud recibe la corrección de Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

La versión de Storage de `self-hosted/v0.8.3` también está afectada por GHSA-fgvp-cqg6-q8h2: una petición con un token firmado válidamente con `role: "none"` se salta la seguridad a nivel de fila de las tablas de Storage. Solo un emisor de tokens en el que la instancia confía puede firmar un token así, y los perfiles de referencia no tienen ninguno: minddy solo firma las claves `anon` y `service_role`, y Auth firma el rol guardado para cada usuario, que minddy nunca cambia. La v0.40.0 pasa el perfil full a `self-hosted/v0.8.4`, que trae el Storage corregido; no actualices la imagen de Storage por separado. En la v0.30.1 o anteriores, comprueba que el servicio `auth` no define ninguna variable `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` y que todos los usuarios tienen el rol `authenticated`. Si hay un hook activo, quítalo o haz que emita un rol de base de datos existente; los tokens que ya firmó siguen siendo válidos hasta que pase `JWT_EXPIRY`. Si usas tu propio Supabase para el perfil managed, actualiza Storage a la 1.89.9 o posterior. Un proyecto de Supabase Cloud recibe la corrección de Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

Storage antes de la 1.105.1 acepta una URL firmada con cualquier clave del conjunto de claves en el que confía (GHSA-96wh-5j83-x95c). La primera versión oficial de Supabase con la corrección es `self-hosted/v0.8.7`. Solo quien tenga la parte privada de una de esas claves puede falsificar una URL así. Los perfiles de referencia no dan ningún conjunto de claves a Storage: comprueba las URL firmadas solo con el secreto JWT, y quien tiene ese secreto ya controla la instancia. Las versiones posteriores a la v0.50.0 fijan un conjunto vacío en `storage` en el perfil full, para que una clave añadida más tarde para otro servicio no llegue a Storage. En la v0.50.0 o anteriores, el comando siguiente debe mostrar `no key set` o `{"keys":[]}`; si no, añade el bloque siguiente al `compose.full.yml` de tu directorio de release actual y ejecuta `compose up -d --wait storage`. Storage hasta la 1.89.9 incluida también permite que una URL de subida S3 prefirmada copie cualquier objeto (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` trae Storage 1.89.12 y el perfil full desactiva el protocolo S3. Si usas tu propio Supabase para el perfil managed, actualiza Storage a la 1.105.1 o posterior, que corrige ambos. Un proyecto de Supabase Cloud recibe las correcciones de Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

Auth antes de la 2.200.0 acepta los tokens de su propio servidor OAuth 2.1 en endpoints reservados a la sesión del usuario (GHSA-3vm6-7667-4q5h). Una aplicación autorizada por el usuario podía así cambiar los datos de su cuenta y, en algunas configuraciones, su contraseña. La primera versión oficial de Supabase con la corrección es `self-hosted/v0.8.7`. Una instancia solo está expuesta si ese servidor OAuth está activado. Está desactivado por defecto y minddy no lo usa: los agentes conectados por MCP pasan por el servidor OAuth de la aplicación. Las versiones posteriores a la v0.50.0 lo mantienen desactivado en el perfil full y en la instancia local. En la v0.50.0 o anteriores, en el perfil full, el comando siguiente debe mostrar `false` o `not set`; si no, añade el bloque siguiente al `compose.full.yml` de tu directorio de release actual y ejecuta `compose up -d --wait auth`. Los tokens ya emitidos siguen siendo válidos hasta que transcurra `JWT_EXPIRY`. Si usas tu propio Supabase para el perfil managed, actualiza Auth a la 2.200.0 o posterior, o mantén desactivado su servidor OAuth. Un proyecto de Supabase Cloud recibe la corrección de Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

Auth antes de la 2.199.0 puede entregar una cuenta que tiene una dirección de correo y un número de teléfono cuando solo uno de los dos está confirmado (GHSA-r7g6-jjgr-mh3q): un registro con el que no lo está abre la cuenta sin su contraseña. La primera versión oficial de Supabase con la corrección es `self-hosted/v0.8.6`. minddy nunca crea una cuenta así. La API de administración de Auth, Studio, una consulta SQL o la vinculación manual de cuentas sí pueden hacerlo. La vinculación manual está desactivada por defecto, y las versiones posteriores a la v0.50.0 la mantienen desactivada en el perfil full y en la instancia local. En el perfil full, ejecuta los comandos siguientes. En la v0.50.0 o anteriores, el primero debe mostrar `false` o `not set`; si no, añade esta variable con el valor `"false"` al `compose.full.yml`, junto a `GOTRUE_OAUTH_SERVER_ENABLED` como arriba, y ejecuta `compose up -d --wait auth`. Mientras Auth sea anterior a la 2.199.0, el segundo debe mostrar `0`; si no, comprueba con el titular de cada cuenta la dirección o el número sin confirmar y después confirma o elimina esa dirección o ese número. Si usas tu propio Supabase para el perfil managed, actualiza Auth a la 2.199.0 o posterior. Un proyecto de Supabase Cloud ya tiene la corrección.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Las versiones oficiales de Supabase hasta `self-hosted/v0.8.7` incluida traen PostgreSQL 17.6, afectado por CVE-2026-6460: un rol de base de datos que puede crear objetos puede ejecutar código en el servidor de base de datos. Desde la v0.40.0, las versiones fijan la imagen corregida `supabase/postgres:17.12.0.000` en `db` en el perfil full. Sigue en PostgreSQL 17, así que los datos existentes arrancan tal cual, sin conversión. En la v0.30.1 o anterior, haz una copia sellada, añade la línea `image` de abajo bajo `db` en el `compose.full.yml` de tu directorio de release actual y ejecuta `compose up -d --wait`.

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

El primer comando debe mostrar 17.12 o posterior. El segundo lista las extensiones que hay que actualizar; desde 17.6 lista `supabase_vault`, que actualiza el tercer comando. Si usas tu propio Supabase para el perfil managed, pasa PostgreSQL a 17.12 o posterior (15.20 en PostgreSQL 15). Un proyecto de Supabase Cloud se actualiza desde su panel cuando Supabase ofrezca la 17.12.

## Distinguir operaciones managed y fuentes {#managed-source}

Para managed OCI, sigue la misma secuencia de entorno e imagen de destino usando las copias y el acceso a las migraciones de la base de datos y Storage admitidos por el proveedor, sin iniciar servicios de base de datos locales. Para instalar desde el código, compila la etiqueta de destino, bloquea las escrituras por API, crea una copia lógica o del proveedor, aplica bootstrap con el código de destino e inicia el servicio de producción en mantenimiento. No sustituyas OCI por un servidor compilado para validar una actualización OCI. No inicies el código anterior sobre un esquema modificado salvo que la versión garantice expresamente la compatibilidad.

Los comandos Compose siguientes solo corresponden a un backend controlado por el operador. Con Supabase gestionado, sustituye su parada, inicio y acceso a migraciones por las operaciones admitidas por el proveedor, conservando el entorno protegido y la copia completa.

Para la secuencia desde el código, `MINDDY_REPO` es el repositorio versionado y `SUPABASE_COMPOSE_DIR` es el backend controlado por el operador, como en [el contexto de copia lógica](/es/documentacion/backups-and-restoration#outage). Define `TO_TAG` con la siguiente etiqueta realmente publicada y verificada y `TARGET_RELEASE_DIR` con su checkout separado, ya compilado. Configura `SUPABASE_DB_URL`, `MINDDY_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en privado para ese destino. Tras bootstrap y verify, inicia `pnpm start` o el supervisor ya configurado, manteniendo las entradas y los trabajos cerrados hasta completar las verificaciones.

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

## Servidores gestionados con minddyctl {#minddyctl}

Un servidor instalado con [un solo comando](/es/documentacion/installation#one-command) guarda su configuración en `/etc/minddy` y su versión en `/opt/minddy/current`. Se actualiza con un botón o un comando; los procedimientos anteriores son para las instancias que `minddyctl` no gestiona.

En la [consola de administración](/es/documentacion/instance-administration#instance-health), la pestaña **Instancia** tiene una sección **Actualizaciones**. Cuando sale una versión, muestra **Actualización disponible** con un enlace a las notas de la versión. **Actualizar** pide una confirmación y tu código de doble autenticación; después, el agente del servidor ejecuta la actualización: la sección muestra cada paso, y la página vuelve en cuanto la nueva versión responde. **Última actualización** indica luego cómo terminó. En el servidor, la misma actualización es un solo comando; `--check` solo indica qué versión viene después:

```bash
sudo minddyctl update --check
sudo minddyctl update
```

`minddyctl update` descarga la versión y verifica su firma como hace el instalador, y luego comprueba el paso con la tabla de compatibilidad de la versión. Hace una copia de seguridad del servidor con [`minddyctl backup`](/es/documentacion/backups-and-restoration#minddyctl), escribe las nuevas referencias de imagen en `/etc/minddy/minddy.env`, descarga las imágenes, aplica las migraciones e inicia la nueva versión. Termina comprobando que la aplicación responde con esa versión.

Las versiones se instalan de una en una: `update` pasa a la versión siguiente a la instalada, nunca más allá. Ejecútalo de nuevo para cada versión hasta la más reciente. `--to` nombra explícitamente la versión siguiente y rechaza cualquier otra. Cuando la versión siguiente mueve los archivos oficiales de Supabase del perfil completo, `update` se detiene antes de cambiar nada; las notas de esa versión indican los pasos.

Si un paso falla antes de que la nueva versión esté en su sitio, no ha cambiado nada y la versión instalada sigue funcionando. Si la nueva versión no arranca o no responde, `minddyctl` repone los archivos y la configuración de la versión anterior y la vuelve a iniciar, con los mismos datos: las migraciones de cada versión siguen siendo compatibles con la anterior. Para volver atrás a mano después de una actualización que funcionó, ejecuta `sudo minddyctl rollback`. Si la versión anterior tampoco funciona con los datos, restaura la copia hecha antes de la actualización con [`minddyctl restore`](/es/documentacion/backups-and-restoration#minddyctl-restore).

En el perfil full, `minddyctl up` y `minddyctl update` también añaden las [claves de firma de las sesiones](#full) a `/etc/minddy/minddy.env` cuando no tiene ninguna. Una vuelta atrás repone la configuración guardada antes de la actualización, sin esas claves: cada navegador renueva entonces su sesión una vez, sin volver a iniciar sesión.

En un servidor cuyo `minddyctl` aún no tiene el comando `update`, ejecuta el instalador con `--update`. Verifica y coloca la versión más reciente, o la que indica `MINDDY_VERSION`, y luego ejecuta el `minddyctl update` de esa versión:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Volver a instalar sin `--update` nunca cambia la versión de un servidor instalado. El mismo comando termina una instalación de la v0.60.0, cuyo instalador se detiene antes de la frase de contraseña de las copias, la copia diaria y el agente del servidor: pasa el servidor a la última versión y los configura.

Una instancia instalada desde el código fuente puede pasar a gestionarse con `minddyctl` sin reinstalarla. Su entorno protegido debe ser `/etc/minddy/minddy.env` (permisos `0600`); si está en otro sitio, muévelo antes. Ejecuta el instalador con `--adopt`: verifica y coloca los archivos de la versión y, en lugar de hacer las preguntas de instalación, adopta la instancia. La aplicación conserva la versión que fija `MINDDY_IMAGE` en el entorno. Para el perfil full, `--supabase-dir` indica el directorio oficial de Supabase que contiene `docker/volumes`. Después reinicia los servicios con los archivos de la versión y compruébalos:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

El proyecto Compose conserva su nombre, así que `up` recrea los mismos contenedores y conserva sus datos. `adopt` comprueba las variables obligatorias, escribe `minddy.env.app` y `minddyctl.conf` y no cambia nada más. A partir de ese momento, Compose lee los archivos de esta versión desde `/opt/minddy/current`.

En el perfil full, Auth firma las sesiones con una clave propia de la instancia. Las versiones posteriores a la v0.60.2 permiten sustituirla; hazlo una vez al año. La API se detiene alrededor de un segundo, las actualizaciones en directo unos segundos más, y nadie pierde la sesión:

```bash
sudo minddyctl signing-key rotate
# Una hora después, cuando hayan caducado los tokens de acceso de la clave anterior:
sudo minddyctl signing-key retire
```

`rotate` firma las sesiones nuevas con una clave nueva y sigue aceptando las de la anterior; `retire` pone fin a eso. Ninguno de los dos sustituye `JWT_SECRET`: si se ha filtrado `/etc/minddy/minddy.env` o una copia de seguridad descifrada, no bastan.

## Verificar el resultado {#verify}

Ejecuta doctor en mantenimiento antes de reabrir las entradas y los trabajos y ejecútalo normalmente después. Inicia sesión, comprueba los identificadores de proyectos e incidencias, crea o edita datos de demostración y sube y descarga un adjunto comparando su SHA-256. Prueba Realtime y un trabajo inocuo. Una clave de integración revocada debe seguir siendo rechazada. Registra el digest y el historial de migraciones. Si falla la verificación, mantén el entorno fallido detenido. Para volver a una versión incompatible tras migrar, restaura el conjunto completo anterior en un destino vacío. No se generan migraciones inversas.
