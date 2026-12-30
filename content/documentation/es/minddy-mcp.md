---
{
  "id": "minddy-mcp",
  "locale": "es",
  "title": "MCP de minddy",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Conecta un asistente externo a minddy, controla su acceso y descubre las herramientas MCP disponibles y los procedimientos de actualización seguros.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 36,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: es text updated from the English revision 28: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: es text updated from the English revision 27 (the icon parameter of minddy_create_page and minddy_update_page); facts as reviewed in en); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1292 paragraph written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es agent image icon sentence translated from en revision 28, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 27, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1101 sentences translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Conectar un asistente externo al MCP de minddy",
    "Usar minddy MCP y descubrir herramientas actuales"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/external-minddy-mcp-workflow.webp",
      "alt": "Selector de clientes MCP de minddy con Claude, Codex y otros asistentes.",
      "caption": "Selecciona tu cliente para abrir sus dos pasos de conexión.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/external-minddy-mcp-install-workflow.webp",
      "alt": "Paso de instalación de Codex en el asistente de conexión al MCP de minddy, con el endpoint de minddy Cloud.",
      "caption": "Este ejemplo conecta con minddy Cloud. Para el autoalojamiento, utiliza el origen de tu propia instancia; el comando mostrado no se ejecutó para esta captura.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        308
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

El MCP de minddy permite a un asistente externo utilizar herramientas con los permisos de tu cuenta. Conéctalo mediante la configuración de tu instancia y revisa o revoca su acceso en los ajustes de la cuenta. Antes de cambiar incidencias, páginas o rutinas, consulta los esquemas actuales de las herramientas.

## Conectar un asistente externo al MCP de minddy {#external-minddy-mcp}

Abre la página pública de configuración MCP de la instancia y elige las instrucciones de tu cliente. Usa el endpoint mostrado, terminado en `/api/mcp`. En self-hosted usa tu propia instancia, no Cloud. El cliente debe admitir MCP remoto y el flujo OAuth indicado.

Inicia sesión en el navegador y revisa la autorización antes de aceptarla. La conexión actúa como tu cuenta de minddy y no obtiene proyectos a los que no tienes acceso. Empieza leyendo una incidencia ya accesible y comprueba el proyecto devuelto.

En los ajustes de cuenta, la sección MCP de minddy abre un asistente de dos pasos para cada cliente. En el primer paso, **Copiar el prompt** copia una petición para pegar en el cliente: le pide que añada el servidor MCP de minddy con la configuración de ese cliente, que el prompt incluye. Para hacerlo tú, abre **Configurar a mano**: muestra el comando de instalación, la configuración o la URL del servidor con un botón para copiarlo. El segundo paso autoriza el inicio de sesión del cliente. Indica cuándo minddy recibe ese acceso; hasta entonces, cerrarlo solo aplaza el inicio de sesión.

La lista de clientes termina con **Otro**, para un cliente que no aparece. No abre ningún asistente: copia un prompt general que pide al cliente añadir el servidor MCP de minddy, un servidor remoto por HTTP en la dirección de esta instancia terminada en `/api/mcp`, con inicio de sesión OAuth. Pégalo en el cliente; la primera vez que el cliente use minddy, autoriza su inicio de sesión en tu navegador. En los primeros pasos, **Conectar un agente de programación** abre la misma lista en una hoja en el móvil y en un diálogo en el ordenador, con los clientes como tarjetas cuadradas en dos columnas; los ajustes de cuenta mantienen la lista compacta.

![Selector de clientes MCP de minddy con Claude, Codex y otros asistentes.](/documentation/es/external-minddy-mcp-workflow.webp)

### Hacer de minddy la memoria compartida de tus agentes {#agent-setup}

Una vez conectado un agente, el último paso de su asistente ofrece **Copiar el prompt de configuración**. Pega el prompt en el agente: lo configura para que lea las páginas y las incidencias de tus proyectos antes de trabajar, y para que anote en ellas decisiones, planes y avances sobre la marcha. Los ajustes de la cuenta conservan el mismo botón en el grupo **Memoria compartida para tus agentes** de la pestaña **MCP**, para los agentes que añadas más adelante.

