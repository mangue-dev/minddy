---
{
  "id": "scheduled-routines",
  "locale": "es",
  "title": "Rutinas",
  "shareHighlights": [
    {
      "text": "Rutinas",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Inicia Numo con un horario, un evento de incidencia, feedback o una entrada nueva de base de datos: crea una rutina, añade condiciones y revisa sus ejecuciones.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 25,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop"
    ],
    "evidence": [
      "content/knowledge/productivity.md",
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 25,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-983 passages, UI labels checked against messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Programar y revisar una rutina de Numo"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/scheduled-routines-workflow.webp",
      "alt": "Modos Programado y Evento, un grupo de condiciones, iconos de la aplicación y botones de información discretos.",
      "caption": "Demostración local del editor real de desencadenantes. No se guardó ni ejecutó ninguna rutina.",
      "revision": 25,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Crear una rutina {#scheduled-routines}

Solo el propietario del proyecto puede crear, modificar o activar una rutina. Las rutinas pertenecen a un proyecto: abre el proyecto y luego **Rutinas** en su barra lateral. Sin ninguna rutina seleccionada, la página muestra el campo de texto de Numo y rutinas de ejemplo; el **+** de la parte superior de la lista también lleva ahí. Describe la rutina en el campo de texto, qué debe hacer Numo y cuándo, y envíala: la conversación con Numo ocupa la página, Numo pregunta lo que falta y configura la rutina en ese proyecto. Un ejemplo de **Destacadas**, **Clasificación**, **Seguimiento**, **Informes** o **Planificación** llena el campo con sus instrucciones, que puedes ajustar antes de enviar. Los ejemplos que trabajan en el código, en **Code** y algunos en **Destacadas**, y los de **Workflows** [inician en su lugar un agente de programación](#code-agent-routines). Para configurarla tú, elige **Empezar desde cero** y redacta las instrucciones para Numo. Menciona las incidencias, páginas u objetivos relevantes. Sin proveedor de IA, la página no tiene campo de texto y un ejemplo abre **Empezar desde cero** con sus instrucciones. Cada ejecución tiene una conversación privada de Numo, historial y herramientas minddy. Las rutinas organizan y siguen el trabajo, por ejemplo una clasificación semanal, una revisión de incidencias estancadas o un resumen semanal. Numo no modifica el código del repositorio: para eso, [ejecuta un agente de programación](#code-agent-routines).

En **Empezar desde cero**, deja **Chat** para una rutina que ejecuta Numo y elige **Programado** o **Evento**. Las llegadas a una base son una opción de la lista de eventos.

- **Programado:** frecuencia diaria, semanal o mensual, hora y tu zona horaria. Comprueba la vista previa del primer inicio.
- **Evento:** creación de incidencia, entrada en un estado objetivo, una columna del tablero que queda vacía, asignación, comentario en una incidencia seguida, recepción de feedback o una nueva entrada en una base. Elige el estado, persona o incidencia que se solicite. El evento de estado incluye incidencias creadas directamente en ese estado. Una asignación requiere un cambio real de persona asignada.

Para actuar cuando una columna se queda sin incidencias, elige **Una columna queda vacía** y luego la **Columna** que quieres vigilar: por ejemplo, Pendiente, con una instrucción que suba cinco incidencias del backlog. La rutina se inicia cuando la última incidencia del proyecto sale de ese estado, también si va a la papelera. Cuenta todas las incidencias del proyecto, sean cuales sean los filtros de tu tablero. Sacar varias incidencias a la vez la inicia una sola vez. Crear o reabrir una incidencia en la columna, o modificar una de otra columna, no la inicia; tampoco una columna que ya estaba vacía al crear la rutina. Las condiciones se aplican a la última incidencia que salió. Si una incidencia entra en la columna durante el retraso o mientras se esperan las condiciones, la espera se cancela.

Para una llegada a una base, elige **Nueva entrada en una base de datos** en la lista de eventos y después una base de páginas del proyecto. La creación, duplicación, importación de una base o traslado hacia esa base cuentan como llegada. Restaurar una entrada no genera una nueva llegada.

Las **Condiciones** son opcionales: sin filtros, cada evento coincidente puede iniciar la rutina. Define el retraso por separado en **Momento de inicio**. Los pequeños botones de información explican la espera y el retraso. Los selectores usan los mismos indicadores de estado, prioridad, categoría y persona que minddy. Usa las flechas y Entrar; las listas largas incluyen una búsqueda.

Si hace falta, configura una espera tras el evento de 0 a 120 minutos. Tu zona horaria sigue formando parte del contexto de Numo. Las rutinas de evento y base esperan futuras llegadas sin fecha planificada. El procesamiento automático necesita el scheduler de la instancia; el inicio manual sigue disponible. Sin scheduler, el proyecto no ofrece **Nueva rutina** y una rutina en pausa no se puede reanudar.

## Crear condiciones que pueden esperar {#conditions}

Usa **Añadir condición** para crear un solo grupo de hasta 16 condiciones. Elige **Todas las condiciones** (Y) o **Cualquier condición** (O) para todo el grupo. Selecciona estado, persona asignada, categoría, prioridad o esfuerzo; para una base, su propiedad tipada. Elige un operador compatible y un valor. Las personas, categorías y bases deben pertenecer al proyecto. No se pueden añadir grupos anidados. Las reglas anidadas guardadas conservan su lógica; si no pueden mostrarse como un solo grupo equivalente, **Reemplazar condiciones** las borra para crear un grupo nuevo.

Ejemplo: entrada en Clasificación, con todas las condiciones exigiendo la categoría Backend y la prioridad Alta. Una incidencia que llega sin categoría sigue esperando. Añadir Backend después puede iniciar la ejecución. Una espera ya consumida no puede iniciar otra ejecución. Salir del estado objetivo la cancela; volver a entrar crea una nueva. Una reasignación también sustituye la espera anterior.

Una entrada sin su propiedad obligatoria espera hasta que una edición cumpla el filtro. Eliminar una propiedad referenciada o cambiar su tipo muestra un error de filtro: corrige las condiciones antes de continuar. La espera configurada se respeta aunque el filtro se cumpla más tarde. La recepción de feedback incluye contenido privado y pendiente; Numo no lo publica ni evita su moderación.

![Modos Programado y Evento, un grupo de condiciones, iconos de la aplicación y botones de información discretos.](/documentation/es/scheduled-routines-workflow.webp)

## Ejecutar un agente de programación según un horario {#code-agent-routines}

Una rutina puede iniciar [Claude Code, Codex, Antigravity u otro agente de código](/docs/code-agent) en uno de tus ordenadores en lugar de Numo, para trabajar en el propio código: por ejemplo, actualizar las dependencias cada lunes o corregir las pruebas que fallaron durante la semana. En **Empezar desde cero**, elige **Code** y escribe la instrucción. Después elige el ordenador, la carpeta, el agente, su [cuenta](/docs/code-agent#code-agent-accounts) si tiene varias, su modelo y su razonamiento. **Worktree** está activado al principio, así que una ejecución no toca lo que tienes a medias en la carpeta del proyecto. En una rutina existente, el propietario cambia entre **Chat** y **Code** junto a **Qué ejecuta esta rutina** y modifica estas opciones en **Agente y ordenador**.

Para partir de un ejemplo, elige **Code** en la página **Rutinas** del proyecto: una tarjeta abre **Empezar desde cero** con la instrucción, el día y la hora ya rellenados, y puedes cambiarlo todo. **Workflows** muestra los workflows que vale la pena repetir, los del proyecto y los de minddy. Abre uno para leer sus pasos y elige **Convertir en rutina**.

- **Activador:** un agente de programación solo se ejecuta según un horario. Al elegir **Code** en una rutina iniciada por un evento, su horario sustituye ese activador.
- **Ordenador:** uno de los tuyos, con minddy o su runner en la versión 0.60.3 o posterior. Un ordenador que un miembro comparte contigo no puede ejecutar tus rutinas.
- **Workflow que sigue:** opcional. El agente sigue entonces [uno de tus workflows](/docs/workflows#workflow-routine) en cada ejecución, y la instrucción puede quedar vacía.
- **Uso:** cada ejecución usa tu propia suscripción al agente, no la IA de minddy, así que no hay **Límite de gasto**.
- **Configuración:** la haces tú. Numo y las conexiones MCP no pueden crear una rutina así ni cambiar su instrucción o su activador.

El agente tiene acceso total al ordenador y no hay nadie para responderle. Nunca espera un permiso ni una respuesta: toma la opción más razonable y lo dice al final. Programa solo instrucciones que dejarías ejecutar sin supervisión, en un repositorio de confianza. Consulta [Limitar a qué puede acceder el agente](/docs/code-runner#runner-limit-access).

Una ejecución solo se inicia si el ordenador está encendido, con la aplicación de escritorio abierta o el runner en marcha. Si no, muestra **Esperando al ordenador** y se inicia cuando el ordenador vuelve. Si se perdieron varias, solo se ejecuta la última. Pasados 7 días, o de inmediato si **Recuperar una ejecución perdida** está desactivado, muestra **Perdida: el ordenador estaba apagado**. **Ejecutar ahora** necesita que el ordenador esté conectado.

Abre una ejecución en el historial de la rutina para leer su conversación y continuarla. Solo tú puedes abrirla, y no aparece en la página **Agentes** ni en el asistente. Los demás miembros ven cuándo se ejecutó la rutina y cómo terminó. Solo recibes un aviso si una ejecución falla: para saber de las demás, pide al agente que abra una pull request o comente una incidencia.

## Gestionar y comprobar ejecuciones {#runs}

Abre la rutina para ver sus esperas, cambiar instrucciones o desencadenante, pausarla o leer sus ejecuciones. En su página, el propietario escribe la instrucción directamente (se guarda mientras escribes y se mantiene igual en tus pestañas y dispositivos abiertos, incluso cuando Numo la reescribe), despliega **Activador** para cambiarlo, elige el **Límite de gasto** y cambia entre **Activa** y **En pausa** desde la insignia de estado de arriba. Pausar, eliminar o modificar su configuración invalida las esperas. Reactivar escucha eventos futuros sin repetir llegadas antiguas. El inicio manual funciona con todos los desencadenantes sin esperar su evento y también consume presupuesto.

Haz clic derecho en una rutina de la lista para abrir su última ejecución sin seleccionarla primero; **Abrir la última ejecución** no está disponible hasta que la rutina se haya ejecutado. El propietario del proyecto también puede elegir **Ejecutar ahora**, **Pausar** o **Reanudar**, **Editar** o **Mover a la papelera** en el mismo menú. **Reanudar** no está disponible cuando la instancia no puede programar rutinas. Los demás miembros solo ven entradas que no modifican la rutina. Para crear una rutina, haz clic derecho en **Rutinas** en la barra lateral del proyecto y elige **Nueva rutina**: la página se abre en el campo de texto.

Mantén pulsada Mayús y haz clic en rutinas de la lista para seleccionar varias; un clic en el espacio vacío de la lista borra la selección. **Acciones** en la barra flotante, o Command+K en macOS o Ctrl+K en otros sistemas, ejecuta ahora las rutinas seleccionadas de las que eres propietario, las pausa o las reanuda, o las mueve a la papelera tras una confirmación; las rutinas de proyectos que no son tuyos no cambian, y cada ejecución consume uso. **Pregúntale a Numo** abre Numo con todas las rutinas seleccionadas en su contexto.

Cada ejecución usa el presupuesto de IA del propietario con un límite predeterminado del 15 % del presupuesto mensual, incluidas todas las llamadas a Numo de esa ejecución. Abre su conversación para ver el origen y el resultado. Una ejecución funciona sin ti y nunca hace preguntas: cuando una decisión no le corresponde a Numo, como mover a la papelera o fusionar, te la deja en un mensaje. Escribe instrucciones que no esperen tu respuesta. Una ejecución programada o iniciada con **Ejecutar ahora** puede llamar a tus [conexiones MCP](/docs/numo#numo-mcp-connections); una que inicia un evento o una nueva entrada de base de datos no puede, porque cualquier acción en el proyecto puede desencadenarla. Cuando un paso no se puede hacer, por ejemplo porque una conexión falla, la ejecución indica las comprobaciones que no hizo y te deja un mensaje. Revisa los resultados guardados antes de cambiar el límite o volver a intentarlo. Cuando se [transfiere la propiedad](/docs/projects#transfer-ownership), las rutinas del propietario anterior en el proyecto se pausan y no pueden iniciar nuevo trabajo; el nuevo propietario crea las rutinas que deban continuar.

Una ejecución que termina con normalidad no te avisa. Cuando encuentra algo que requiere tu acción, Numo te deja un [mensaje](/docs/notifications-and-inbox#notifications-and-inbox) que abre el elemento en cuestión. Cada ejecución lee lo que encontraron las cinco ejecuciones anteriores de la rutina y los mensajes que te dejaron, así que un mismo hallazgo te llega una sola vez, y de nuevo solo si cambia. Recibes una notificación automática cuando una ejecución falla, se detiene o agota su presupuesto, y cuando una ejecución programada o activada por un evento no puede iniciarse. El interruptor **Rutinas** de tu [configuración de notificaciones](/docs/notifications-and-inbox#notification-preferences) controla estas notificaciones, y **Mensajes de Numo** controla los mensajes.

Una ocurrencia programada solo arranca mientras el planificador de la instancia está en marcha. Si la instancia estaba parada a la hora prevista, o el ordenador de una instancia local estaba en reposo, la ocurrencia se ejecuta una vez cuando la instancia vuelve, y su ejecución indica **Ejecutada con retraso: la instancia no estaba en marcha a la hora prevista**. Varias ocurrencias perdidas dan una sola ejecución tardía, no una por cada una. En una instancia que se ejecuta en tu propio ordenador, los campos de cadencia de una rutina lo indican.

Las automatizaciones de proyecto de versiones anteriores ya no se ejecutan y no se convierten en rutinas. Lee la [guía de transición](/docs/automation-settings) para recrear un flujo como rutina.

El límite se aplica cuando hay presupuesto mensual incluido; el modo sin límite con clave personal no recibe un presupuesto mensual artificial. Una instancia autoalojada no tiene presupuesto incluido, así que sus rutinas no muestran **Límite de gasto**.
