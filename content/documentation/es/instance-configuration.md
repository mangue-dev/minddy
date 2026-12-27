---
{
  "id": "instance-configuration",
  "locale": "es",
  "title": "Configuración de la instancia",
  "shareHighlights": [
    {
      "text": "Configuración",
      "tone": "sky",
      "icon": "settings"
    }
  ],
  "summary": "Configura los orígenes, los secretos y los proveedores opcionales, publica los puntos de acceso de red previstos y mantén las tareas programadas en ejecución.",
  "topic": "Administrar una instancia",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H05",
    "H09",
    "H08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 29,
  "sourceRevision": 29,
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
      ".env.example",
      "docs/self-hosting.md",
      "lib/capabilities.ts",
      "docs/editions.md",
      "content/knowledge/self-hosting.md",
      "docs/self-hosting-distribution.md",
      "vercel.json",
      "deploy/self-hosted/Caddyfile.full",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/scheduler.mjs",
      "app/api/cron/issue-index/route.ts",
      "app/api/cron/smart-fill-reevaluation/route.ts",
      "app/api/cron/ai-instruction-proposals/route.ts",
      "app/api/cron/default-branch-commits/route.ts",
      "lib/scheduled-jobs.ts",
      "app/api/cron/schedule/route.ts",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/instance-variables.ts",
      "lib/forge-relay.ts",
      "lib/server/forge-relay/provisioning.ts",
      "lib/server/forge-relay/status.ts",
      "lib/instance-ai-providers.ts",
      "lib/server/instance-ai-key-check.ts",
      "lib/server/model-config.ts",
      "lib/capability-availability.ts",
      "components/capability-notice.tsx",
      "lib/server/capabilities.ts",
      "lib/web-push-config.ts",
      "lib/server/push/instance-vapid.ts",
      "lib/server/instance-storage-policy.ts",
      "lib/self-hosted-public-routes.ts",
      "lib/server/recommended-models-remote.ts",
      "lib/product-email-config.ts",
      "lib/server/product-email/config.ts",
      "app/api/cron/product-emails/route.ts",
      "deploy/self-hosted/Caddyfile",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/cron/instance-alerts/route.ts"
    ]
  },
  "review": {
    "revision": 29,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: translated from English revision 28; see the English fact for sources); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: translated from English revision 26; see the English fact for sources); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-654 CDN paragraph, in the locale's informal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (es changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "workspace-encryption",
    "authentication-and-email",
    "architecture-and-data-flows",
    "update-an-instance",
    "numo"
  ],
  "aliases": [
    "optional-providers",
    "proxy-network-and-jobs"
  ],
  "tags": [
    "Configurar orígenes, secretos y capacidades de la instancia",
    "Activar proveedores opcionales de forma explícita",
    "Publicar los orígenes y ejecutar tareas programadas"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/es/optional-providers-flow.svg",
      "alt": "Diagrama: Operador elige capacidad opcional. Credenciales completas y condiciones. Destino de datos externo explícito. Verificar conducta y controlar costes.",
      "caption": "Antes de activar una integración, comprueba adónde envía los datos y qué costes continuados genera.",
      "revision": 29,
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
            "title": "Operador elige capacidad opcional"
          },
          {
            "title": "Credenciales completas y condiciones"
          },
          {
            "title": "Destino de datos externo explícito"
          },
          {
            "title": "Verificar conducta y controlar costes"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/es/proxy-network-and-jobs-flow.svg",
      "alt": "Diagrama: Proxy HTTPS público. Orígenes públicos de la aplicación y Supabase. Base de datos y puertos internos privados. Tareas autenticadas; paradas en mantenimiento.",
      "caption": "El acceso público queda separado de los servicios internos; el trabajo programado se autentica y se detiene durante el mantenimiento.",
      "revision": 29,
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
            "title": "Proxy HTTPS público"
          },
          {
            "title": "Orígenes públicos de la aplicación y Supabase"
          },
          {
            "title": "Base de datos y puertos internos privados"
          },
          {
            "title": "Tareas autenticadas; paradas en mantenimiento"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "optional-providers-flow",
    "proxy-network-and-jobs-flow"
  ]
}
---

