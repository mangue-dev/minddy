---
{
  "id": "choose-an-instance",
  "locale": "es",
  "title": "Instancias Cloud y autoalojadas",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "autoalojadas",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Compara minddy Cloud y minddy autoalojado: quién gestiona el servicio, adónde van tus datos, cuánto cuesta cada opción y qué proveedores opcionales configuras.",
  "topic": "Primeros pasos",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Elegir Cloud o tu propia instancia"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Elegir un modelo de gestión {#choose-an-instance}

minddy Cloud y minddy autoalojado ejecutan el mismo núcleo público. Elige Cloud si quieres que minddy gestione la aplicación, la base de datos, Storage y el planificador. Elige el autoalojamiento si necesitas controlar la ubicación, los proveedores o el calendario de actualizaciones y puedes gestionar esos servicios.

Una cuenta Cloud pertenece a Cloud. Para una instancia autoalojada, crea una cuenta en esa instancia; no necesitas una cuenta de minddy Cloud. Una instancia local instalada por la aplicación de escritorio crea esa cuenta por ti. Comprueba la dirección antes de iniciar sesión o invitar a alguien. Dos instancias de minddy no comparten automáticamente cuentas ni credenciales.


## Responsabilidades y costes {#responsibilities}

| Responsabilidad | Cloud | Autoalojamiento |
| --- | --- | --- |
| Infraestructura, actualizaciones e incidentes | minddy gestiona el servicio. | Mantienes los servidores, TLS, la supervisión y las actualizaciones de versiones. |
| Copias y recuperación | minddy gestiona el servicio Cloud. | Conservas los datos de la base, los archivos de Storage, la configuración y las claves de cifrado, y pruebas las restauraciones. |
| Cuentas de proveedores | minddy es titular de las cuentas de los servicios que gestiona. | Eliges y pagas la infraestructura y los proveedores opcionales. |
| Asistencia | Se aplican las condiciones de asistencia Cloud. | Las herramientas de versiones y la ayuda comunitaria, según disponibilidad, cubren defectos reproducibles del núcleo; no se incluye un SLA para gestionar tu infraestructura. |

Por ejemplo, un equipo sin capacidad para gestionar bases de datos puede usar Cloud. Un operador con requisitos de residencia de datos puede elegir el autoalojamiento y revisar los destinos de cada proveedor activado. Alojar la aplicación no convierte en local a un proveedor externo de IA, correo o Git.

## Servicios necesarios y opcionales {#services}

Una instalación compatible necesita la aplicación y Supabase con PostgreSQL, Auth, Storage y Realtime. PostgreSQL por sí solo no basta. Usa una versión etiquetada y su matriz de compatibilidad. Las variantes derivadas de Supabase sin versión fijada y los adaptadores autogestionados de GitHub Enterprise o GitLab quedan fuera del contrato compatible.

La IA, el correo, Git, las notificaciones push y la analítica dependen de la configuración. El autoalojamiento no exige Stripe, PostHog, una clave de IA gestionada por minddy ni una cuenta Cloud. La configuración opcional ausente se comunica en lugar de sustituirse silenciosamente por un proveedor. En una instancia autoalojada, cada persona añade su propia clave de proveedor de IA, que factura ese proveedor, salvo que la administración comparta una clave de OpenRouter con todas las cuentas como [IA de la instancia](/docs/instance-configuration#instance-ai). minddy Cloud incluye la IA en sus planes.

Revisa los permisos y las condiciones sobre datos del proveedor antes de activar una integración. Las conexiones Git pueden usar el servicio de retransmisión de forjas gestionado cuando inicias explícitamente la integración; también puedes usar aplicaciones del proveedor propias o desactivar la retransmisión. El autoalojamiento no es una modalidad reducida de las funciones del núcleo.

## Fuente y siguiente paso {#next-step}

El repositorio de referencia es [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy), bajo GNU AGPL v3.0 exclusivamente. Respeta la licencia y las reglas de nombres en despliegues modificados o alojados. Para ejecutar minddy en tu propio equipo, usa la aplicación de escritorio: **Autoalojar minddy** › **Instalar en este equipo** instala e inicia una [instancia local](/es/documentacion/install-locally#install-locally) por ti. Para un servidor, empieza con el [asistente de autoalojamiento paso a paso](/es/autoalojamiento/instalar). Consulta la [referencia de instalación](/es/documentacion/installation) para los detalles técnicos y las comprobaciones adicionales. Antes de trasladar trabajo existente, consulta la guía de transferencia entre instancias: las credenciales y suscripciones no se transfieren con los datos de la cuenta.