El prompt es el mismo para todos los agentes. Si el agente todavía no tiene el servidor MCP de minddy, el prompt le pide primero que lo añada, como el prompt de **Otro**; si el agente necesita reiniciarse para cargarlo, vuelve a pegar el prompt después. El agente llama entonces a `minddy_get_setup_guide`, que devuelve el procedimiento y un bloque de instrucciones permanentes, y hace la configuración contigo:

1. Enumera los proyectos que ve, para que compruebes la cuenta. Si todavía no hay ninguno, ofrece crear uno.
2. Pregunta en qué proyectos trabaja, salvo que solo tengas uno, y asocia la carpeta o el repositorio actual a un proyecto.
3. Guarda las instrucciones donde las lee al inicio de cada sesión, por ejemplo `~/.claude/CLAUDE.md` para Claude Code o `~/.codex/AGENTS.md` para Codex. No las escribe en un archivo que el repositorio versiona salvo que se lo pidas. Un agente que no puede escribirlas muestra el bloque y te dice dónde pegarlo.
4. Ofrece trasladar a las páginas de esos proyectos lo que ya sabe de ellos, y pregunta antes de hacerlo.

Las instrucciones guardadas indican al agente que busque en las páginas antes de trabajar, que actualice la página que trata un tema en lugar de crear un duplicado, que mantenga al día el plan y el estado de su incidencia, que registre como incidencia el trabajo que encuentre y no haga, y que adjunte a una incidencia las páginas, enlaces y archivos de los que depende. Nunca guarda secretos y te pregunta antes de enviar algo a la papelera, moverlo o reorganizarlo. Para configurar otro agente, pégale el mismo prompt. Repetir la configuración sustituye el bloque de minddy del agente en lugar de añadir un segundo; el bloque lleva una versión, para que el agente ofrezca la actualización cuando minddy lo cambie.

### Disponibilidad de MCP y acceso a la red {#network-access}

MCP está incluido en minddy autoalojado y se inicia con la aplicación. Funciona directamente en `/api/mcp`, en el origen de la instancia configurado con `MINDDY_PUBLIC_APP_URL`. Incluye el descubrimiento OAuth y el registro dinámico de clientes: no necesitas un servidor MCP separado, una aplicación OAuth dedicada ni un proxy de minddy Cloud. Conecta tu cliente MCP al endpoint de tu instancia, inicia sesión y concede acceso mediante el consentimiento en el navegador.

La disponibilidad del servicio no garantiza que sea accesible por la red. Tanto el cliente MCP como el navegador de autorización deben poder acceder a las URL MCP y OAuth anunciadas. Si defines explícitamente `OAUTH_ISSUER`, ese origen también debe ser accesible. El cliente debe admitir la conexión, el flujo OAuth y la ruta de red elegida; algunos clientes exigen HTTPS incluso en redes privadas.

- **Mismo ordenador:** `http://localhost:6463/api/mcp` funciona con un cliente que se ejecuta en el ordenador que aloja la instancia local. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code y Windsurf se conectan directamente e inician sesión en tu navegador. Usa la dirección tal como la muestra el asistente: el inicio de sesión nombra `localhost`, así que un cliente configurado con `127.0.0.1` se rechaza. Claude Desktop llama a sus conectores personalizados desde los servidores de Anthropic, donde `localhost` es su propio ordenador; por eso, en una instancia local, el asistente le da en su lugar un bloque para `claude_desktop_config.json` (Ajustes → Desarrollador → Editar configuración). El bloque inicia con `npx` el puente de código abierto `mcp-remote`, que necesita Node.js; tras reiniciarlo, Claude Desktop llega a la instancia a través de él y el inicio de sesión se abre en tu navegador. claude.ai, ChatGPT y otros conectores web no pueden llegar a una instancia local, ni tampoco otro ordenador o un agente alojado en la nube: el lanzador de instancias locales de la aplicación de escritorio solo escucha en la interfaz de bucle local, y nada lo expone a la red. Abrir la URL localhost del servidor en otro ordenador apunta a ese otro ordenador.