La configuración de la instancia determina los orígenes públicos, los secretos y los servicios disponibles. Conserva las credenciales existentes antes de cambiar el entorno protegido. Configura cada proveedor opcional por completo y comprueba después la exposición de la red y las tareas programadas autenticadas.

## Configurar orígenes, secretos y capacidades de la instancia {#instance-configuration}

Define `MINDDY_PUBLIC_APP_URL` como una única URL de origen absoluta, sin ruta ni barra final. Los despliegues públicos usan HTTPS; `localhost` y una red IPv4 privada de confianza pueden usar HTTP. `MINDDY_PUBLIC_SUPABASE_URL` y `MINDDY_PUBLIC_SUPABASE_ANON_KEY` deben corresponder al mismo entorno Supabase. Esos valores llegan al navegador. `SUPABASE_SERVICE_ROLE_KEY` es exclusiva del servidor y obligatoria en producción: no la coloques en variables públicas ni en un bundle cliente. La URL de la base de datos sirve a las herramientas y no sustituye la configuración de la API.

### Conservar los secretos {#secrets}

El instalador genera los valores ausentes de `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY` y `CRON_SECRET`. La clave raíz de contenido debe tener exactamente 64 caracteres hexadecimales. Consérvala fuera de PostgreSQL con una copia de recuperación protegida. Mantén todo el archivo de entorno con permisos `0600` y fuera de Git. No lo ejecutes como código shell ni lo imprimas. Repetir la instalación no rota los secretos. Perder claves de cifrado puede hacer ilegibles los datos existentes; una rotación deliberada exige el procedimiento de recuperación correspondiente.

### Aplicar y comprobar un cambio {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` y `MINDDY_PUBLIC_CONTACT_EMAIL` identifican la instancia. `ADMIN_EMAILS` contiene las direcciones de los administradores, separadas por comas; el acceso privilegiado también exige MFA. `MINDDY_PUBLISH_MODEL_CONFIG=1` publica la configuración de modelos de IA de la instancia en `/api/recommended-models` (consulta [la configuración de modelos recomendada](/docs/recommended-models)); déjala vacía salvo que otras instancias la importen o la sigan. `MINDDY_CONFIG_OVERRIDES=1` permite a las personas administradoras editar algunas variables desde el panel de administración, cuyos valores sustituyen entonces a los de este archivo ([editar las variables de la instancia](/docs/instance-administration#instance-variables)); solo el archivo puede definirla. `OAUTH_ISSUER` normalmente queda vacío, salvo que publiques OAuth de forma intencionada en otra URL de origen estable. Mantén desactivadas la IA y la facturación gestionadas en self-hosted. Sin facturación, las cuentas no tienen cuota de almacenamiento: solo los límites por archivo y el disco del servidor limitan las subidas. La instancia no sirve ninguna página del sitio de minddy Cloud: su dirección abre el inicio de sesión, los enlaces a los precios, los términos o el registro de cambios abren www.minddy.app, y el registro no pide a nadie aceptar los términos de minddy, así que informa tú a quienes se registran. Activa los servicios opcionales solo cuando su configuración esté completa. Reinicia o recrea la aplicación tras cambiar los valores públicos de ejecución; la imagen OCI no requiere recompilación. Ejecuta doctor para distinguir capacidades incompletas de fallos del núcleo y prueba los enlaces de cuenta y callbacks en la URL de origen prevista.

### Qué se ve cuando una función está desactivada {#capability-absence}

