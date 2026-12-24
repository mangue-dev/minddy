---
{
  "id": "backups-and-restoration",
  "locale": "es",
  "title": "Copias de seguridad y restauración",
  "shareHighlights": [
    {
      "text": "Copias de seguridad",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Hacer la copia de un servidor minddyctl sin detenerlo y restaurarlo en el mismo servidor o en uno nuevo, o conservar a mano base de datos, Storage, configuración y claves y restaurarlos en un destino vacío.",
  "topic": "Administrar una instancia",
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
    "language": "agent:claude-code (es MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, translated from en in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (es MIN-1145 new minddyctl section translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (es MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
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
    "Copia y restauración de un servidor instalado con minddyctl",
    "Crear una copia en frío del perfil full con archivos",
    "Crear copias lógicas o gestionadas por el proveedor",
    "Restaurar un conjunto completo sobre un destino vacío"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/es/restore-and-roll-back-flow.svg",
      "alt": "Diagrama: Copia completa externa verificada. Destino vacío aislado y versiones iguales. Restaurar base, bytes y claves juntos. Verificar cuenta, contenido y archivos antes de abrir.",
      "caption": "Sigue las etapas en este orden. Copia completa externa verificada. Destino vacío aislado y versiones iguales. Restaurar base, bytes y claves juntos. Verificar cuenta, contenido y archivos antes de abrir.",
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
            "title": "Copia completa externa verificada"
          },
          {
            "title": "Destino vacío aislado y versiones iguales"
          },
          {
            "title": "Restaurar base, bytes y claves juntos"
          },
          {
            "title": "Verificar cuenta, contenido y archivos antes de abrir"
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

Una copia recuperable conserva juntos la base de datos, los archivos de Storage, la configuración, las claves de cifrado y la versión de la aplicación. Elige el procedimiento de sistema de archivos, lógico o del proveedor para el perfil instalado. Guarda el conjunto correspondiente fuera del servidor y ensaya la restauración en un destino vacío. Al restaurar la copia pueden perderse las escrituras posteriores a su creación.

## Copia y restauración de un servidor instalado con minddyctl {#minddyctl}

Un servidor instalado con [un solo comando](/es/documentacion/installation#one-command) hace su copia de seguridad cada noche sin detenerse. Cada copia es un archivo cifrado que contiene la base de datos, los archivos de Storage, la configuración de `/etc/minddy` y las claves que abren los datos: `MINDDY_DATA_ROOT_KEY` y el secreto JWT. La base de datos se lee desde una sola instantánea: tu equipo sigue trabajando durante la copia, y el archivo corresponde a un solo momento. Los procedimientos de las secciones siguientes siguen siendo válidos para las instancias instaladas desde el código fuente, y como último recurso.

### Hacer una copia ahora {#minddyctl-backup}

```bash
sudo minddyctl backup
```

El archivo se guarda en `/var/lib/minddy/backups`. Su nombre lleva la fecha y la versión que lo creó, por ejemplo `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Define `MINDDY_BACKUP_DIR` en `/etc/minddy/backup.env` para guardarlo en otro lugar. Antes de empezar, la copia comprueba el espacio libre y se detiene si el disco no puede contener aproximadamente el doble de la base de datos más los archivos de Storage. Una copia fallida termina con un código distinto de cero, muestra el motivo y lo registra en `/var/lib/minddy/status/backup.json`. Las copias programadas también escriben en `journalctl -u minddy-backup`.

Con el perfil managed, el archivo solo contiene la configuración y las claves. La base de datos y los archivos siguen en tu proyecto de Supabase: para ellos, confía en sus copias de seguridad.

### Guardar la frase de contraseña {#minddyctl-passphrase}

Los archivos se cifran con una frase de contraseña (AES-256-GCM, con una clave derivada por scrypt). El instalador te la pide, o genera una si pulsas Intro, y la guarda en `/etc/minddy/backup.passphrase` con el modo `0600`. Guarda una copia fuera del servidor, por ejemplo en un gestor de contraseñas. Nadie puede leer un archivo sin ella, y una restauración en un servidor nuevo la necesita. Para cambiarla:

```bash
sudo minddyctl backup passphrase
```

Los archivos nuevos usan la nueva frase. Los anteriores conservan la anterior: guárdala hasta que caduquen.

### Programación, retención y copia fuera del servidor {#minddyctl-schedule}

La instalación activa una copia diaria a las 03:30 con el temporizador de systemd `minddy-backup.timer`. Puede empezar hasta 10 minutos más tarde, y se ejecuta en el siguiente arranque si el servidor estaba apagado a esa hora. Para cambiar la hora, desactivarla o ver la próxima ejecución:

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

En un host sin systemd, ejecuta `minddyctl backup` desde tu propio programador de tareas. Después de cada copia, minddy conserva el archivo más reciente de cada uno de los últimos 7 días que tienen uno y de cada una de las últimas 4 semanas, y borra los demás. Define `MINDDY_BACKUP_KEEP_DAILY` y `MINDDY_BACKUP_KEEP_WEEKLY` en `/etc/minddy/backup.env` para conservar más o menos.

Estos archivos están en el disco del servidor y se pierden con él. Para copiar cada archivo a un bucket compatible con S3, añade el destino a `/etc/minddy/backup.env`:

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

La dirección debe usar `https://`. Si la copia al bucket falla, la copia de seguridad falla. La retención solo borra los archivos del servidor: define una regla de caducidad en el bucket para las copias.

### Enviar cada cambio al bucket {#minddyctl-continuous}

Con el perfil completo, minddy también puede enviar los cambios al bucket durante todo el día. Si se pierde el servidor, a la base de datos le faltan como mucho unos 5 minutos de cambios en lugar de un día, y puedes devolverla a un momento elegido. Define los valores `MINDDY_BACKUP_S3_` de arriba y actívalo:

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` descarga WAL-G de GitHub, comprueba que el bucket acepta un archivo cifrado y reinicia la base de datos: minddy no responde durante unos 20 segundos. Después, el servidor envía los cambios de la base de datos al menos cada 5 minutos, los archivos nuevos de Storage cada hora y una copia de la base de datos cada noche. Todo se cifra antes de salir del servidor.

Ejecuta `sudo minddyctl backup` justo después de activarlo y guarda ese archivo y su frase de contraseña fuera del servidor. El archivo contiene la clave que abre el contenido del bucket, y una restauración en un servidor nuevo parte de un archivo, así que conserva también la copia diaria.

minddy conserva al menos los últimos 21 días y borra lo anterior. Para cambiarlo, define `MINDDY_BACKUP_CONTINUOUS_DAYS` en `/etc/minddy/backup.env`, de 7 a 365, y ejecuta `sudo minddyctl up`. Si el bucket tiene una regla de caducidad, limítala a los archivos de copia, cuyos nombres empiezan por `minddy/minddy-` con el prefijo de arriba. Una regla que también incluya la carpeta `continuous/` hace imposibles las restauraciones.

Mientras el bucket no responde, los cambios esperan en el disco del servidor: hasta 5 GB al día en un servidor con poca actividad, más en uno muy usado. La pestaña **Instancia** de Administración muestra **Con retraso** cuando alguno lleva más de diez minutos esperando.

### Comprobar un archivo {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

La comprobación descifra el archivo y verifica el SHA-256 de cada fichero. Restaura la base de datos en un contenedor PostgreSQL desechable sin acceso a la red, compara las tablas y su número de filas con el archivo y comprueba la última migración. Después abre una muestra de las claves de datos almacenadas con la `MINDDY_DATA_ROOT_KEY` archivada. La instancia en marcha no se toca. El resultado se escribe en `/var/lib/minddy/status/verify.json`. Comprueba un archivo después de la primera copia programada y después de cada cambio de frase de contraseña.

### Restaurar en el mismo servidor {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Escribe `RESTORE` para confirmar, o añade `--yes` en un script. minddy se detiene durante la restauración, y los cambios hechos después de la copia se pierden. El comando comprueba el archivo antes de cambiar nada. Aparta la base de datos y los archivos de Storage actuales en `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` y conserva la configuración actual como `/etc/minddy/minddy.env.before-restore-<date>`. Luego arranca una base de datos nueva, aplica las migraciones hasta la última del archivo, carga todas las filas en una sola transacción y compara el número de filas con el archivo. Por último, aplica las migraciones más recientes, vuelve a poner los archivos de Storage y arranca minddy. Borra las carpetas `before-restore` cuando hayas comprobado la instancia.

La restauración rechaza un archivo creado por una versión más reciente de minddy o con otra versión de Supabase. Restáuralo con la versión que indica su nombre y actualiza después.

### Volver a un momento elegido {#minddyctl-restore-moment}

Con las [copias continuas](#minddyctl-continuous), indica una fecha y una hora con su zona horaria, `Z` para UTC o un desfase como `+01:00`, o `latest` para el último cambio:

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Se pierden todos los cambios hechos en la base de datos después de ese momento. minddy sigue funcionando durante la descarga y se detiene mientras vuelve a aplicar los cambios. Los archivos de Storage borrados desde entonces vuelven a su sitio, y los añadidos desde entonces se quedan. La base de datos sustituida queda aparte en `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>`: borra esa carpeta cuando hayas comprobado la instancia. Si los cambios no se pueden aplicar, vuelve la base de datos actual.

En un servidor nuevo con la misma arquitectura de procesador, restaura primero un archivo, como se describe más abajo. Al terminar, el comando muestra el comando `minddyctl restore --to latest --from` que aplica los cambios hechos después de ese archivo.

Después de una restauración, las copias siguen en una carpeta nueva dentro de `continuous/` en el bucket. Borra tú la carpeta anterior cuando ya no necesites volver a un momento que cubre.

### Restaurar en un servidor nuevo {#minddyctl-new-server}

Usa este procedimiento cuando el servidor se ha perdido, o para llevar minddy a otro servidor. Copia el archivo y el fichero de la frase de contraseña al servidor nuevo, por ejemplo en `/root`. Después instala la versión que indica el nombre del archivo con `--restore`, en lugar de responder a las preguntas de instalación:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

El instalador verifica y coloca la versión como en una instalación, y luego restaura la configuración, la base de datos y los archivos. La frase de contraseña pasa a ser la de este servidor, y se activa la copia diaria. La configuración restaurada conserva la dirección de la instancia: apunta su nombre DNS al servidor nuevo, y Caddy obtiene el certificado en cuanto el nombre se resuelve. Inicia sesión y descarga un adjunto antes de abrir la instancia a tu equipo.

## Crear una copia en frío del perfil full con archivos {#back-up-the-reference-instance}

En un servidor instalado con minddyctl, usa [`minddyctl backup`](#minddyctl-backup) en su lugar; allí esta copia en frío queda como último recurso. Este procedimiento Linux se aplica solo al perfil full de referencia con Storage filesystem de la distribución oficial de Supabase fijada en la matriz. Una restauración física exige la misma arquitectura y la imagen exacta de PostgreSQL. Para managed, S3 e instalaciones desde el código, utiliza el procedimiento lógico o del proveedor. Anuncia la interrupción de las escrituras y detén también los workers externos. Elige un destino cifrado, con espacio suficiente y fuera de los datos activos. No ejecutes `down --volumes` sobre la instancia de origen. La copia conserva juntos la base de datos, Auth, los registros y bytes de Storage, las migraciones, las políticas, las claves Vault, la configuración y las identidades de las versiones.

### Definir el contexto Compose instalado {#context}

Sustituye las rutas y la versión del ejemplo por las de la instancia instalada y define `MODE=full`. Incluye cualquier override de restauración existente en todos los comandos Compose. Usar solo `docker compose` upstream omite el overlay minddy y el entorno protegido. No ejecutes el archivo de entorno como código shell ni lo imprimas. La secuencia siguiente detiene todos los servicios antes de copiar los archivos de PostgreSQL.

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

### Sellar el conjunto correspondiente {#backup}

Ejecuta la copia en frío siguiente mientras todas las escrituras permanecen detenidas. Registra las identidades del código y de las imágenes, archiva los datos filesystem upstream y el volumen de claves `db-config` y conserva los archivos de despliegue y el entorno protegido. Si no encuentras `db-config`, interrumpe el procedimiento. Conserva los archivos de versión y los digests OCI, incluida la imagen de la base de datos por digest. Como la copia contiene la clave raíz y los datos cifrados, su confidencialidad depende del cifrado externo y de los controles de acceso.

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

### Verificar el resultado {#verify}

Copia el conjunto sellado a un disco o servidor independiente y verifica allí `SHA256SUMS`. Una segunda copia en el mismo servidor no protege frente a la pérdida de ese servidor. Conserva los certificados TLS por separado si tu política lo requiere. Si solo estás haciendo una copia, reinicia con `compose up -d --wait` después de verificarla. Antes de confiar en ella, restáurala sobre un destino vacío y aislado, inicia sesión con MFA, comprueba las incidencias conservadas y descarga adjuntos con el mismo SHA-256. Conserva también las claves históricas correspondientes.

El comando de copia en frío también detecta un volumen con nombre de Storage basado en archivos y archiva sus bytes por separado. Un montaje de directorio sigue cubierto por `supabase-docker.tar.gz`. Ninguno de los casos cubre un backend S3 o de un proveedor.

## Crear copias lógicas o gestionadas por el proveedor {#logical-and-provider-backups}

Para instalaciones desde el código, bases de datos gestionadas o Storage personalizado, asocia los comandos de base de datos, bytes originales y proxy a la misma instancia instalada. `self-host:backup`, `self-host:update` y `self-host:restore` son comprobaciones preliminares de solo lectura: no realizan las operaciones. Una copia completa conserva PostgreSQL con auth, los metadatos Storage y el historial de migraciones, los bytes originales de los archivos, la configuración protegida, las claves y las identidades exactas de minddy y Supabase en un punto coherente, sin escrituras concurrentes.

### Supabase gestionado por un proveedor {#provider}

Para Supabase gestionado por un proveedor, registra el proyecto, la versión de la base de datos, el identificador de la copia o snapshot y su punto de recuperación. Detén minddy, los workers y las escrituras programadas; después usa los controles de coherencia o mantenimiento que el proveedor admite para las escrituras directas de Auth, PostgREST y Storage. Si no existen esos controles, documenta la limitación: detener solo la aplicación no basta.

Utiliza las exportaciones SQL siguientes únicamente si el rol de base de datos y el proveedor las admiten, incluyendo Auth, metadatos Storage, historial de migraciones y políticas gestionadas. Conserva los bytes originales por separado mediante una exportación admitida o un snapshot inmutable del backend. Guarda el entorno y las claves minddy y la configuración Auth/SMTP, URL, proxy y trabajos bajo tu control. Los roles de plataforma y las claves `pgsodium` pueden pertenecer al proveedor; no los presentes como archivos locales.

Los bloques siguientes con `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` y tar filesystem solo se aplican a un backend controlado por el operador. Valida la restauración completa en un proyecto vacío independiente antes de confiar en la copia. No se ha realizado una copia ni una restauración de proveedor para esta revisión documental.

### Bloquear escrituras y exportar SQL {#outage}

Cierra la aplicación, los workers, el planificador y la API pública de Supabase. Detener solo el servidor web deja abiertas las escrituras de PostgREST y Storage. Define `SUPABASE_DB_URL` de forma privada, `FROM_TAG` con la etiqueta de la versión instalada actualmente y elige una `BACKUP_DIR` nueva y cifrada. Exporta SQL con las herramientas de la versión instalada. Comprueba que todos los archivos SQL tienen contenido y que `data.sql` incluye las instrucciones `COPY` para `auth.users`, `storage.objects` y las tablas de la aplicación. La exportación habitual omite el historial de migraciones, por lo que sus dos exportaciones separadas son obligatorias. Conserva también las políticas gestionadas de Storage y Realtime.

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

### Conservar bytes y configuración {#bytes}

Si controlas un Storage filesystem, detén storage e `imgproxy` tras exportar SQL y archiva su directorio conservando propietarios numéricos, ACL y atributos extendidos. Para S3, crea un snapshot o una versión inmutable de los bytes originales. No restaures mediante `/storage/v1/s3`: crea metadatos en conflicto. El proveedor controla los roles y el acceso filesystem de la plataforma; utiliza su procedimiento admitido y registra su alcance. Copia en privado la configuración de minddy y Supabase, los proxies, los trabajos, las plantillas Auth, el SMTP y cualquier clave raíz `pgsodium`. Incluye `MINDDY_DATA_ROOT_KEY` y los demás secretos conservados. SQL por sí solo no contiene los bytes de los adjuntos.

Para el backend fijado bajo control del operador, conserva el volumen `db-config` completo en lugar de copiar solo `pgsodium_root.key`. El helper siguiente conserva propietarios numéricos, permisos, ACL y atributos extendidos; guarda su imagen PostgreSQL exacta para la recuperación. Otro montaje de claves requiere un procedimiento verificado específico del backend. No omitas las claves ni supongas que una raíz nueva puede leer datos Vault restaurados.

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

### Verificar el resultado {#logical-and-provider-backups-verify}

Genera y verifica `SHA256SUMS` para el conjunto completo, cífralo, cópialo fuera del servidor y vuelve a verificarlo en el destino. Registra las identidades de las versiones e imágenes, los recuentos de objetos y los hashes de archivos de muestra. Una exportación correcta no demuestra una restauración. Prueba la restauración sobre un destino vacío con las versiones y la configuración guardadas antes de confiar en la copia, y documenta las limitaciones del proveedor.

## Restaurar un conjunto completo sobre un destino vacío {#restore-and-roll-back}

Restaura un archivo creado por `minddyctl backup` con [`minddyctl restore`](#minddyctl-restore), en el mismo servidor o [en uno nuevo](#minddyctl-new-server). La restauración sustituye los datos del destino; no fusiona dos instancias. Recupera la copia externa sellada, verifica `SHA256SUMS` y conserva intactos los datos de origen. Mantén detenidos las entradas públicas, el planificador y los workers externos del destino. La restauración física full exige la arquitectura y la imagen exacta de PostgreSQL guardadas. Prepara la etiqueta de código y el upstream fijado en directorios nuevos e instala las dependencias fijadas. Confirma que no existen datos de base de datos, objetos Storage ni un volumen `db-config` en el destino. No ejecutes el instalador o bootstrap habitual sobre el destino vacío antes de extraer una copia física.

![Diagrama: Copia completa externa verificada. Destino vacío aislado y versiones iguales. Restaurar base, bytes y claves juntos. Verificar cuenta, contenido y archivos antes de abrir.](/documentation/es/restore-and-roll-back-flow.svg)

### Restaurar archivos del perfil full {#physical}

Antes del primer `compose down`, define [el contexto Compose instalado de la instancia de origen](/es/documentacion/backups-and-restoration#context), incluyendo cualquier override existente. La secuencia siguiente retira los contenedores de origen ya detenidos sin borrar sus volúmenes. Utiliza rutas y nombres de volumen nuevos, extrae juntos PostgreSQL en frío y Storage, recupera `db-config` con la imagen guardada y compara esa imagen antes de iniciar PostgreSQL.

En el entorno protegido restaurado, modifica solo las rutas, las URL de origen públicas y las redirecciones Auth del destino. Conserva JWT, contraseñas, claves Vault y de aplicación e identidades de versión e imagen. Incluye `RESTORE_OVERRIDE` en todas las operaciones posteriores: omitirlo puede seleccionar los volúmenes de origen. Con una versión hasta la 0.50, recompila antes la función offline; después inicia las dependencias y la aplicación y comprueba el estado en mantenimiento antes de reabrir.

Si existe `storage-volume.tar.gz`, restáuralo en un volumen Linux nuevo con nombre y conecta ese volumen exacto mediante el override persistente antes de iniciar Storage. La comprobación de destino vacío también se aplica a este volumen.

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

### Restaurar un conjunto lógico {#logical}

Para restaurar una copia lógica, prepara un entorno vacío con las versiones PostgreSQL/Supabase, la configuración y las claves guardadas. Verifica la identidad de la base de datos y del backend Storage de destino antes de ejecutar SQL. Restaura roles, esquema y datos en una transacción, y después el historial de migraciones y las políticas gestionadas. Detén Storage y recupera los bytes filesystem o el snapshot S3 en un backend nuevo y vacío; no los subas por la API.

Los comandos siguientes de extracción lógica, `run.sh` y Storage filesystem solo se aplican a un backend controlado por el operador. Para Supabase gestionado, restaura la base de datos y los bytes originales en un destino vacío mediante el procedimiento admitido por el proveedor. Después configura e inicia minddy con [el procedimiento de instalación desde el código](/es/documentacion/installation#source). No ejecutes Compose local para un proyecto supabase.com. Usa el commit minddy guardado y conserva sus claves al configurar las URL de origen del destino aislado.

Tras el último bloque de compilación y verificación, inicia `pnpm start` o el supervisor registrado de la instalación desde el código. Mantén las entradas y los trabajos cerrados hasta completar las comprobaciones de recuperación.

Antes del primer arranque de la base, la secuencia siguiente restaura el archivo de claves en un volumen nuevo y añade un archivo único `docker-compose.restore-keys.*.yml` a la lista Compose instalada. Conserva ese override en todas las operaciones posteriores. Las copias antiguas que solo contienen `pgsodium_root.key` requieren un procedimiento verificado que restaure propietarios, permisos y montaje originales antes del arranque; la secuencia se detiene en vez de generar claves nuevas.

Prepara primero el checkout Supabase original guardado con sus archivos estáticos en `volumes/` y define `RESTORE_SUPABASE_DIR` como su directorio `docker`. El archivo de configuración excluye deliberadamente `volumes/` y no puede preparar ese checkout por sí solo. Los controles siguientes exigen el commit guardado y los archivos de inicialización y rechazan datos existentes en la base o Storage. Mantén cerrado el acceso público y ejecuta la secuencia Bash con `set -euo pipefail` para detenerse antes del arranque si falla un control o una extracción.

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

### Verificar el resultado {#restore-and-roll-back-verify}

Compara los recuentos guardados de base de datos y objetos. Inicia sesión con la cuenta y la MFA restauradas, lee el contenido cifrado de proyectos, incidencias y páginas y descarga muestras de cada bucket comparando SHA-256. Comprueba integraciones, claves revocadas, Realtime, trabajos, OAuth/MCP y URL de callback. Registra rutas, volúmenes, versiones, tiempo transcurrido y ventana observada de pérdida de datos. Tras un fallo de migración, utiliza el conjunto anterior. Las escrituras posteriores a la copia pueden perderse al volver a ella. No inventes SQL inverso ni consideres contenedores sanos una prueba de restauración.
