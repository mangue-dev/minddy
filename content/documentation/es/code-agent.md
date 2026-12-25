---
{
  "id": "code-agent",
  "locale": "es",
  "title": "Agente de código",
  "shareHighlights": [
    {
      "text": "Agente",
      "tone": "peach",
      "icon": "agent"
    }
  ],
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
  "revision": 25,
  "sourceRevision": 25,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-25",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "lib/code-agent/engine/repo-trust.ts",
      "lib/code-agent/approval-summary.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "components/code-agent/agents-page.tsx",
      "components/code-agent/agents-session-list.tsx",
      "components/code-agent/code-session-actions.tsx",
      "components/code-agent/code-start-intro.tsx",
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-no-machine.tsx",
      "lib/code-agent/use-code-machine-choice.ts",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-next-replies.tsx",
      "lib/code-agent/next-replies.ts",
      "lib/code-agent/agent-context.ts",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agent-pill.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "lib/code-agent/code-activity.ts",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "lib/code-agent/live-text.ts",
      "lib/code-agent/engine/worktree.ts",
      "lib/code-agent/engine/own-folder.ts",
      "components/settings/account-code-machines-section.tsx",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-place-picker.tsx",
      "components/code-agent/code-folder-browser.tsx",
      "lib/code-agent/engine/folders.ts",
      "lib/code-agent/runner-install.ts",
      "lib/code-agent/runner-scripts.ts",
      "runner/src/main.ts",
      "runner/src/repos.ts",
      "runner/src/service.ts",
      "components/code-agent/code-machine-share.tsx",
      "lib/code-agent/use-code-machines.ts",
      "lib/server/code-sessions/sharing.ts",
      "runner/src/loop.ts",
      "docs/desktop-electron.md",
      "components/code-agent/wizard-code-folders.tsx",
      "components/create-project-wizard.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/agent/use-scratchpad-build.tsx",
      "components/pages/page-task-surface.tsx",
      "lib/code-agent/page-context.ts",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/agent/build-actions.tsx",
      "components/code-agent/code-pull-request-button.tsx",
      "components/code-agent/code-pull-requests-button.tsx",
      "components/code-agent/code-create-pull-request.tsx",
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts"
    ]
  },
  "review": {
    "revision": 25,
    "fact": "agent:claude-code (December UI & UX refinements: the CI icon stands before the pull request's number, the settings under the message field stay readable once the conversation started, and a notification opens the Agents page; checked against components/code-agent/code-pull-request-button.tsx, components/code-agent/code-place-picker.tsx and lib/code-agent/session-notifications.ts); agent:claude-code (MIN-1325: #follow-code-turn, the mentions in the agent's messages and when it writes plain text instead; checked against lib/code-agent/agent-context.ts and components/assistant/chat-message.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1319: #agents-page and #code-agent-pull-requests, the button that asks the agent for a pull request, where it shows and when it is hidden; checked against components/code-agent/code-create-pull-request.tsx, components/code-agent/code-session-header.tsx, components/code-agent/code-chat.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/es.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (UI refinements branch: es text updated from the English revision 7 (the project wizard's Folder on your computers, the issue prompt sent at once, Shift+A, and the notebook and page entry points with Could not save the page.); facts as reviewed in en); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/es.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1325 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1319 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1302 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-1252 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1233 passages translated from en revision 9, informal register, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1219 sentence translated from en revision 8, informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 7, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1216 sentence translated from en revision 5, informal register, labels taken from messages/es.json; agent review, not human acceptance); agent:claude-code (es MIN-1214 paragraph translated from en revision 4, informal register, labels taken from messages/es.json; agent review, not human acceptance); agent:claude-code (es MIN-1213 sentence translated from en revision 3, informal register; agent review, not human acceptance); agent:claude-code (es MIN-1212 runner passages translated from en revision 2, labels taken from messages/es.json, informal register; agent review, not human acceptance); agent:claude-code (es translated from en revision 1, labels taken from messages/es.json; agent review, not human acceptance)",
    "date": "2026-12-25"
  },
  "related": [
    "code-runner",
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Ejecutar un agente de código desde la aplicación de escritorio",
    "Seguir o continuar una conversación de código",
    "Ejecutar el agente en otro ordenador",
    "Compartir un ordenador con el equipo de un proyecto",
    "Encontrar tus conversaciones de código en una página",
    "Hacer que el agente corrija una CI fallida"
  ],
  "figures": [],
  "requiredFigures": []
}
---