Cuando una función opcional está desactivada o incompleta, minddy retira lo que depende de ella en lugar de ofrecer un control que falla. Sin GitHub ni GitLab, el asistente de creación de proyectos omite su paso de Git y no se puede vincular ningún repositorio nuevo; los repositorios vinculados antes conservan su conexión. Sin scheduler, no se pueden crear rutinas ni recordatorios de Numo, y una rutina en pausa no se puede reanudar. Sin correo de la aplicación, las invitaciones llegan a las cuentas existentes por la **Bandeja de entrada** y a los demás por el enlace de invitación, y los visitantes de un tablero de sugerencias no pueden iniciar sesión con un código por correo.

La pantalla donde estaría la función explica por qué. En la página **Revisión de código** sin GitHub ni GitLab, un miembro lee que la función no está disponible en esta instancia y que un administrador puede activarla; un administrador recibe además enlaces a **Panel de administración** → **Instancia**, cuyo grupo **Funciones** nombra lo que falta, y a este artículo. La API responde `503` con el código `capability_unavailable`, y las herramientas de Numo y del MCP devuelven el mismo código, así que un cliente o un agente indica que la función no está disponible en lugar de reintentar.

### Configurar comentarios e informes de documentación {#product-feedback}

Define `MINDDY_FEEDBACK_KEY` con una clave de integración de comentarios para activar el envío de comentarios en la aplicación. Para los informes de documentación, crea una integración de comentarios independiente en el proyecto receptor, selecciona Documentation como objetivo predeterminado y guarda su clave en `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Ambas claves permanecen en el servidor. Los envíos utilizan `/api/v1/feedback` en el origen definido por `MINDDY_PUBLIC_APP_URL`. Reinicia la aplicación después de cambiar estos valores.

Para informar de un error desde un artículo se requiere una cuenta con la sesión iniciada. Tras iniciar sesión, el lector vuelve al mismo artículo con el diálogo de comentarios abierto. El título y la descripción están inicialmente vacíos. Después del envío, el servidor añade el identificador del artículo, el idioma, la revisión y la URL pública; estos datos no son campos editables del formulario. La integración de documentación vincula automáticamente el comentario al objetivo seleccionado. Sin `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, el botón para informar de errores está desactivado y muestra una explicación.

## Activar proveedores opcionales de forma explícita {#optional-providers}

