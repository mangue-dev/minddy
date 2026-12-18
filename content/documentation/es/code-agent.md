---
{
  "id": "code-agent",
  "locale": "es",
  "title": "Agente de código",
  "summary": "Ejecuta Claude Code, Codex u OpenCode desde la aplicación de escritorio de minddy: inicia una conversación sobre una incidencia, una pull request o un proyecto, sigue el trabajo del agente y responde a sus solicitudes.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "desktop",
      "web",
      "mobile"
    ],
    "evidence": [
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (es translated from en revision 1, labels taken from messages/es.json; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Ejecutar un agente de código desde la aplicación de escritorio",
    "Seguir o continuar una conversación de código"
  ],
  "figures": [],
  "requiredFigures": []
}
---

La aplicación de escritorio de minddy puede ejecutar el agente de código instalado en tu ordenador, Claude Code, Codex u OpenCode, y mostrar su trabajo como una conversación. El agente funciona igual que en un terminal, con tu propia cuenta, tus ajustes y tu suscripción; minddy muestra lo que hace, le pasa tus mensajes y respuestas, y guarda la conversación con la incidencia o la pull request de la que trata. Si prefieres encargar el trabajo a un agente fuera de minddy, consulta [Trabajo con código y pull requests](/docs/code-work#external-coding-agents).

## Configurar el agente en tu ordenador {#code-agent-setup}

Necesitas la aplicación de escritorio de minddy y, en el mismo ordenador, al menos uno de estos agentes instalado: Claude Code, Codex u OpenCode.

1. Abre **Ajustes de la cuenta → Código**. En **Agentes de código**, cada CLI muestra su versión y si tiene la sesión iniciada. Haz clic en **Iniciar sesión** junto a uno que no la tenga: su propio inicio de sesión se abre en un terminal. Termina allí y después haz clic en **Volver a comprobar**. minddy nunca ve tus credenciales. En OpenCode, **Añadir un proveedor** abre el terminal para añadir un proveedor de modelos; sus modelos aparecen luego en el selector de modelos.
2. Abre **Ajustes del proyecto → General** en el proyecto. En **Este ordenador**, haz clic en **Elegir carpeta** junto a **Carpeta del repositorio** y elige la carpeta donde está clonado el repositorio del proyecto. La carpeta debe estar dentro de un repositorio git. Su ubicación se queda en este ordenador y nunca se envía a minddy; cada miembro elige la suya. **Olvidar** la desvincula.

Cada conversación recibe las herramientas MCP de minddy sin configurar nada, así que el agente puede leer y actualizar la incidencia. Aparecen en **Ajustes de la cuenta → MCP → Aplicaciones conectadas**, una por ordenador y CLI, y allí puedes revocarlas. Si el agente no consigue conectar con minddy, la conversación lo indica y el agente trabaja sin esas herramientas.

## Iniciar una conversación {#start-code-conversation}

- **En una incidencia**: haz clic en **Agente** arriba a la derecha del panel de la incidencia, elige **Iniciar el agente** y después el tipo de trabajo. El asistente se abre en su modo **Code**, con el prompt en el campo de mensaje: revísalo y envíalo. Si tu agente ya está trabajando en esa incidencia, se abre su conversación.
- **En una pull request**: haz clic en **Iniciar un agente** en la parte superior de una pull request abierta. El primer mensaje pide al agente que lea la pull request e informe antes de cambiar nada. No se puede hacer checkout de una pull request que viene de un fork; en ese caso aparece un mensaje.
- **Desde el asistente**: abre el asistente, selecciona **Code** y escribe un mensaje. El proyecto aparece a la izquierda bajo el campo de mensaje, y el agente a la derecha.

Bajo el campo de mensaje, el botón del agente abre sus opciones: **Modelo y razonamiento**, el **Arnés** (Claude Code, Codex u OpenCode) y **Permisos**. **Preguntar antes** pregunta antes de cualquier cosa que no sea leer, **Auto** ejecuta las acciones habituales y pregunta por las arriesgadas, y **Acceso total** lo ejecuta todo sin preguntar. Mientras no elijas ninguno, el agente usa tus propios ajustes. **Modo rápido** aparece en los modelos que lo ofrecen. Puedes cambiar el modelo, el razonamiento y los permisos durante una conversación; se aplican a partir del siguiente mensaje. El arnés queda fijado en cuanto empieza la conversación. Tus elecciones se guardan para la siguiente conversación, en este ordenador y en los demás en los que inicies sesión.

### Dónde trabaja el agente {#code-agent-worktrees}

Antes del primer mensaje, minddy prepara un worktree de git en la carpeta del repositorio, dentro de `.minddy/worktrees/`, que git ignora. Una incidencia tiene un worktree en una rama con su nombre, como `min-42-login`, que comparten todas sus conversaciones y las de sus pull requests. Una pull request sin incidencia tiene uno en su rama de origen, y una conversación iniciada desde el asistente tiene su propia rama. A partir de ahí, el agente decide qué hacer con git; minddy no crea commits ni hace push.

## Seguir y guiar al agente {#follow-code-turn}

La conversación muestra el texto del agente y cada acción en una línea, como **Se ejecutó**, **Se editó** o **Se llamó a** una herramienta en un servidor, con la salida de un comando plegada debajo. Un subagente aparece como un bloque con sus propias acciones. Cuando el agente lleva una lista de tareas, **Tareas del agente** se mantiene sobre el campo de mensaje con su progreso. Un porcentaje bajo el campo de mensaje indica cuánto contexto del agente está ocupado; cuando el agente resume su conversación para liberar contexto, una línea lo indica. Después de cada turno, los archivos que creó, editó o eliminó aparecen bajo su respuesta; haz clic en uno para ver su diff.

Usa **Detener** para interrumpir un turno. Mientras el agente trabaja, puedes seguir escribiendo: **Enviar cuando el agente termine** pone el mensaje en cola (**En cola**, con **Quitar de la cola**), y el botón de enviar lo añade al turno en curso (**Enviar ahora**) o, si el agente no lo admite, primero lo detiene (**Detener el agente y enviar**). Escribe `/` para ver los comandos propios del agente. Puedes adjuntar archivos a un mensaje; el agente los recibe con él.

Cuando la ventana no está en primer plano, una notificación del sistema te avisa de que el agente ha terminado, se ha detenido por un error o te está esperando.

### Responder a preguntas y solicitudes de permiso {#code-agent-approvals}

Cuando el agente hace una pregunta o necesita permiso para usar una herramienta, una tarjeta sustituye al campo de mensaje. Responde a la pregunta o elige **Permitir** o **Denegar**. Una solicitud que el agente dejó de esperar tras una interrupción aparece como caducada.

## Pull requests {#code-agent-pull-requests}

Cuando estés listo, pide al agente que haga commit, push y abra una pull request; minddy no lo hace por él. En cuanto la forja informa de la pull request, minddy la encuentra a partir de la rama de la conversación, la muestra en la conversación y la vincula a la incidencia, como ocurre con cualquier rama que lleve el nombre de una incidencia. Revísala y fusiónala como se describe en [Revisar una pull request vinculada](/docs/code-work#review-pull-requests).

## Leer o continuar desde otro dispositivo {#code-agent-other-devices}

Todos los miembros del proyecto pueden leer una conversación en directo, con quién la inició y el agente, el modelo y los permisos que usa. Las conversaciones de una incidencia, y las de sus pull requests, están en la pestaña **Code** del panel de la incidencia. En un tablero, una tarjeta muestra el avatar de cada miembro cuyo agente está trabajando en ella, y su descripción emergente indica si ese agente está trabajando o esperando una respuesta. Solo quien inició una conversación puede escribir en ella; los demás ven una línea que lo indica.

Una conversación se ejecuta en el ordenador que la inició. Mientras la aplicación de escritorio esté abierta en ese ordenador, puedes continuarla desde la web o desde el móvil: enviar mensajes, detener un turno y responder a solicitudes. Cuando ese ordenador está desconectado, la conversación es de solo lectura en los demás dispositivos. Las conversaciones nuevas solo se inician en la aplicación de escritorio.

## Limpiar los worktrees {#code-agent-worktree-cleanup}

minddy elimina un worktree por sí solo cuando sus pull requests se han fusionado o cerrado, cuando su incidencia se ha cerrado o tras 30 días sin uso. Conserva cualquier worktree con cambios sin commit o en el que esté trabajando un agente, y la rama siempre se mantiene. **Ajustes de la cuenta → Código → Worktrees** los lista con el espacio que ocupan en disco: **Limpiar ahora** ejecuta la limpieza en el momento, y el botón de eliminar quita uno después de que lo confirmes. El siguiente mensaje de su conversación vuelve a crear el worktree.

**Uso y facturación** muestra, en **Agentes de código**, el uso del plan que informa cada agente con sesión iniciada, cuando haces clic en **Mostrar el uso de los agentes de código**. El trabajo del agente se descuenta de su propio plan, no de la cuota de IA de minddy.

## Cuando el agente no puede iniciarse {#code-agent-troubleshooting}

- El agente no está instalado o no tiene la sesión iniciada en este ordenador: abre **Ajustes de la cuenta → Código**, instálalo o inicia sesión y haz clic en **Volver a comprobar**.
- **No hay carpeta del repositorio de este proyecto en este ordenador**: elige la carpeta en **Ajustes del proyecto → General → Este ordenador**.
- **No se pudo preparar el worktree.**: a continuación aparece el mensaje de git. Comprueba la carpeta del repositorio y vuelve a enviar el mensaje.
- No se pudo reanudar la sesión anterior: la sesión anterior del agente ya no existe, así que la conversación continúa en una nueva, sin el contexto anterior.
- El agente ya no ofrece el modelo de la conversación: elige otro.
