---
{
  "id": "workflows",
  "locale": "es",
  "title": "Workflows",
  "summary": "Haz que tu agente de código siga un método hasta un resultado: elige un workflow, lee su tarjeta de resultado, escribe los tuyos, compártelos, impórtalos o prográmalos.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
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
      "desktop"
    ],
    "evidence": [
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (es MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 article written with the locale glossary and register, UI labels taken from messages/es.json; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Seguir un método con el agente de código"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/es/workflows-collection.webp",
      "alt": "Colección de workflows del proyecto Aurora: primero el suyo y después los diez incluidos en minddy.",
      "caption": "La colección, con datos de ejemplo.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        937
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/es/workflows-result.webp",
      "alt": "Tarjeta de resultado de un workflow: una opinión, dos argumentos a favor, uno en contra, una propuesta y los botones para crear una incidencia o guardar una página.",
      "caption": "Una tarjeta de resultado, con datos de ejemplo.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

Un workflow es un método que el [agente de código](/docs/code-agent) sigue contigo, paso a paso, hasta un resultado: una opinión sobre una idea, un informe de seguridad, una pull request. minddy incluye diez, y cada proyecto puede tener los suyos. El agente se ejecuta como en cualquier otra conversación, en tu ordenador y con tu propia suscripción.

## Usar un workflow {#workflows}

En la página **Agentes**, abre **Workflows** en la parte superior de la barra lateral, encima de tus conversaciones. Primero aparecen los workflows del proyecto y después los incluidos en minddy. Puedes filtrarlos por **Pensar**, **Comprobar**, **Mejorar** y **Comprender**.

Una tarjeta abre la ventana del workflow: sus pasos, lo que obtienes y si cambia el código. Elige **Usar** para adjuntarlo a tu mensaje, escribe qué debe mirar el agente y envíalo. El mensaje puede quedar vacío si basta con el workflow. En una conversación ya empezada, escribe `/` y elige el workflow.

minddy incluye estos workflows:

| Workflow | Qué hace el agente | Cambia el código |
| --- | --- | --- |
| **Cuestionar una idea** | Lee el proyecto, hace hasta tres preguntas, defiende la postura contraria y concluye: adelante, reducir o abandonar. | No |
| **Revisión de seguridad** | Busca fallos, intenta refutar cada uno y corrige aquellos cuya corrección es segura. | Sí |
| **Repaso de la interfaz** | Detecta lo que estorba en una pantalla y lo corrige. | Sí |
| **Intentar romperlo** | Prueba los casos que nadie previó e informa de los errores que ha podido reproducir. | No |
| **Explorar un rediseño** | Compara varios enfoques antes de tocar el código. | No |
| **Explicar el proyecto** | Explica a quien acaba de llegar cómo está organizado el código. | No |
| **Encontrar lo que va lento** | Primero mide, luego corrige lo que más cuesta y vuelve a medir. | Sí |
| **Probar lo que importa** | Añade pruebas de las partes más arriesgadas y comprueba que cada una detecta un fallo. | Sí |
| **Revisar los textos** | Hace los textos de la interfaz más claros y más cortos, en todos los idiomas del proyecto. | Sí |
| **Convertir skills** | Transforma en workflows las skills de tus repositorios que elijas. | No |

Un workflow que cambia el código entrega su trabajo en una pull request.

![Colección de workflows del proyecto Aurora: primero el suyo y después los diez incluidos en minddy.](/documentation/es/workflows-collection.webp)

## Leer el resultado {#workflow-result}

La conversación termina con una tarjeta de resultado: una frase con la conclusión y después lo que la respalda, como argumentos, hallazgos, opciones para comparar o mediciones. Las incidencias, las páginas y las pull requests que el agente creó o cambió aparecen en ella con su estado actual.

Los botones bajo la tarjeta dependen de lo que quede por hacer. **Crear la incidencia** y **Guardar como página** guardan el resultado en el proyecto, **Revisar la pull request** abre los cambios propuestos y **Repetir cada mes** convierte en rutina un workflow que merece repetirse. Puedes seguir escribiendo al agente después de la tarjeta.

![Tarjeta de resultado de un workflow: una opinión, dos argumentos a favor, uno en contra, una propuesta y los botones para crear una incidencia o guardar una página.](/documentation/es/workflows-result.webp)

## Crear o cambiar un workflow {#create-workflow}

El propietario y los miembros del proyecto pueden escribir sus workflows; los lectores solo pueden usarlos. Elige **Nuevo workflow** en la colección y describe el método con tus palabras. El agente mira el proyecto, pregunta lo que falta y guarda el workflow. No hay ningún formulario que rellenar. También puedes pedir un workflow en cualquier conversación con un agente conectado al [servidor MCP de minddy](/docs/minddy-mcp), sin abrir la colección.

Para cambiar uno, abre su ventana, elige **Editar** en el menú **…** y di qué debe ser distinto. La tarjeta de resultado enumera lo que el agente añadió, cambió o quitó. **Deshacer los cambios** recupera la versión anterior, siempre que nadie haya cambiado el workflow desde entonces. **Probarlo** inicia una conversación con él. Los workflows incluidos en minddy no se pueden cambiar.

Un workflow puede nombrar los archivos y los comandos del proyecto. No pongas secretos en él: todos los miembros pueden leerlo y se puede compartir.

## Convertir las skills de tus repositorios {#convert-skills}

Si tus repositorios ya contienen [skills](/docs/repository-skills), usa **Convertir skills**. El agente pregunta qué proyectos incluir, lee sus skills y recomienda las que merece la pena convertir. Cuando has elegido, reescribe cada una como workflow en el proyecto de su repositorio. Para ello debes ser propietario o miembro de ese proyecto.

Las reglas que un agente debe aplicar durante otro trabajo, como las convenciones de código, están mejor en una skill. Las skills se quedan sin cambios en el repositorio, y lo que se cambie después en ellas no llega al workflow. Usa de nuevo **Convertir skills** para actualizarlo.

## Compartir e importar un workflow {#share-workflow}

En la ventana de un workflow del proyecto, elige **Compartir** y después **Crear un enlace**. Cualquiera que tenga el enlace puede leer el método completo y tu nombre, sin cuenta de minddy, y añadir una copia a su proyecto. Tus conversaciones, tus resultados y el nombre del proyecto no se muestran. **Desactivar el enlace** cierra la página para siempre; las copias ya hechas se quedan donde están. **Descargar el archivo** te da el mismo método en un `SKILL.md`, el formato de las [skills del repositorio](/docs/repository-skills).

Para importar uno, elige **Importar** en la colección y pega un enlace de minddy o la dirección de un `SKILL.md` de un repositorio público de GitHub, o suelta el archivo. Elige el proyecto y después **Ver el workflow**. minddy muestra el texto completo bajo **Lo que seguirá el agente**, y las skills que nombra y que el repositorio del proyecto no tiene. No se añade nada hasta que confirmas.

Un workflow importado da instrucciones a un agente que actúa en tu ordenador, con los permisos que le concedas. Lee el texto completo antes de añadirlo e importa solo de personas de confianza. La copia pertenece a tu proyecto: los cambios posteriores del original no le llegan.

## Seguir un workflow en una rutina {#workflow-routine}

El propietario de un proyecto puede hacer que se siga un workflow a horas fijas: abre el menú junto a **Usar** y elige **Convertir en rutina**. El resto se configura como cualquier [rutina que ejecuta un agente de programación](/docs/scheduled-routines#code-agent-routines). Los workflows que vale la pena repetir también se ofrecen en la página **Rutinas** del proyecto, en **Workflows**.

Durante una ejecución no hay nadie para responder, así que el agente nunca hace preguntas: toma la opción más prudente y anota en la tarjeta lo que te queda por decidir.

Una rutina conserva su propia copia de un workflow del proyecto. Cuando alguien cambia el workflow, la página de la rutina muestra **Una nueva versión espera tu aprobación**, y las ejecuciones siguen con la copia hasta que el propietario elige **Revisar** y después **Usar esta versión**. Los workflows incluidos en minddy se siguen siempre en su versión actual.

## Eliminar un workflow {#delete-workflow}

En la ventana de un workflow del proyecto, abre el menú **…** y elige **Eliminar**. El workflow pasa a la [papelera](/docs/trash-and-recovery) y su enlace deja de funcionar. Las rutinas que lo siguen continúan con su copia.