La aplicación de escritorio de minddy puede ejecutar el agente de código instalado en tu ordenador, Claude Code, Codex u OpenCode, y mostrar su trabajo como una conversación. El agente funciona igual que en un terminal, con tu propia cuenta, tus ajustes y tu suscripción; minddy muestra lo que hace, le pasa tus mensajes y respuestas, y guarda la conversación con la incidencia o la pull request de la que trata. El agente también puede ejecutarse en otro ordenador que reserves para él, como un Mac mini, un servidor o un PC, sin la aplicación de escritorio: consulta [Ejecutar el agente en otro ordenador](#code-agent-runner). Si prefieres encargar el trabajo a un agente fuera de minddy, consulta [Trabajo con código y pull requests](/docs/code-work#external-coding-agents).

## Configurar el agente en tu ordenador {#code-agent-setup}

Necesitas la aplicación de escritorio de minddy y, en el mismo ordenador, al menos uno de estos agentes instalado: Claude Code, Codex u OpenCode.

1. Abre **Ajustes de la cuenta → Código**. En **Agentes de código**, cada CLI muestra su versión y si tiene la sesión iniciada. Haz clic en **Iniciar sesión** junto a uno que no la tenga: su propio inicio de sesión se abre en un terminal. Termina allí y después haz clic en **Volver a comprobar**. minddy nunca ve tus credenciales. En OpenCode, **Añadir un proveedor** abre el terminal para añadir un proveedor de modelos; sus modelos aparecen luego en el selector de modelos.
2. Abre **Ajustes del proyecto → General** en el proyecto. En **Este ordenador**, haz clic en **Elegir carpeta** junto a **Carpeta del proyecto** y abre la carpeta en la que debe trabajar el agente; luego haz clic en **Usar esta carpeta**. Sirve cualquier carpeta: el clon del repositorio del proyecto o [una carpeta sin git](#code-agent-worktrees). Si la carpeta está dentro de un repositorio git, minddy toma la raíz del repositorio. Cada miembro elige la suya. minddy guarda el nombre y la ruta de la carpeta: pasa el ratón por su nombre, aquí o en **Carpeta** en cualquier dispositivo, para ver la ruta completa. **Olvidar** la desvincula. Cuando creas un proyecto, su paso **Vincular un repositorio** también ofrece **Carpeta en tus ordenadores**: este ordenador en la aplicación de escritorio y cada ordenador que añadiste que esté conectado. **Elegir carpeta** elige la carpeta del proyecto en cada uno, y minddy las vincula en cuanto existe el proyecto. Una carpeta que no se puede vincular en ese momento, por ejemplo porque su ordenador se desconectó, muestra un error; vuelve a elegirla desde **Carpeta**, como se describe en [Iniciar una conversación](#start-code-conversation).

Cada conversación recibe las herramientas MCP de minddy sin configurar nada, así que el agente puede leer y actualizar la incidencia. Aparecen en **Ajustes de la cuenta → MCP → Aplicaciones conectadas**, una por ordenador y CLI, y allí puedes revocarlas. Si el agente no consigue conectar con minddy, la conversación lo indica y el agente trabaja sin esas herramientas.

Un repositorio, o cualquier otra carpeta, puede tener sus propios ajustes para agentes de código, como hooks, plugins, skills o servidores MCP. En la aplicación de escritorio se cargan igual que en una terminal y pueden ejecutar comandos en tu ordenador antes de que el agente te pregunte nada: elige solo una carpeta cuyo contenido sea de tu confianza y, si es un repositorio, también sus colaboradores. En un ordenador que añadiste, no se cargan hasta que los permites: consulta [Limitar a qué puede acceder el agente](/docs/code-runner#runner-limit-access).

Las carpetas de proyecto pertenecen al servidor desde el que las elegiste: si conectas la aplicación a otro servidor de minddy, las eliges de nuevo allí. La aplicación no ejecuta el agente para un servidor autoalojado cuya dirección en tu red empieza por `http://`, porque cualquiera en esa red podría enviarle comandos: sírvelo por HTTPS. Una instancia local en este ordenador no se ve afectada.

## Ejecutar el agente en otro ordenador {#code-agent-runner}

El runner de minddy ejecuta el agente en un ordenador sin la aplicación de escritorio, con macOS, Linux o Windows. Funciona como un servicio de tu cuenta de usuario en ese ordenador, con las CLI que tengan la sesión iniciada allí, y arranca con el ordenador. Necesita git y Node.js 24 o posterior, que su comando de instalación descarga en macOS y Linux si falta. En Windows, instala Node.js antes. Para preparar con este fin un servidor o un ordenador en casa, con una cuenta que solo contenga lo que el agente necesita, consulta [Runner personal en la nube](/docs/code-runner).

1. Abre **Ajustes de la cuenta → Código → Ordenadores** y haz clic en **Añadir un ordenador**.
2. Ponle al ordenador un nombre y un icono.
3. Elige su **Sistema**, copia el comando y ejecútalo en un terminal de ese ordenador o por SSH. En Windows, ejecútalo en PowerShell, sin permisos de administrador. Con **Forma de instalar** en **Prompt para un agente**, pegas en su lugar un prompt en un agente de código que ya se esté ejecutando allí. El comando lleva un código de emparejamiento, válido una vez durante 15 minutos; **Regenerar**, junto a su límite de validez, crea otro.
4. La ventana avanza en cuanto el ordenador se comunica. Inicia sesión en al menos una CLI de ese ordenador con el comando que se muestra; la lista se actualiza sola.

En Linux y Windows, el runner arranca con el ordenador, antes de que nadie inicie sesión. En Windows, la instalación pide una vez la aprobación de un administrador; sin ella, el runner arranca cuando tu cuenta inicia sesión, y `minddy-runner service install` ejecutado en un PowerShell abierto como administrador hace que arranque con Windows. En un Mac, arranca cuando tu cuenta inicia sesión: en un Mac reservado para él, activa el inicio de sesión automático. Con FileVault, el inicio de sesión automático no está disponible: el Mac pide la contraseña del disco al arrancar, después inicia sesión con tu cuenta y arranca el runner.

El runner clona el repositorio de un proyecto la primera vez que una conversación lo necesita, en la carpeta `minddy` de tu carpeta personal, con el acceso al repositorio de ese ordenador: una clave SSH, la CLI de GitHub o GitLab, o un gestor de credenciales. Para usar un clon que ya está en ese ordenador, ejecuta allí `minddy-runner repo add` seguido de su carpeta. También puedes elegir la carpeta desde cualquiera de tus dispositivos: consulta [Iniciar una conversación](#start-code-conversation). minddy muestra los nombres de las carpetas de ese ordenador, nunca sus archivos.

**Ordenadores** muestra las aplicaciones de escritorio en las que iniciaste sesión y los ordenadores que añadiste, con un punto verde en los que están conectados. **Actualización disponible** aparece cuando el runner de un ordenador es más antiguo que minddy: **Actualizar** instala la nueva versión en cuanto no haya ninguna conversación en ejecución allí. El menú de un ordenador permite cambiarle el nombre, cambiar su icono o quitarlo. Quitar un ordenador que añadiste termina al instante su acceso a tu cuenta; sus conversaciones siguen siendo legibles. Las conexiones de sus CLI también desaparecen de **Ajustes de la cuenta → MCP → Aplicaciones conectadas**.

### Compartir un ordenador con el equipo de un proyecto {#code-agent-share}

Un ordenador que añadiste ejecuta varias conversaciones a la vez; cuántas depende de su potencia. Solo tú puedes usarlo hasta que lo compartas. **Compartir con proyectos**, en su menú, muestra los proyectos que puedes editar: marca aquellos cuyos miembros pueden usarlo y haz clic en **Guardar**. La ventana que añade un ordenador ofrece la misma opción en su último paso, **Compartir con tu equipo**. Una aplicación de escritorio no se puede compartir, y un ordenador con un runner demasiado antiguo muestra **Actualiza este ordenador para compartirlo.**

Los miembros que pueden editar un proyecto marcado encuentran entonces ese ordenador, con tu nombre tras el suyo, en el menú de ordenadores de ese proyecto y solo ahí. Sus conversaciones usan sus CLI y las cuentas con sesión iniciada en él, y el agente puede ejecutar allí cualquier comando con la cuenta de usuario de ese ordenador: compártelo solo con personas a las que dejarías su teclado. **Carpeta** les muestra **Elegida por** y tu nombre, y al pasar el ratón por encima ven la ruta completa de la carpeta de ese proyecto. No ven sus otras carpetas ni su uso, y no pueden elegir sus carpetas, cambiarle el nombre, actualizarlo ni quitarlo. En sus conversaciones, el agente usa minddy con su propio acceso, solo en ese proyecto, y no puede leer sus [conversaciones personales](#code-agent-other-devices). Los servidores MCP y conectores configurados en ese ordenador quedan fuera de sus conversaciones, y OpenCode no puede ejecutarlas: allí usan Claude Code o Codex. Desmarcar un proyecto rechaza al instante los mensajes nuevos de sus miembros; sus conversaciones siguen siendo legibles. Si el agente estaba trabajando allí para ellos, se detiene.

El agente puede leer todo lo que puede leer la cuenta de usuario del ordenador, incluida la conexión del runner con minddy. Por eso, en cuanto compartes un ordenador, su agente accede a minddy solo en el proyecto de la conversación, también en tus propias conversaciones, y sin las herramientas reservadas al propietario del proyecto. Un agente que trabaja allí [sin proyecto](#code-agent-without-folder) no accede a minddy en absoluto. Para quitar ese límite, o si ya no confías en alguien que usó el ordenador, quítalo y añádelo de nuevo. El uso compartido termina por sí solo cuando ya no puedes editar el proyecto.

## Iniciar una conversación {#start-code-conversation}

- **En una incidencia**: haz clic en **Agente** arriba a la derecha del panel de la incidencia, elige **Iniciar el agente en** uno de tus ordenadores conectados y después el tipo de trabajo. El asistente se abre en su modo **Code** y envía el prompt al instante. El prompt se queda en el campo de mensaje si ese ordenador todavía no puede iniciar el agente, por ejemplo si la CLI no tiene la sesión iniciada o falta allí la carpeta del repositorio. Si tu agente ya está trabajando en esa incidencia, se abre su conversación, con el prompt en su campo de mensaje. En un tablero, Mayús+A sobre una tarjeta bajo el puntero hace lo mismo para su implementación, en este ordenador si puede ejecutar el agente; si no, en el primero de tus ordenadores conectados.
- **Desde el cuaderno de tareas o una página**: abre el menú **Agente** de la cabecera del cuaderno, de una tarea o de una sección, y elige **Iniciar el agente en** uno de tus ordenadores; Mayús+A sobre una tarea bajo el puntero hace lo mismo. La conversación empieza con el prompt. Desde el cuaderno, se ejecuta en el proyecto en pantalla si puedes escribir en él; si no, en el primer proyecto en el que puedas; antes se cierra el cuaderno. Desde una página, se ejecuta en el proyecto de la página, y solo se ofrece si puedes escribir en él; primero se guardan los cambios pendientes de la página y, si eso falla, aparece **No se pudo guardar la página.** y no empieza nada. Consulta las guías del [cuaderno de tareas](/docs/task-notebook#task-notebook) y de [Páginas](/docs/pages#page-editor).
- **En una pull request**: haz clic en **Iniciar un agente** en la parte superior de una pull request abierta. El primer mensaje pide al agente que lea la pull request e informe antes de cambiar nada. La rama de una pull request que viene de un fork no está en el repositorio, así que su conversación no puede empezar con **Worktree** activado; un mensaje lo indica.
- **Desde la página Agentes**: abre **Agentes** en la columna de iconos y escribe un mensaje. La frase sobre el campo de mensaje indica el modelo, el ordenador y el proyecto; haz clic en uno para cambiarlo. Consulta [La página Agentes](#agents-page).
- **Desde el asistente**: abre el asistente, selecciona **Code** y escribe un mensaje. A la izquierda bajo el campo de mensaje, un botón muestra el icono del proyecto y el ordenador; el agente está a la derecha. El botón abre el **Ordenador**, el **Proyecto** y su **Carpeta** en ese ordenador. Los ordenadores que aparecen son los tuyos, este primero, luego los que otros miembros comparten con el proyecto y después **Añadir un ordenador**; uno desconectado no se puede elegir; los modelos y permisos que se ofrecen son los de la CLI del ordenador elegido. **Carpeta** muestra el nombre de la carpeta del proyecto en él, y su lista ofrece también [**Ninguna carpeta**](#code-agent-without-folder). En este ordenador y en uno que añadiste, **Elegir carpeta**, en la misma lista, abre las carpetas del ordenador: abre aquella en la que debe trabajar el agente y haz clic en **Usar esta carpeta**. En otro ordenador con la app de escritorio, elige la carpeta en ese ordenador. **Worktree**, debajo de la carpeta, da a la conversación [su propia copia del repositorio](#code-agent-worktrees). Un icono después del nombre del ordenador señala una conversación que trabaja en un worktree o sin carpeta.

En una conversación nueva, unas píldoras de contexto sobre tu mensaje muestran lo que minddy indica al agente sobre lo que tienes abierto: el proyecto y después la incidencia, la pull request, la página u otro elemento en pantalla, las incidencias o el fragmento que has seleccionado. Haz clic en el ojo de una píldora, **Ignorar este contexto**, para dejar fuera ese elemento, y otra vez para volver a incluirlo; un fragmento seleccionado tiene una cruz que lo quita. Las píldoras acompañan a tu primer mensaje y siguen visibles en él; los mensajes siguientes no añaden ninguna. Cuando inicias el agente desde una incidencia o una pull request, ese elemento y su proyecto aparecen del mismo modo en el primer mensaje. Los elementos de un proyecto distinto del de la conversación no se añaden.

Bajo el campo de mensaje, el botón del agente abre sus opciones: **Modelo y razonamiento**, el **Arnés** (Claude Code, Codex u OpenCode) y **Permisos**. La lista solo ofrece modelos con su nombre: una conversación nueva empieza con el que el arnés usa por defecto y, si este no indica cuál, **Elegir un modelo** te pide que elijas uno antes de enviar. **Preguntar antes** pregunta antes de cualquier cosa que no sea leer, **Auto** ejecuta las acciones habituales y pregunta por las arriesgadas, y **Acceso total** lo ejecuta todo sin preguntar. Mientras no elijas ninguno, el agente usa tus propios ajustes. **Modo rápido** aparece en los modelos que lo ofrecen. Puedes cambiar el modelo, el razonamiento y los permisos durante una conversación; el modelo y el razonamiento se aplican a partir del siguiente mensaje, y los permisos también se pueden cambiar [mientras el agente trabaja](#code-agent-approvals). El arnés queda fijado en cuanto empieza la conversación. Tus elecciones se guardan para la siguiente conversación, en este ordenador y en los demás en los que inicies sesión.

El modo **Code** está siempre disponible, incluso sin proyecto y aunque ninguno de tus ordenadores pueda ejecutar el agente. En lugar del campo de mensaje, indica entonces **No hay ningún ordenador conectado**, que tus ordenadores no están en línea, con la última vez que se vio cada uno, o que no hay ninguna CLI lista en ellos; **Añadir un ordenador** abre los pasos de arriba. El campo de mensaje vuelve solo en cuanto uno de tus ordenadores está en línea. Una conversación nueva empieza en el ordenador elegido por última vez para el proyecto si está en línea; si no, en este ordenador en la aplicación de escritorio; si no, en un ordenador en línea que tenga el repositorio del proyecto.

### Dónde trabaja el agente {#code-agent-worktrees}

El agente trabaja directamente en la carpeta del proyecto, tal como está: en un repositorio git, en la rama que tenga activa, junto a tus cambios sin commit, que tiene la instrucción de dejar fuera de sus commits. Las conversaciones de un mismo proyecto comparten esa carpeta y su rama.

Para separar una conversación, activa **Worktree** debajo de la carpeta antes de su primer mensaje. La opción está desactivada al principio y después conserva tu última elección, en este ordenador y en los demás en los que inicies sesión. minddy prepara entonces un worktree de git en la carpeta del repositorio, dentro de `.minddy/worktrees/`, que git ignora. Una incidencia tiene un worktree en una rama con su nombre, como `min-42-login`, que comparten sus conversaciones iniciadas con la opción activada y las de sus pull requests. Una pull request sin incidencia tiene uno en su rama de origen, y una conversación iniciada desde el asistente tiene su propia rama. Una conversación se queda donde empezó: el botón debajo del campo de mensaje sigue abriendo estos ajustes, que ya no se pueden cambiar.

Una carpeta sin git no tiene rama ni worktree: todas las conversaciones trabajan directamente en ella. En este ordenador, **Worktree** no aparece para una carpeta así; en otro, activarlo no cambia nada. Los archivos modificados al final de una conversación son entonces los que indicó el agente, sin su diff, y git no guarda ninguna versión anterior a la que volver.

En ambos casos, el agente decide qué hacer con git; minddy no crea commits ni hace push.

### Sin proyecto o sin carpeta {#code-agent-without-folder}

Una conversación puede prescindir de la carpeta del proyecto, para una pregunta, una investigación o una tarea personal. En **Carpeta**, elige **Ninguna carpeta**: el agente trabaja en una carpeta vacía que minddy guarda para esta conversación en el ordenador, sin repositorio ni worktree. La conversación sigue perteneciendo a su proyecto. Una conversación nueva empieza así por sí sola cuando el ordenador elegido no tiene carpeta para el proyecto. Una incidencia o una pull request trata del código del proyecto, así que minddy pregunta antes: elige la carpeta o haz clic en **Continuar sin carpeta**.

En **Proyecto**, **Ningún proyecto** inicia una conversación que es solo tuya: se ejecuta en uno de tus propios ordenadores, sin carpeta, y nadie más puede abrirla. Numo puede leerla cuando está abierta en la página **Agentes**. El agente sigue accediendo a tus proyectos mediante las herramientas MCP de minddy, salvo en un ordenador que hayas compartido. Una conversación conserva el proyecto con el que empezó, o ninguno.

Los archivos que el agente escribe sin carpeta se quedan en ese ordenador, incluso después de eliminar la conversación. Pide su ruta al agente, o pídele que los guarde donde quieras.

## La página Agentes {#agents-page}

**Agentes**, debajo de **Revisión de código** en la columna de iconos del borde izquierdo de la ventana, abre una página para tus conversaciones de código; G y después C hace lo mismo. En un teléfono, ábrela desde el menú de la barra situada en la parte inferior de la pantalla.

La lista de la izquierda reúne tus conversaciones de todos tus proyectos en tres grupos: **Te esperan**, cuando el agente hace una pregunta o necesita permiso, o cuando una conversación ha terminado y no la has abierto desde entonces, **En curso** y **Inactivo**. Un punto azul marca esas conversaciones sin leer. **Agrupar por**, en la parte superior de la lista, las organiza por fecha o por proyecto, con las que no tienen ninguno en **Ningún proyecto**; la elección se guarda en tu cuenta y se aplica en todos tus dispositivos. Un grupo muestra sus seis primeras conversaciones; **Mostrar más** muestra el resto. Una conversación que fijas con **Fijar conversación**, en su menú, sale de su grupo y pasa a **Fijadas**, en la parte superior de la lista, hasta que la desfijas; lo que fijas se guarda en tu cuenta y solo lo ves tú. Cada conversación muestra su título, su CLI, su pull request o su incidencia, y su modelo y razonamiento. El campo superior las filtra por título, proyecto, CLI, incidencia o pull request, y **Nueva conversación**, a su lado, inicia otra.

Mientras uno de tus agentes trabaja, en este ordenador o en otro, un brillo recorre el icono **Agentes** en la columna de iconos. Después queda un punto hasta que abres la conversación: azul cuando el agente ha terminado o se ha detenido por un error, naranja cuando espera tu respuesta. Al abrir la conversación en un dispositivo, el punto desaparece en los demás. En el teléfono, **Agentes** muestra las mismas señales en el menú.

Una conversación abierta muestra su título arriba, con un enlace a su pull request en cuanto tiene una. Hasta entonces, en cuanto el agente ha modificado archivos, **Crear PR** ocupa ese lugar en una conversación que iniciaste, salvo si no tiene carpeta: haz clic en él para [pedir una pull request al agente](#code-agent-pull-requests). Mientras esa pull request está abierta, un icono antes de su número muestra en qué punto están su CI y su fusión. La flecha junto al enlace abre sus [opciones automáticas](#code-agent-auto-fix) para quien inició la conversación. Cuando la conversación tiene varias pull requests, un botón como **3 pull requests** ocupa el lugar del enlace y las muestra con su número, su rama y su estado; el botón **⋯** junto a una pull request abierta abre sus propias opciones. **Acciones de la conversación**, arriba a la derecha, fija o renombra la conversación, la abre en una pestaña nueva, copia su enlace, abre su incidencia o la elimina; haz clic derecho en una conversación de la lista para ver las mismas acciones. Solo quien inició una conversación puede fijarla, renombrarla o eliminarla, y no se puede eliminar mientras su agente trabaja o espera una respuesta. Una conversación eliminada no se puede recuperar; el código que escribió el agente se conserva.

El modo **Code** del asistente muestra las mismas conversaciones, así que puedes seguir una desde cualquier otra página.

## Seguir y guiar al agente {#follow-code-turn}

La conversación muestra el texto del agente y cada acción en una línea, como **Se ejecutó**, **Se editó** o **Se llamó a** una herramienta en un servidor, con la salida de un comando plegada debajo. Un subagente aparece como un bloque con sus propias acciones. Cuando el agente lleva una lista de tareas, **Tareas del agente** se mantiene sobre el campo de mensaje con su progreso. Una pequeña barra a la derecha del modelo, bajo el campo de mensaje, indica cuánto contexto del agente está ocupado; pasa el cursor por encima para ver el porcentaje y los tokens. Cuando el agente resume su conversación para liberar contexto, una línea lo indica. Cuando el agente termina, los archivos que creó, editó o eliminó aparecen al final de la conversación, primero cinco; **Mostrar más** muestra los demás. Haz clic en uno para ver su diff.

Cuando el agente nombra algo de minddy, como una incidencia, una pull request, una página o un objetivo, aparece como una mención con su nombre actual, igual que en las respuestas de Numo: haz clic en ella para abrirlo. Para ello, el agente necesita las herramientas de minddy; sin ellas, o si no ha encontrado el elemento en minddy, escribe texto sin formato o un enlace.

Después de su último mensaje, el agente puede sugerir hasta tres respuestas encima del campo de mensaje, como abrir una pull request, ejecutar las pruebas o contestar a la pregunta con la que termina. Haz clic en una para enviarla tal como está escrita; lo que habías empezado a escribir se queda en el campo de mensaje. Las sugerencias desaparecen en cuanto envías un mensaje, y solo las ve quien puede escribir en la conversación. El agente las redacta él mismo y no propone ninguna cuando no hay una respuesta clara.

Usa **Detener** para interrumpir un turno. Mientras el agente trabaja, puedes seguir escribiendo: **Enviar cuando el agente termine** pone el mensaje en cola (**En cola**, con **Quitar de la cola**), y el botón de enviar lo añade al turno en curso (**Enviar ahora**) o, si el agente no lo admite, primero lo detiene (**Detener el agente y enviar**). Un mensaje añadido al turno en curso aparece entre sus pasos, en el punto en que lo enviaste. Escribe `/` para ver los comandos propios del agente. Puedes adjuntar archivos a un mensaje; el agente los recibe con él.

Cuando la ventana no está en primer plano, una notificación del sistema te avisa de que el agente ha terminado, se ha detenido por un error o te está esperando. Haz clic en ella para abrir la conversación en la página Agentes.

### Responder a preguntas y solicitudes de permiso {#code-agent-approvals}

Cuando el agente hace una pregunta o necesita permiso para usar una herramienta, una tarjeta sustituye al campo de mensaje. Responde a la pregunta o elige **Permitir** o **Denegar**. Una solicitud que el agente dejó de esperar tras una interrupción aparece como caducada. Una solicitud demasiado larga para mostrarse completa solo se puede denegar.

Puedes cambiar los **Permisos** mientras el agente trabaja, incluso con una solicitud abierta. Con Claude Code y OpenCode 2, el cambio se aplica desde la siguiente acción del agente; una solicitud que ya se muestra sigue esperando tu respuesta. Con Codex, el turno en curso conserva sus permisos y el cambio se aplica a partir del siguiente: el selector indica entonces **Se aplica cuando el agente termine este turno**. Para restringir Codex de inmediato, usa **Detener**.

## Pull requests {#code-agent-pull-requests}

Cuando estés listo, pide al agente que haga commit, push y abra una pull request; minddy no lo hace por él. En la página **Agentes**, **Crear PR**, en la parte superior de una conversación sin pull request en la que el agente ha modificado archivos, envía esa petición por ti como un mensaje en la conversación. El botón está oculto mientras el agente trabaja o espera una respuesta. En cuanto la forja informa de la pull request, minddy la encuentra a partir de la rama en la que trabajó el agente, la muestra en la conversación y la vincula a la incidencia, como ocurre con cualquier rama que lleve el nombre de una incidencia. En la carpeta del proyecto, esa rama es aquella a la que cambió el agente, en la que hizo un commit o de la que hizo push. Revísala y fusiónala como se describe en [Revisar una pull request vinculada](/docs/code-work#review-pull-requests).

Una conversación puede tener varias pull requests: el agente corrige algo después de una fusión o reparte su trabajo entre dos ramas. Al final de cada turno, minddy anota cada rama en la que el agente hizo un commit y muestra la pull request de cada una en cuanto existe. Esto incluye las ramas de los worktrees que el agente creó por su cuenta. Una rama sin pull request no aparece. Una pull request fusionada o cerrada se conserva, después de las que siguen abiertas. Cada pull request abierta tiene sus propias [opciones automáticas](#code-agent-auto-fix).

### Fusionar y corregir la CI automáticamente {#code-agent-auto-fix}

En la página **Agentes**, una conversación que iniciaste muestra su pull request arriba. Mientras esa pull request está abierta, la flecha junto a su enlace abre dos opciones, desactivadas al principio. Cuando la conversación tiene varias pull requests, abre su lista y usa el botón **⋯** junto a una de ellas: cada pull request se configura por separado.

- **Fusión automática** hace que la forja fusione la pull request en cuanto esté lista, como la opción de la página de la pull request. No está disponible para un borrador, para una pull request que ya se puede fusionar ni en un repositorio que no lo permite.
- **Corrección automática** envía un mensaje al agente cuando la CI de la pull request termina con un check fallido. El agente busca la causa, la corrige y hace push a la rama de la pull request. Funciona con Claude Code, Codex y OpenCode, en el ordenador de la conversación, con su modelo y sus permisos: con **Preguntar antes**, el agente sigue esperando tu aprobación. No está disponible para una pull request de un fork, cuyo código viene de fuera del repositorio. El agente puede ejecutar código que otras personas enviaron a esa rama sin que tú lo supervises: activa la opción solo si confías en todas las que pueden hacer push a ella.

minddy espera a que terminen todos los checks y luego pide una sola corrección por commit. Si el agente está trabajando, el mensaje espera al final de su turno. Si el ordenador está sin conexión, minddy vuelve a mirar la CI cuando se conecta de nuevo. Los checks cancelados no piden ninguna corrección. Tras tres correcciones seguidas sin que pase la CI, **Corrección automática** se detiene; actívala de nuevo para continuar. Solo una conversación corrige una pull request: activar **Corrección automática** en otra la desactiva en la primera.

## Leer o continuar desde otro dispositivo {#code-agent-other-devices}

Todos los miembros del proyecto pueden leer en directo las conversaciones de una incidencia, y las de sus pull requests, con quién las inició y el agente, el modelo y los permisos que usan. Están en la pestaña **Code** del panel de la incidencia. Una conversación iniciada fuera de una incidencia, o en una pull request sin ninguna incidencia vinculada, es personal: solo quien la inició puede abrirla, incluso con su enlace. En un tablero, la tarjeta de una incidencia en la que trabaja un agente muestra una etiqueta en lugar de su plan, su pull request y los comentarios nuevos: el logo del agente, el avatar del miembro que lo inició si no eres tú, y lo que se le pidió: **Planifica**, **Verifica** o **Trabaja**. Su descripción emergente nombra a cada agente que trabaja en la incidencia e indica si está trabajando o esperando una respuesta. Solo quien inició una conversación puede escribir en ella; para los demás, el campo de mensaje está desactivado y lo indica.

[Numo](/docs/numo#continue) también puede leer tus conversaciones, y las de los demás miembros en una incidencia o en una pull request vinculada a una incidencia. Un asistente conectado mediante el [MCP de minddy](/docs/minddy-mcp) lee las mismas con `minddy_list_agent_conversations` y `minddy_get_agent_conversation`. Ninguno de los dos puede listar ni leer una conversación que otro miembro haya iniciado fuera de una incidencia.

Una conversación se ejecuta en el ordenador elegido al iniciarla. Mientras ese ordenador esté conectado, con la aplicación de escritorio abierta o el runner en marcha, puedes continuarla desde la web o desde el móvil: enviar mensajes, detener un turno y responder a solicitudes. La respuesta del agente aparece ahí a medida que escribe; los demás miembros ven cada mensaje unos segundos después, cuando se guarda. Cuando ese ordenador está desconectado, la conversación es de solo lectura en los demás dispositivos. Desde la web o el móvil también puedes iniciar una conversación en cualquiera de tus ordenadores conectados, o en uno compartido con el proyecto: consulta [Compartir un ordenador con el equipo de un proyecto](#code-agent-share).

## Limpiar los worktrees {#code-agent-worktree-cleanup}

minddy elimina un worktree por sí solo cuando sus pull requests se han fusionado o cerrado, cuando su incidencia se ha cerrado o tras 30 días sin uso. Conserva cualquier worktree con cambios sin commit o en el que esté trabajando un agente, y la rama siempre se mantiene. **Ajustes de la cuenta → Código → Worktrees** los lista con el espacio que ocupan en disco: **Limpiar ahora** ejecuta la limpieza en el momento, y el botón de eliminar quita uno después de que lo confirmes. El siguiente mensaje de su conversación vuelve a crear el worktree. Los archivos que git ignora, como un archivo `.env` o el resultado de una compilación, no cuentan como cambios y se eliminan con el worktree.

**Uso y facturación** muestra, en **Agentes de código**, el uso del plan que informa cada agente con sesión iniciada, cuando haces clic en **Mostrar el uso de los agentes de código**. El trabajo del agente se descuenta de su propio plan, no de la cuota de IA de minddy.

## Cuando el agente no puede iniciarse {#code-agent-troubleshooting}

- El agente no está instalado o no tiene la sesión iniciada en este ordenador: abre **Ajustes de la cuenta → Código**, instálalo o inicia sesión y haz clic en **Volver a comprobar**.
- **No hay carpeta de este proyecto en este ordenador**: elige la carpeta en **Ajustes del proyecto → General → Este ordenador**, o, en una conversación nueva, haz clic en **Continuar sin carpeta**.
- **Elige la carpeta de este proyecto en el ordenador que ejecuta esta conversación.**: en un ordenador que añadiste, haz clic en **Elegir carpeta** y abre en él la carpeta del proyecto. En un ordenador con la app de escritorio, elige la carpeta allí.
- **No se pudo preparar el worktree.**: a continuación aparece el mensaje de git. Comprueba la carpeta del proyecto y vuelve a enviar el mensaje.
- **La versión de minddy de este ordenador solo acepta repositorios git. Actualízala para usar esta carpeta.**: actualiza la aplicación de escritorio o el runner de ese ordenador y vuelve a elegir la carpeta.
- **Actualiza minddy en el ordenador elegido para trabajar sin carpeta.**: actualiza la app de escritorio o el runner en ese ordenador, o elige la carpeta del proyecto.
- No se pudo reanudar la sesión anterior: la sesión anterior del agente ya no existe, así que la conversación continúa en una nueva, sin el contexto anterior.
- El agente ya no ofrece el modelo de la conversación: elige otro.
- **El ordenador no pudo clonar el repositorio de este proyecto. Comprueba su acceso al repositorio.**: en ese ordenador, comprueba que git puede clonar el repositorio con su clave SSH o sus credenciales, o ejecuta `minddy-runner repo add` con un clon existente.
- **El ordenador está ocupado. Vuelve a intentarlo en un momento.**: el runner está esperando para actualizarse y no inicia ninguna conversación nueva hasta entonces.
- Un ordenador que añadiste sigue desconectado: en ese ordenador, `minddy-runner status` muestra su emparejamiento, las CLI que encuentra y si su servicio está instalado.
- **Este ordenador ya no se comparte con este proyecto. No se envió nada.**: su propietario desmarcó el proyecto. Inicia la conversación en otro ordenador.