El núcleo no exige Stripe, PostHog, una cuenta Cloud ni una clave de IA gestionada por minddy. Los servicios externos tienen costes, permisos y destinos de datos propios. Revisa sus condiciones antes de activarlos. El diagnóstico informa de valores ausentes sin elegir un proveedor alternativo. Mantén `MINDDY_MANAGED_AI` y `MINDDY_MANAGED_BILLING` desactivados: sirven a los planes de minddy Cloud. Para la IA, consulta [compartir una IA de la instancia](#instance-ai).

![Diagrama: Operador elige capacidad opcional. Credenciales completas y condiciones. Destino de datos externo explícito. Verificar conducta y controlar costes.](/documentation/es/optional-providers-flow.svg)

### Configurar proveedores completos {#configure}

El email de la aplicación necesita `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` e `INVITATION_EMAIL_FROM`. Los correos de primeros pasos, los avisos de uso y los anuncios de [Elegir qué correos recibes](/docs/notifications-and-inbox#product-emails) necesitan además `PRODUCT_EMAIL_FROM`; sin ella, la instancia no envía ninguno y los ajustes de la cuenta ocultan sus interruptores. `console` no se admite en producción; el SMTP de Auth se configura por separado. Web Push no necesita ninguna variable en una instancia autoalojada servida por HTTPS: sin `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` ni `VAPID_PRIVATE_KEY`, la instancia crea su propio par al arrancar por primera vez y lo guarda en su base de datos, y `VAPID_SUBJECT` toma por defecto la dirección de la instancia. Un par definido en el archivo tiene prioridad; define las dos mitades o ninguna. Las suscripciones existentes dependen del par en uso. Los navegadores reciben entonces las notificaciones directamente de la instancia, a través del servicio push de su fabricante, que ve la dirección de la instancia y el tamaño de cada mensaje, nunca su contenido; los dispositivos necesitan acceso a internet para llegar a ese servicio. Las aplicaciones de iOS, macOS y Windows no pueden recibir notificaciones push de una instancia autoalojada. Consulta [Comprobar las notificaciones push](/docs/instance-administration#push). Analytics necesita la clave y el host de PostHog; el seguimiento de errores también exige `MINDDY_PUBLIC_ERROR_TRACKING=1`. El instalador ofrece `application-email` y `web-push`, pero tú debes proporcionar las credenciales externas. No uses remitentes minddy ni credenciales de sus versiones nativas en otra instancia.

### Compartir una IA de la instancia {#instance-ai}

Una instancia autoalojada no tiene IA compartida de forma predeterminada. Cada persona añade su propia clave de proveedor en **Ajustes de la cuenta** → **IA**, y una cuenta sin clave no tiene funciones de IA. La instalación no necesita ninguna clave de IA.

Para dar IA a todas las cuentas, añade uno o varios proveedores en la pestaña **IA** del panel de administración, en **Proveedores** ([añadir los proveedores](/docs/instance-administration#ai-providers)). Ofrece los mismos proveedores que los ajustes de IA de la cuenta: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen y cualquier endpoint compatible con OpenAI. El proveedor comprueba cada clave antes de guardarla, la clave se guarda cifrada y se aplica en menos de un minuto, sin reiniciar. Una clave de OpenRouter también puede definirse en `OPENROUTER_API_KEY`, en el archivo de entorno; reinicia la aplicación después de editarlo. Todas las cuentas encuentran entonces **IA de la instancia** en sus [ajustes de IA](/docs/ai-settings-and-usage#ai-keys-and-models), y pueden seguir añadiendo sus propias claves y eligiendo un proveedor para cada uso.

Las llamadas llegan a cada proveedor igual que con la clave propia de un miembro para ese proveedor. La misma pestaña elige un proveedor para los modelos de lenguaje, uno para los embeddings y uno para la transcripción, y luego sus modelos ([elegir los modelos](/docs/instance-administration#models)). Hasta que elijas, cada tipo pasa por OpenRouter si la instancia lo tiene y, si no, por el primer proveedor que ofrece ese tipo de modelo. Algunos proveedores no ofrecen todos los tipos: Anthropic no tiene modelo de embeddings ni de transcripción, por ejemplo. Con Anthropic como único proveedor, el dictado, la búsqueda por significado e **Indexar incidencias** quedan ocultos para las cuentas sin clave propia para ese tipo. El modelo de decisión solo pasa por OpenRouter: sin él, las decisiones van al modelo de lenguaje de **Tareas simples**.

Un modelo que no eliges sigue la [configuración recomendada](/docs/recommended-models) de minddy, que la instancia lee de minddy Cloud como mucho cada seis horas, con una solicitud anónima que no envía nada sobre la instancia. Es la única solicitud que una instancia autoalojada hace a minddy por su cuenta. Define `MINDDY_RECOMMENDED_MODELS_URL=off` para detenerla: entonces se aplican los modelos integrados en minddy. Para seguir a otra instancia, apunta la variable a su `/api/recommended-models`. Cuando se quita un proveedor, los tipos que pasaban por él pasan a otro proveedor con sus modelos predeterminados, y la pestaña **IA** lo indica en cada tarjeta.

Pagas a cada proveedor lo que usan todas las cuentas. De forma predeterminada ninguna cuenta tiene límite: para fijar uno, asigna a las cuentas un plan en **Planes de uso**, en la pestaña **Costes** ([limitar las cuentas](/docs/instance-administration#usage-plans)). Sigue el gasto en esa misma pestaña y fija un límite de crédito en cada clave en su proveedor para acotar el total. Solo OpenRouter devuelve el precio de cada llamada, así que la pestaña **Costes** calcula el de las llamadas de los demás proveedores a partir de sus tokens, y un modelo que OpenRouter no lista tiene un precio desconocido. Las llamadas anónimas (la demo de dictado de la página de inicio y las respuestas de la FAQ) nunca usan estas claves. Quitar todos los proveedores desactiva la IA de la instancia; las cuentas sin clave propia pierden entonces sus funciones de IA.

### Conectar Git y ejecución de código {#git-and-code}

Los adaptadores admiten GitHub.com y GitLab.com, no GitHub Enterprise Server ni GitLab autogestionado.

Sin una aplicación propia, GitHub y GitLab se conectan a través del relay de minddy, que usa la GitHub App y la aplicación de GitLab de minddy; no hace falta ninguna variable. La instancia se registra en el relay en la primera conexión o cuando haces clic en **Registrar ahora** en **Git**, en la pestaña **Instancia** del [panel de administración](/docs/instance-administration#git), que también indica por qué falló un registro. A través del relay, minddy recibe el ID y el nombre de host de la instancia, emite tokens de acceso de corta duración, gestiona los inicios de sesión en GitHub y GitLab (el token de renovación de GitLab pasa por él), reenvía los eventos de los repositorios vinculados y guarda la lista de repositorios vinculados. Las incidencias, las páginas, los comentarios y el resto del contenido de los proyectos se quedan en la instancia.

Para usar tu propia aplicación, crea una GitHub App o una aplicación OAuth de GitLab y define sus variables (`GITHUB_APP_*`, `GITLAB_OAUTH_*`): las conexiones nuevas a esa forja dejan entonces de pasar por el relay. Para desactivar el relay, ejecuta el instalador con `--no-forge-relay` o define `MINDDY_FORGE_RELAY=0`; con `MINDDY_CONFIG_OVERRIDES=1`, el interruptor **Relay de minddy** en **Git** hace lo mismo. Las conexiones hechas a través del relay lo siguen usando hasta que se reconectan, incluso cuando ya tienes configurada tu propia aplicación. Desactivar el relay las detiene hasta que las vuelvas a conectar con tu propia aplicación. El relay solo reenvía eventos a una dirección accesible desde internet: en una instancia local o en una dirección de red privada, las pull requests se actualizan al abrirlas y los commits de la rama predeterminada cada 15 minutos, pero las incidencias sincronizadas y las menciones a Numo hechas en la forja no llegan.

Numo no ejecuta código, así que el servidor de referencia no necesita ningún runner de código ni sandbox, y ningún servicio recibe el socket de Docker. Los ajustes que haya dejado una versión anterior, como `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` y las credenciales de Vercel Sandbox, se ignoran; elimínalos del entorno protegido.

## Publicar los orígenes y ejecutar tareas programadas {#proxy-network-and-jobs}

Un servicio público requiere un proxy inverso TLS y una redirección de HTTP a HTTPS. Las URL de origen de la aplicación y Supabase, las redirecciones Auth, los callbacks OAuth y los encabezados reenviados deben concordar. Mantén PostgreSQL, Studio y los puertos internos fuera de Internet. En full, el proxy solo reenvía las API de Supabase (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) y responde 404 en el resto; abre Studio con un túnel SSH hacia `127.0.0.1:8001` en el servidor. En full, la aplicación usa `http://api-gw:8000` internamente, mientras el navegador y los enlaces conservan la URL pública de Supabase. HTTP privado exige `localhost` o una red IPv4 privada de confianza, sin redirección de puertos del router.

Detrás de una CDN u otro proxy inverso, indica al Caddy del perfil de referencia qué conexiones vienen de él: define `MINDDY_TRUSTED_PROXIES` con sus rangos de direcciones, separados por espacios, y `MINDDY_CLIENT_IP_HEADER` con el encabezado que lleva la dirección del visitante. Para Cloudflare, usa los rangos que publica y `CF-Connecting-IP`. Caddy pasa entonces la dirección del visitante a minddy, que cuenta sus límites de solicitudes por dirección, y a Supabase; en cualquier otra conexión ignora ese encabezado. Sin estas variables, todos los visitantes que pasan por el proxy comparten su dirección y, con ella, los mismos límites.

![Diagrama: Proxy HTTPS público. Orígenes públicos de la aplicación y Supabase. Base de datos y puertos internos privados. Tareas autenticadas; paradas en mantenimiento.](/documentation/es/proxy-network-and-jobs-flow.svg)

### Configurar programación autenticada {#schedules}

Los perfiles Compose de referencia inician su planificador y el instalador genera `CRON_SECRET`. Un despliegue personalizado desde el código necesita un planificador HTTP equivalente. Cada petición envía `Authorization: Bearer <CRON_SECRET>`; si el secreto está vacío o no coincide, recibe 401. No registres ese encabezado. Los horarios siguientes están en UTC y pertenecen a esta versión. Utiliza las rutas de la versión desplegada, porque pueden cambiar.

El planificador de referencia no tiene una lista propia. Cada minuto pregunta a `/api/cron/schedule` qué tareas tocan, llama a cada una y comunica la ejecución a la aplicación. Una tarea toca cuando su última hora programada es posterior a su última ejecución registrada, así que una pasada perdida mientras el servidor o el planificador estaban parados se ejecuta una vez al volver a arrancar, nunca una vez por cada ocurrencia perdida. Una ejecución fallida se reintenta 15 minutos después y luego a intervalos cada vez más largos, hasta que funciona o llega la siguiente hora programada. Un planificador propio que llama a la tabla de abajo cada minuto sigue funcionando, pero no recupera nada y deja **Tareas programadas** vacío en la consola de administración. Para tener ambas cosas, ejecuta `deploy/self-hosted/scheduler.mjs` de la versión con `CRON_SECRET` y `MINDDY_SCHEDULER_URL`.

Respecto al planificador de v0.11.0, esta versión añade `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` y `smart-fill-reevaluation`, y ya no llama a `/api/cron/agent-drain` ni a `/api/cron/automations`, que se retiraron junto con el trabajo de código de Numo y las automatizaciones de proyecto. Un planificador personalizado copiado de v0.11.0 debe actualizarse según esta tabla.

| Endpoint | Horario (UTC) |
| --- | --- |
| `/api/cron/feedback-analysis` | `0 * * * *` |
| `/api/cron/numo-turns` | `* * * * *` |
| `/api/cron/forge-relay-deliveries` | `* * * * *` |
| `/api/cron/forge-relay-maintenance` | `35 * * * *` |
| `/api/cron/page-materialization` | `* * * * *` |
| `/api/cron/smart-assign` | `*/5 * * * *` |
| `/api/cron/smart-fill-reevaluation` | `* * * * *` |
| `/api/cron/issue-index` | `25 * * * *` |
| `/api/cron/default-branch-commits` | `*/15 * * * *` |
| `/api/cron/routines` | `*/5 * * * *` |
| `/api/cron/instance-alerts` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |
| `/api/cron/product-emails` | `7,22,37,52 * * * *` |

### Parar tareas durante mantenimiento {#maintenance}

Antes de una copia o migración, detén el planificador, la aplicación, los workers y el acceso público a Supabase. Detener solo el servidor web deja posibles escrituras directas por API. Ejecuta las comprobaciones en mantenimiento, con entradas y trabajos cerrados, y reabre solo cuando se hayan verificado la base de datos, Auth, Storage y la aplicación. Si un trabajo no arranca, comprueba en privado el planificador, la URL de origen y el secreto. Las rutinas y los recordatorios de Numo requieren un planificador de servidor activo; no es necesario mantener abierta una aplicación de escritorio.
