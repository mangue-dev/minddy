---
{
  "id": "self-hosted-diagnostics",
  "locale": "es",
  "title": "Diagnóstico de la instancia",
  "shareHighlights": [
    {
      "text": "Diagnóstico",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnostica una instancia autoalojada de minddy: ejecuta doctor, de solo lectura, desde la versión instalada y asocia cada síntoma a una comprobación segura.",
  "topic": "Administrar una instancia",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 12,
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
      "scripts/self-hosting-doctor.mjs",
      "docs/self-hosting.md",
      "docs/self-hosting-clean-room.md",
      "deploy/self-hosted/scheduler.mjs"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1178 lot: translated from English revision 12; see the English fact for sources); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-857 doctor passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Diagnosticar una instalación self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Diagnosticar una instalación self-hosted {#self-hosted-diagnostics}

Ejecuta doctor, que es de solo lectura, desde el checkout exacto de la versión y con el entorno instalado. Para `--mode full`, indica el Compose upstream; para managed, proporciona la conexión del proveedor. Comprueba compatibilidad, configuración, contenedores, DNS/TLS, aplicación, disco (directorio de despliegue y directorio de datos de Docker) y planificador. Las verificaciones de base de datos, migraciones y Storage necesitan la conexión correspondiente. El informe oculta secretos, pero debes revisarlo antes de compartirlo. Que la aplicación esté activa no demuestra la entrega de email, la lectura de datos cifrados ni la recuperación de archivos.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Asociar síntoma y comprobación {#symptoms}

Si recibes muchos 401 tras restaurar, comprueba que JWT y las claves anon y service-role pertenecen al mismo entorno. Para subidas fallidas o archivos 404, compara políticas Storage, registros, bytes originales y claves. Si faltan relaciones, conserva el primer error de migración, comprueba disco, bloqueos y URL de destino y repite bootstrap solo después de resolver la causa. No marques manualmente como aplicadas las migraciones fallidas. Para Realtime, comprueba publication, JWT, el proxy WebSocket y los registros. Si cron no se ejecuta o devuelve 401, verifica en privado el planificador, la URL de origen y `CRON_SECRET`. `docker compose logs scheduler` muestra una línea por llamada con la ruta, el código HTTP y la duración, y el motivo cuando una llamada falla. Si falla la compatibilidad de versión, compara `MINDDY_RELEASE` con una entrada de `deploy/self-hosted/compatibility.json` y `MINDDY_IMAGE` con esa entrada o con el digest inmutable verificado. El instalador copia `MINDDY_RELEASE` de la plantilla de despliegue.

## Preservar la recuperación {#recovery}

Corrige los requisitos Docker/CLI o los valores de API incompletos y repite el instalador idempotente conservando el entorno. Tras corregir las URL públicas de ejecución, recrea la aplicación sin recompilar OCI. No elimines buckets con archivos, restablezcas la base de datos ni cambies claves raíz para quitar advertencias. Los informes de capacidades opcionales desactivadas pueden ser normales cuando esos proveedores no se utilizan. El doctor solo lee el archivo de entorno. Cuando ese archivo define `MINDDY_CONFIG_OVERRIDES=1`, un valor guardado en la pestaña **Variables** del panel de administración sustituye al del archivo. El doctor lo indica entonces en los resultados que ese valor puede cambiar y señala un `ADMIN_EMAILS` ausente como advertencia y no como fallo. Revisa esa pestaña antes de cambiar un servicio opcional en el archivo; consulta [editar las variables de la instancia](/docs/instance-administration#instance-variables). Comparte versión, perfil, horas, códigos de error controlados y diagnósticos sin datos sensibles. Excluye contraseñas, tokens, encabezados `Authorization`, cookies, URL privadas y contenido de usuarios.

El doctor también comprueba la autenticación de dos factores, que las personas administradoras necesitan antes de abrir el panel de administración. Falla cuando `GOTRUE_MFA_TOTP_ENROLL_ENABLED` o `GOTRUE_MFA_TOTP_VERIFY_ENABLED` vale `false` en el archivo de entorno o en un archivo Compose; quita ese ajuste y reinicia el servicio de autenticación. Avisa cuando el archivo define `MINDDY_LOCAL_OWNER_ADMIN` en una instancia cuya dirección de la app no es local: ese valor solo sirve para la instancia local de la aplicación de escritorio y el servidor lo ignora en cualquier otro caso, así que quítalo.

Si la descarga inicial se interrumpe con un registro largo de progreso y sin error del registro de imágenes, el instalador v0.11.0 puede haber superado el buffer de salida del subproceso. Los instaladores posteriores descargan en modo silencioso con un buffer mayor y, si la salida aún lo supera, se detienen con una instrucción explícita. En ambos casos, ejecuta `compose pull --quiet` en el contexto Compose exacto de la instalación y repite después el mismo instalador con `--skip-pull` para usar las imágenes locales, conservando el entorno. Este procedimiento no corrige errores del registro ni firmas inválidas. Si la compilación offline informa de una versión `jose` distinta, detente. Las herramientas de v0.11.0 exigen 6.2.3, mientras su dependencia directa fijada resuelve 6.2.12; obtén una combinación corregida de versión y herramientas antes de aceptar esa instalación. En las versiones posteriores, la versión fijada coincide con la dependencia fijada, de modo que una diferencia indica que `pnpm install --frozen-lockfile` no terminó en ese checkout. No relajes silenciosamente la comprobación de identidad.

El runner OCI de v0.11.0 tampoco arranca porque `agent-runner-storage.mjs` falta en la imagen de ejecución, de modo que la aplicación nunca llega a estar en buen estado. Las versiones posteriores eliminan ese runner y sus sandboxes de código. Actualiza a una de esas versiones en lugar de montar archivos del runner o debilitar el aislamiento de los contenedores.