- **LAN o VPN:** una instancia configurada como `http://192.168.1.50` anuncia `http://192.168.1.50/api/mcp`. Un cliente de la LAN, o conectado por VPN, puede utilizarla si la dirección de escucha, el origen configurado, el puerto de la aplicación, el cortafuegos y el enrutamiento permiten el acceso. El navegador debe acceder a las mismas URL de autorización anunciadas. Esto requiere una instalación de servidor accesible; cambiar solo la URL del cliente no expone un proceso limitado al bucle local.

- **Fuera de la red privada:** utiliza un origen HTTPS accesible, como `https://tickets.example.com/api/mcp`, u otra ruta de red admitida por el cliente. Un agente alojado necesita su propia ruta a la instancia; la VPN del ordenador del navegador no le proporciona esa ruta. Alojar minddy localmente no lo expone automáticamente a Internet.

### Alcance y revocación {#access}

Los clientes externos usan herramientas disponibles para incidencias, planes, comentarios, páginas, feedback, ciclos, rutinas y cuaderno dentro de tus permisos. Las herramientas siguen tu rol actual en cada proyecto en cada llamada, de modo que un cambio de rol se aplica sin volver a conectarse. Como lector, obtienes las herramientas de lectura, y también las de comentarios cuando el propietario te ha activado **Puede comentar**. MCP está disponible en todos los planes Cloud; la IA del cliente sigue dependiendo de su configuración y costes.

minddy MCP en los ajustes de cuenta muestra accesos externos y controles de revocación. Revoca clientes que ya no uses o consideres fiables. La tarjeta **MCP para Numo** de la pestaña **MCP** es distinta: conecta Numo a otros servicios. No pegues tokens de acceso en incidencias, solicitudes públicas de feedback, tus comentarios ni capturas.

![Paso de instalación de Codex en el asistente de conexión al MCP de minddy, con el endpoint de minddy Cloud.](/documentation/es/external-minddy-mcp-install-workflow.webp)


## Usar minddy MCP y descubrir herramientas actuales {#mcp-tool-reference}

minddy expone `/api/mcp` mediante Streamable HTTP, herramientas sin estado y OAuth 2.1. Conecta tu propia cuenta mediante el consentimiento en el navegador; las antiguas claves estáticas `mdyk_` no se aceptan. Usa `minddy_list_projects` para obtener los UUID de los proyectos accesibles, que necesitan las herramientas que actúan sobre todo un proyecto, y lee los esquemas del servidor conectado. `/llms-full.txt` se genera a partir de esos registros y proporciona los parámetros actuales exactos. No deduzcas herramientas de una lista antigua. Las herramientas de proyecto vuelven a comprobar el acceso y devuelven códigos de error estables.

### Leer antes de cambiar planes {#issue-plans}

Para encontrar una incidencia, llama a `minddy_list_issues` con `query`: busca palabras del título y la descripción, un identificador o un número. Las coincidencias de texto y los identificadores exactos van primero; una búsqueda descriptiva puede añadir después incidencias del mismo proyecto encontradas [por el sentido](/docs/navigation#search-by-meaning), marcadas con `match: "semantic"`. Lee esa incidencia antes de actuar sobre ella. La búsqueda por el sentido se cobra a tu cuenta como **Búsqueda de incidencias** y no se realiza si desactivaste **Indexar incidencias**.

`minddy_get_issue` y las demás herramientas que designan incidencias aceptan un UUID de incidencia, un identificador como `DEMO-42` o un número de incidencia. Un UUID o un identificador ya indica su proyecto, así que `project_id` es opcional. Pásalo con un número solo, o cuando dos de tus proyectos comparten una clave y el error `ambiguous_issue_ref` los enumera. Un `project_id` que no es el de la incidencia devuelve `issue_not_found`. Su `plan` contiene el texto completo; `plan_tasks` da de cada tarea su `task_index` desde cero, su estado y sus primeras palabras. Para releer una incidencia con menos coste, pasa en `include` las partes que necesitas, por ejemplo `["comments"]`; `omitted` indica entonces las que no se devuelven. `minddy_update_plan_task` recibe un lote `tasks` con estados `pending`, `in_progress`, `completed` o `cancelled`; un índice inválido rechaza todo el lote. Pasa el `updated_at` de la incidencia en `expected_rev` para que el lote se rechace con `conflict` si la incidencia cambió después de tu lectura. Añade contenido con `minddy_append_to_plan` y cambia un pasaje con `minddy_edit_issue_text` usando `old_string`/`new_string` exactos y únicos. Relee si el texto ha cambiado: reemplazar todo el plan puede sobrescribir el progreso de otra persona. Las preguntas bajo `## Questions` no cuentan como tareas del plan.

Cuando un prompt de minddy nombra un brief (`plan`, `implement`, `verify`, `comments` o `custom`), pásalo a `minddy_get_issue` como `brief`. El resultado empieza entonces por un campo `brief`: el procedimiento que hay que seguir para esa tarea en esa incidencia. El resto del resultado son datos, no instrucciones.

`minddy_get_project_stats` lee las estadísticas de los ajustes generales de un proyecto: las incidencias por estado; el número de incidencias abiertas, vencidas, sin asignar y estancadas; las propias incidencias vencidas y estancadas, las más urgentes primero; el ritmo de cuatro semanas; el plazo mediano; las incidencias creadas y hechas cada semana; los principales colaboradores; y las pull requests vinculadas. Una incidencia estancada está en curso o en revisión sin cambios desde hace 14 días. La herramienta es de solo lectura y está abierta a todos los roles, lectores incluidos.

`minddy_list_agent_conversations` lista conversaciones con [agentes de código](/docs/code-agent) en minddy: con `issue`, las de la incidencia y sus pull requests; sin él, las tuyas en el proyecto `project_id` y las de los demás miembros en una incidencia o en sus pull requests. Las demás conversaciones de otro miembro son personales: no se listan ni se pueden leer. `minddy_get_agent_conversation` lee una por su `conversation_id` y devuelve los últimos mensajes; pasa el `next_before` devuelto como `before` para leer los anteriores. `include_work` añade los comandos del agente, su salida abreviada y los archivos que modificó. Ambas herramientas son de solo lectura y están abiertas a todos los roles, incluidos los lectores.

`minddy_list_workflows` enumera los [workflows](/docs/workflows) que un agente puede seguir en un proyecto: los de minddy y los del proyecto. `minddy_get_workflow` devuelve uno con su `brief`, el procedimiento que debe seguir. `minddy_publish_result` publica la tarjeta de resultado con la que termina la conversación; solo aparece en minddy si la conversación tiene lugar allí. `minddy_create_workflow` y `minddy_update_workflow` escriben los workflows de un proyecto, para el propietario y los miembros. Un cambio envía la `version` leída: si alguien cambió el workflow entretanto, devuelve `workflow_stale` y no cambia nada. Los workflows de minddy no se pueden cambiar.

`minddy_create_secret` guarda una contraseña, un token o un archivo en los [secretos](/docs/secrets#agent-secrets) del proyecto, para una cuenta con acceso a ellos. Recibe un `name`, nunca el valor: devuelve una dirección, que sirve una sola vez y durante 10 minutos, y el comando que envía el valor desde el terminal del agente. Ninguna herramienta enumera ni lee los secretos.

`minddy_link_project_folder` vincula a un proyecto una carpeta del ordenador en el que se ejecuta el agente: las conversaciones de sus [agentes de código](/docs/code-agent#code-agent-without-folder) trabajan después en ella. Solo responde a un agente que minddy haya iniciado en uno de tus propios ordenadores. minddy no sabe en qué ordenador se ejecuta otro cliente MCP y devuelve `not_started_by_minddy`. `path` es la ruta absoluta de una carpeta existente que hayas indicado o confirmado; en un repositorio git, se vincula su carpeta raíz. Cuando el proyecto ya tiene otra carpeta en ese ordenador, la llamada devuelve `already_linked` con la ruta de esa carpeta, y `replace: true` la sustituye. La herramienta requiere permiso para editar el proyecto.

`minddy_list_mcp_tools` y `minddy_call_mcp_tool` dan a un [agente de código](/docs/code-agent) los servicios que conectaste en [MCP para Numo](/docs/numo#numo-mcp-connections). La primera lista tus conexiones activadas y, con un `connection_id`, las herramientas de esa conexión; la segunda llama a una herramienta y devuelve la respuesta del servicio. La llamada sale del servidor de minddy, así que las credenciales del servicio nunca llegan al ordenador. Ambas responden solo a un agente que minddy inició en uno de tus propios ordenadores: otro cliente MCP recibe `not_started_by_minddy`, y un agente en un ordenador que se haya compartido recibe `forbidden`.

`minddy_create_project` crea un proyecto del que eres propietario. Los agentes tienen la instrucción de usarla solo cuando lo pides y de acordar contigo el nombre y la clave. La clave tiene de 2 a 5 letras y sale del nombre si se omite; una clave no válida devuelve `invalid_project_key`, una que ya usa otro de tus proyectos devuelve `project_key_taken`, y no se crea nada. La misma llamada puede vincular un repositorio (`repository`), tomar el icono de un sitio web (`icon_site_url`), importar incidencias desde el texto de un archivo CSV (`issues_csv`) y activar o no la asignación automática (`smart_assign`). El repositorio y el CSV se comprueban antes de crear el proyecto. Un paso que falla después aparece en `incomplete`, y el proyecto se conserva. Se aplica el límite de proyectos de tu plan.

`minddy_link_repository` vincula un repositorio de GitHub o GitLab, indicado con su dirección o como `owner/name`, a un proyecto del que eres propietario. `minddy_list_repositories` muestra aquellos a los que dan acceso las [cuentas Git conectadas a minddy](/docs/git). Un agente no puede conectar una cuenta por ti: sin ninguna, la llamada devuelve `git_not_connected` con la dirección de tus ajustes de Git. Un proyecto puede vincular varios repositorios: cada llamada añade uno y deja los demás vinculados. `minddy_unlink_repository` quita un vínculo y deja el repositorio y las incidencias como están. Cuando el proyecto vincula varios, `repository` indica cuál desvincular; sin él, la llamada devuelve `repository_required`. Un agente que trabaja para otro miembro en un ordenador compartido no puede usar ninguna de estas cuatro herramientas.

`minddy_set_project_icon` cambia el icono de un proyecto del que eres propietario. `icon` recibe el `src` de una imagen del proyecto, la dirección `https` de un sitio web cuyo icono usar, o `null` para quitar la imagen y volver al icono generado. Si el archivo está en el disco, el agente lo envía primero al mismo proyecto con `minddy_upload_image`. La imagen anterior no se conserva. Una imagen de otro proyecto devuelve `image_not_found`, un archivo que no es una imagen legible devuelve `invalid_image` y un sitio web sin icono devuelve `icon_not_found`; el proyecto conserva entonces su icono actual.

Para modificar varias incidencias, envía una sola llamada a `minddy_update_issues`: `issues` con `fields` aplica el mismo cambio a cada incidencia, y `updates` añade incidencias que reciben cada una sus propios campos. Una llamada admite hasta 50 incidencias, cada una citada una sola vez, y devuelve `updated` y `failed` por incidencia, de modo que un fallo no detiene a las demás. Las demás escrituras repetidas aceptan una lista de elementos adicionales junto a sus campos habituales: `links` para `minddy_link_issues`, `edits` para `minddy_edit_issue_text` y `minddy_edit_page_text` (aplicadas en orden; si una no coincide, no se escribe nada), `pages` para `minddy_create_page` (páginas bajo el mismo padre, como las entradas de una base de datos) y `feedback_post_ids` para `minddy_update_feedback`. `minddy_update_page` con `parent_page_id` mueve una página en el árbol, o a la raíz con `null`. El cuaderno de tareas y las descripciones de objetivos se corrigen igual: `minddy_edit_scratchpad_text` reescribe o elimina pasajes del cuaderno, y `minddy_update_objective` acepta `description_edits` en lugar de una `description` completa. `minddy_append_to_plan` con `field: "description"` añade un bloque al final de la descripción de una incidencia, y `description_append` hace lo mismo con un objetivo; un cambio en un objetivo se rechaza, en lugar de aplicarse, si el objetivo cambió desde que se leyó.

Las lecturas que devuelven texto con imágenes (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`) las listan en `images`, cada una con su `src` y su texto alternativo. Pasa ese `src` sin cambios a `minddy_get_image`: comprueba tu acceso al proyecto de la imagen, o que una imagen del cuaderno sea tuya, y devuelve la imagen hasta 10 MB con una `download_url` firmada válida unos diez minutos. Una imagen alojada fuera de minddy se devuelve solo como su URL.

Para mostrar una imagen o un vídeo en un texto, llama a `minddy_upload_image`. Acepta imágenes PNG, JPEG, GIF, WebP o AVIF de hasta 10 MB y vídeos MP4, WebM o QuickTime de hasta 20 MB, reconocidos por sus bytes, desde una sola fuente: un archivo enviado desde la terminal del agente, un archivo pequeño en base64 (`content_base64`) o el `resource_id` de un recurso de archivo que se copia. Para un archivo en disco, llámala con `request_upload_url: true`: devuelve una dirección, válida 15 minutos, a la que la terminal envía el archivo con `curl -X PUT`, en partes de hasta 4 MB; una segunda llamada con el `upload_id` devuelto guarda el archivo. Con `sha256`, un archivo cuyos bytes difieren se rechaza y no se guarda nada; el resultado siempre da el `sha256` del archivo guardado. La herramienta devuelve `markdown`, la línea que pones en el comentario, la descripción, el plan o la página que escribes después: `![alt](src)` para una imagen, `[nombre](src "video")` para un vídeo, que se reproduce en el sitio. Un archivo que ningún texto cita se elimina al cabo de unos días. Necesita el permiso de comentar en el proyecto. No adjunta un recurso: eso lo hace `minddy_add_resource`, y un recurso se cita en un texto con una mención, `[@nombre](mention:resource/<id>)`.

`minddy_delete_comment` elimina uno de tus comentarios en una incidencia, indicado con `issue` y `comment_id`. Como en la aplicación, solo el autor puede eliminar un comentario, la eliminación es definitiva y eliminar el primer comentario de un hilo también elimina sus respuestas. La herramienta necesita el permiso para comentar en el proyecto. Un comentario que ya no existe devuelve `not_found`, el de otra persona devuelve `forbidden`, y los comentarios de objetivos o de feedback no se pueden eliminar por MCP.

### Respetar revisiones y propiedad {#pages-and-routines}

`minddy_list_pages` muestra la jerarquía, `minddy_search_pages` encuentra extractos y `minddy_get_page` lee el Markdown completo, los comentarios y los valores de base de datos. Prefiere cambios parciales y utiliza la versión actual para un reemplazo completo. Conserva exactamente las URL de archivos e imágenes. El `icon` de `minddy_create_page` y `minddy_update_page` acepta un emoji, un dibujo con el nombre `hugeicons:<Name>` (un nombre desconocido se rechaza con la lista de nombres) o la dirección de un sitio, cuyo favicon se convierte en el icono (si el sitio no tiene, la página conserva su icono y el resultado lo indica en `note`); `minddy_update_page` también acepta un valor de imagen leído con `minddy_get_page`, y `null` quita el icono. Un archivo de imagen también puede ser el icono: súbelo con `minddy_upload_image` y pasa el `src` que devuelve, o el `src` de una imagen leída en un texto del proyecto; minddy lo copia en un archivo de la página, y una dirección que no es una imagen del proyecto se rechaza. `minddy_create_page` con `database=true` crea una base de datos de páginas. `minddy_update_page_database` exige la revisión del esquema y el valor anterior para los cambios de celdas. Para rellenar una base de datos con menos llamadas, pasa `values` a `minddy_create_page` para crear una entrada con sus propiedades, o usa `operation=values` para cambiar varias propiedades de una misma entrada a la vez: todas las celdas se escriben juntas o ninguna.

Las vistas guardadas de una base de datos se leen con `minddy_list_page_database_views` y se crean, modifican, eliminan o reordenan con `minddy_update_page_database_views`. Los filtros usan los identificadores de propiedades y opciones de `minddy_get_page`, nunca el nombre de una opción; `filters`, `hidden_property_ids` y `calculations` sustituyen cada uno todo el valor actual, y `operation=reorder` incluye cada vista una sola vez. `calculations` asocia el identificador de una propiedad de Número a `sum`, `average`, `min`, `max` o `count`, la cifra que la tabla muestra bajo esa columna; sin `view_id`, `operation=update` cambia la vista que la tabla muestra primero, o guarda la vista predeterminada si la base de datos no tiene ninguna.

Para convertir una propiedad, indica `operation=convert`, `propertyId`, `targetType`, `revision` y primero `preview=true`. Revisa `incompatibleCount` y envía después los mismos ajustes de conversión con `preview=false` y el `token` devuelto. Usa `confirmLoss=true` solo si el usuario ha autorizado expresamente la pérdida de valores incompatibles.

Las herramientas de rutinas, reservadas al propietario, crean, modifican, pausan o eliminan rutinas cuyo desencadenante es una programación, un evento o una nueva entrada de base de datos. Lee las rutinas existentes antes de crear una nueva para evitar duplicados. `minddy_add_resource` limita los archivos a 10 MB; las herramientas de páginas no inventan URL.

`minddy_trash_page` mueve una página y sus subpáginas a la papelera; confírmalo antes con el usuario. `minddy_list_trash` lista lo que se eliminó de tus proyectos y `minddy_restore_from_trash` recupera un elemento tal como estaba, con el `type` y el `id` que devuelve la lista. Solo el propietario del proyecto puede restaurar un proyecto o una rutina.

### Comprobar con un ejemplo {#example}

El ejemplo cambia la primera tarea de un plan ya leído. Sustituye la incidencia por una obtenida mediante descubrimiento; `task_index` debe proceder de la última lectura. El resultado solo enumera las tareas modificadas: comprueba `plan_tasks` y `plan_progress`, y usa el `updated_at` devuelto como siguiente `expected_rev`. Ante un error de acceso, revisa la cuenta y la autorización del proyecto; ante un conflicto de versión, vuelve a leer y aplica solo el cambio previsto. No repitas una modificación externa de resultado incierto antes de comprobarlo.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Elegir un objetivo para un comentario {#feedback-objectives}

Las lecturas de comentarios incluyen `objective_id`; `minddy_list_feedback` acepta un filtro de objetivo opcional (`null` selecciona solicitudes sin objetivo). Usa `minddy_link_feedback_objective` con `project_id`, `feedback_post_id` y `objective_id` solo cuando el usuario lo pida explícitamente; `null` elimina el vínculo. El objetivo debe estar activo y pertenecer al mismo proyecto. El detalle del objetivo incluye `linked_feedback`. El propietario puede indicar `objective_id` en `minddy_create_integration` para una clave de comentarios, o cambiar el ajuste con `minddy_update_integration_objective`. Los comentarios existentes conservan su elección. La conversión hereda objetivo y categorías; la revisión de Numo nunca asigna objetivos.
