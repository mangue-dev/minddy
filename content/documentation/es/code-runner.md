---
{
  "id": "code-runner",
  "locale": "es",
  "title": "Runner personal en la nube",
  "shareHighlights": [
    {
      "text": "Runner",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Convierte un servidor que alquilas o un ordenador de casa en un ordenador dedicado al agente de código de minddy, preparado para que el agente solo acceda a lo que tú le das.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "runner/src/agents.ts",
      "lib/code-agent/engine/claude-trust.ts",
      "lib/server/code-sessions/sharing.ts",
      "lib/code-agent/runner-scripts.ts",
      "lib/code-agent/runner-install.ts",
      "runner/README.md",
      "runner/src/main.ts",
      "runner/src/service.ts",
      "runner/src/credentials.ts",
      "runner/src/paths.ts",
      "runner/src/api.ts",
      "runner/src/loop.ts",
      "runner/src/repos.ts",
      "runner/src/single-instance.ts",
      "lib/code-agent/engine/opencode.ts",
      "components/code-agent/code-folder-name.tsx",
      "lib/server/code-sessions/remote.ts",
      "app/api/code-sessions/mcp-token/route.ts",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-machine-share.tsx",
      "components/settings/account-code-machines-section.tsx",
      "components/documentation/documentation-send-to.tsx",
      "lib/documentation-send.ts",
      "runner/src/accounts.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (MIN-1281: the agents a runner works with, its agent commands, the agents members can use and the repository settings GitHub Copilot leaves out; checked against runner/src/agents.ts and lib/server/code-sessions/sharing.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the runner's account commands, and the added accounts members never use; checked against runner/src/accounts.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1365: the services connected under MCP for Numo, until the computer is shared, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1345: a repository's own agent settings load on a runner, the trust given to Claude Code and Codex, and the risk; checked against runner/src/engine.ts, lib/code-agent/engine/claude-trust.ts and lib/code-agent/codex-protocol.ts, and by starting Claude Code 2.1.358, Codex 0.180.0 and OpenCode 1.19.6 with empty settings; no figure); agent:claude-code (MIN-1308: where a conversation without a folder works on the runner, and one without a project on a shared computer; checked against runner/src/engine.ts, lib/code-agent/engine/own-folder.ts and app/api/code-sessions/mcp-token/route.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1275: the account shown after pairing, the project limit of a shared computer, repositories' own agent settings and the shorter removal steps; checked against runner/src/main.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts and lib/code-agent/engine/repo-trust.ts; no figure); agent:claude-code (MIN-1234: minddy keeps the path of a computer's repository folders as well as their names; checked against components/code-agent/code-folder-name.tsx, lib/code-agent/remote.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1233: conversations on one repository share its folder unless **Worktree** is on; checked against lib/code-agent/engine/worktree.ts and components/code-agent/code-place-picker.tsx; rest of the article unchanged; no figure); agent:claude-code (MIN-1219: translated from en revision 1; facts as reviewed in en; no figure); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1233 passages translated from en revision 2, informal register, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es translated from en revision 1, informal (tú) register and locale glossary, labels taken from messages/es.json and the es code-agent article; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Ejecutar el agente de código en un VPS",
    "Ejecutar el agente de código en un ordenador en casa",
    "Proteger el ordenador de un runner",
    "Quitar un runner"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Un runner es un ordenador que ejecuta el agente de código de minddy sin la aplicación de escritorio: Claude Code, Codex, Google Antigravity y los [demás agentes compatibles](/docs/code-agent#code-agent-supported) trabajan allí mientras tú los sigues y los guías desde minddy en cualquier dispositivo. Esta guía prepara para ello un ordenador propio, ya sea un servidor que alquilas (un VPS) o un ordenador que tienes en casa, con una cuenta que solo contiene lo que el agente necesita. El emparejamiento, el uso compartido y el uso diario se explican en [Agente de código](/docs/code-agent#code-agent-runner). Si quieres que un asistente te guíe por los pasos, abre **Enviar a** en la parte superior de esta página y elige uno: recibirá un enlace a este artículo.

## Elegir un ordenador {#runner-choose-computer}

El runner funciona en macOS, Linux y Windows y necesita git. En macOS y Linux, su comando de instalación requiere un procesador Intel, AMD o ARM de 64 bits y descarga Node.js 24 si falta; en Windows, instala antes Node.js 24 o posterior. El runner ejecuta varias conversaciones a la vez, así que dale el espacio en disco de los repositorios que clona y la memoria que necesitan los tests que ejecutará el agente. Las conversaciones de un mismo repositorio comparten su carpeta, salvo que empiecen con [Worktree](/docs/code-agent#code-agent-worktrees) activado.

| | Servidor alquilado (VPS) | Ordenador en casa |
| --- | --- | --- |
| En línea | Siempre, en la red del proveedor | Mientras está encendido y tu conexión funciona |
| Coste | Una cuota mensual | El ordenador que ya tienes y su electricidad |
| Acceso físico | El personal del proveedor | Cualquiera en tu casa |
| Administración remota | SSH, ya configurado por el proveedor | Opcional; una VPN es más segura que abrir un puerto en el router |
| Adecuado para | Agentes que trabajan a cualquier hora, un equipo que lo comparte | Tu propio uso, compilaciones que necesitan un Mac |

En ambos casos, usa un ordenador, o al menos una cuenta de usuario, que no contenga nada más de valor. El agente puede ejecutar cualquier comando que pueda ejecutar esa cuenta, así que todo lo que esa cuenta puede leer, el agente también puede leerlo.

## A qué puede acceder el runner {#runner-security-model}

- **Conexiones.** El runner solo hace solicitudes HTTPS salientes a tu minddy: mantiene una solicitud abierta para esperar trabajo y da señales de vida cada minuto. No hace falta abrir ningún puerto para él, ni en casa ni en un servidor, y no acepta ninguna conexión desde la red. Algunos agentes necesitan una dirección local, que solo escucha en `127.0.0.1` y exige una contraseña o un token aleatorio.
- **Cuenta.** Se ejecuta como un servicio de la cuenta de usuario que lo instaló, y los comandos del agente se ejecutan con los permisos de esa cuenta. En **Acceso total**, el agente los ejecuta sin preguntar; **Preguntar antes** y **Auto** te preguntan antes, como se describe en [Iniciar una conversación](/docs/code-agent#start-code-conversation). Con un [agente que hayas añadido](/docs/code-agent#code-agent-added), **Auto** sigue los ajustes de ese agente, que pueden no preguntar.
- **Token.** El emparejamiento guarda un token del ordenador en `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` en Windows), que solo esa cuenta puede leer. El código de emparejamiento del comando de instalación sirve una sola vez, durante 15 minutos; nada más en el comando es secreto. Quitar el ordenador en minddy rechaza su token al instante. Una vez emparejado, el runner muestra la cuenta de minddy a la que pertenece el ordenador: comprueba que es la tuya, porque las conversaciones iniciadas desde ella ejecutan comandos allí.
- **Acceso a minddy.** En tus conversaciones, el agente accede a minddy mediante sus herramientas MCP con tu propio acceso. Cada ordenador y CLI aparece en **Ajustes de la cuenta → MCP → Aplicaciones conectadas**, donde puedes revocarlo. En la conversación de un miembro con el que compartiste el ordenador, el agente tiene el acceso de ese miembro, solo en ese proyecto. En un ordenador que hayas compartido, aunque sea una vez, tus propias conversaciones también acceden solo a su proyecto. Una conversación sin proyecto no accede allí a minddy. Mientras no compartas el ordenador, el agente también accede a los servicios que conectaste en [MCP para Numo](/docs/numo#numo-mcp-connections), sin que sus credenciales estén en él.
- **Repositorios.** El runner clona un repositorio con el acceso a git del propio ordenador, en la carpeta `minddy` de la carpeta personal de la cuenta. minddy muestra los nombres y las rutas de las carpetas de ese ordenador, nunca sus archivos. Una conversación [sin carpeta](/docs/code-agent#code-agent-without-folder) trabaja en una carpeta vacía que el runner guarda con sus propios datos.

## Preparar un servidor alquilado {#runner-vps}

Estos pasos usan Ubuntu o Debian, que ofrecen la mayoría de los proveedores. Sirve cualquier Linux con systemd; usa sus propios comandos de paquetes y de cortafuegos.

1. Crea el servidor con una clave SSH, no con una contraseña, e inicia sesión con la cuenta de administrador que te da el proveedor.
2. Instala las actualizaciones y después activa las actualizaciones de seguridad automáticas:

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Bloquea todas las conexiones entrantes salvo SSH. Si tu proveedor tiene un cortafuegos en su consola, puedes poner allí la misma regla.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Comprueba que `/etc/ssh/sshd_config` y los archivos de `/etc/ssh/sshd_config.d/` contienen `PasswordAuthentication no` y después ejecuta `sudo systemctl restart ssh`. Mantén abierta tu sesión actual hasta que hayas vuelto a iniciar sesión con tu clave.
5. Crea la cuenta que usará el runner, sin permisos de administrador, deja que inicie sesión con tu clave SSH y que sus servicios arranquen cuando arranca el servidor:

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Cierra la sesión y vuelve a iniciarla directamente con esa cuenta: `ssh agent@your-server`. Ejecuta allí los pasos siguientes, no mediante `sudo` ni `su`, para que el servicio del runner se instale para esta cuenta.
7. Instala el [agente](/docs/code-agent#code-agent-supported) que quieras usar, por ejemplo Claude Code o Codex, según sus propias instrucciones, sin `sudo`.
8. En minddy, abre **Ajustes de la cuenta → Código → Ordenadores → Añadir un ordenador**, elige el icono **Servidor** y **Linux** en **Sistema**, y pega el comando en el terminal del servidor. El instalador indica **The runner starts when the computer starts, before anyone logs in.**
9. Inicia sesión en la CLI con el comando que muestra la ventana, como `codex login --device-auth`. El inicio de sesión te da un enlace o un código para terminarlo en un navegador de tu propio dispositivo.
10. Da a la cuenta acceso a tus repositorios: consulta [Limitar a qué puede acceder el agente](#runner-limit-access).

Si el instalador indica que el runner arranca cuando la cuenta inicia sesión, es que te saltaste el `loginctl enable-linger` del paso 5: ejecútalo desde la cuenta de administrador.

## Preparar un ordenador en casa {#runner-home}

El runner solo hace conexiones salientes, así que no tienes que cambiar nada en el router. Usa un ordenador que permanezca encendido, como un Mac mini, un PC de sobremesa o una Raspberry Pi con un sistema de 64 bits; la instalación rechaza los sistemas de 32 bits.

1. Crea una cuenta de usuario para el runner, sin permisos de administrador: un usuario estándar en macOS o Windows, una cuenta fuera del grupo `sudo` en Linux.
2. Activa el cifrado del disco, para que un ordenador robado no revele ni el token del runner ni el código: FileVault en un Mac, BitLocker o Cifrado de dispositivo en Windows, el cifrado de disco que se ofrece durante la instalación en Linux.
3. Configura el ordenador para que no entre en reposo por sí solo.
4. Inicia sesión con la cuenta del runner, instala el [agente](/docs/code-agent#code-agent-supported) que quieras usar y después añade el ordenador desde **Ajustes de la cuenta → Código → Ordenadores → Añadir un ordenador**, como en [Ejecutar el agente en otro ordenador](/docs/code-agent#code-agent-runner).

Cuándo arranca el runner depende del sistema:

- **Mac.** El runner arranca cuando su cuenta inicia sesión, ya que Claude Code guarda su inicio de sesión en el llavero de esa cuenta. Activa el inicio de sesión automático para esa cuenta en **Ajustes del Sistema → Usuarios y grupos**. Con FileVault activado, el inicio de sesión automático no está disponible: tras un reinicio, el Mac espera la contraseña del disco, después inicia sesión con la cuenta y arranca el runner. Si lo instalas por SSH, sin nadie con la sesión iniciada en la pantalla del Mac, el runner arranca en el siguiente inicio de sesión.
- **Windows.** El instalador pide una vez la aprobación de un administrador, para que el runner arranque con Windows, antes de que nadie inicie sesión. Sin ella, el runner arranca cuando su cuenta inicia sesión.
- **Linux.** Igual que en un servidor: ejecuta `sudo loginctl enable-linger` seguido del nombre de la cuenta desde una cuenta de administrador.

Para administrar el ordenador desde fuera de casa, usa una VPN en lugar de redirigir un puerto en el router.

## Limitar a qué puede acceder el agente {#runner-limit-access}

- **Acceso a git.** Da a la cuenta del runner acceso a los repositorios en los que trabaja, y a nada más. En GitHub, una deploy key con permiso de escritura abre un solo repositorio; para varios, usa un token de acceso personal de grano fino limitado a esos repositorios, guardado con `gh auth login` y usado por git tras `gh auth setup-git`. En GitLab, una deploy key de proyecto o un token de acceso de proyecto hacen lo mismo. Protege tu rama principal en la forja, para que el trabajo del agente llegue a ella mediante una pull request que tú revisas.
- **Nada más en la cuenta.** No guardes en ella credenciales de proveedores de nube, claves SSH de producción, gestores de contraseñas ni sesiones del navegador. Un servidor MCP o un conector configurado en una CLI de ese ordenador está disponible para el agente en tus conversaciones allí.
- **Cuentas de las CLI.** Las conversaciones usan la suscripción o la clave de API con la que cada CLI tiene la sesión iniciada en ese ordenador, también las de los miembros con los que lo compartes. Una [cuenta añadida](/docs/code-agent#code-agent-accounts) a Claude Code o Codex en él sigue siendo tuya: minddy solo ofrece a los miembros la cuenta principal de la CLI. Comprueba que las condiciones de cada proveedor te permiten compartir una suscripción.
- **Uso compartido.** Comparte el ordenador solo con personas a las que dejarías su teclado: consulta [Compartir un ordenador con el equipo de un proyecto](/docs/code-agent#code-agent-share). Los miembros pueden usar en él Claude Code y Codex. Google Antigravity, GitHub Copilot, Kimi Code y los agentes que hayas añadido solo están disponibles para ellos cuando los [compartes desde la terminal](#runner-maintenance), y OpenCode nunca.
- **Ajustes de agente en los repositorios.** Los hooks, plugins, skills, servidores MCP y permisos guardados en un repositorio se cargan desde la primera conversación. Cada rama trae los suyos, y pueden ejecutar comandos en el ordenador sin que el agente pregunte y sin nadie delante de la pantalla. Vincula solo repositorios cuyos colaboradores conozcas y no inicies una conversación sobre la pull request de un desconocido. En un ordenador que compartes, esto se aplica a las conversaciones de todos los miembros. Para cargarlos, el runner registra el repositorio como de confianza en los ajustes de Claude Code y hace que Codex ejecute sus hooks sin revisión previa. Las reglas que fija el administrador del ordenador, como el archivo `managed-settings.json` de Claude Code, siguen aplicándose. GitHub Copilot solo carga los servidores MCP, hooks y skills de un repositorio cuando has marcado su carpeta como de confianza en el propio Copilot: el runner no puede hacerlo por ti.
- **Un clon existente.** Para usar un clon que ya está en el ordenador en lugar de dejar que el runner clone, ejecuta `minddy-runner repo add` seguido de su carpeta.

## Mantener el runner al día {#runner-maintenance}

**Ajustes de la cuenta → Código → Ordenadores** muestra **Actualización disponible** cuando el runner es más antiguo que minddy; **Actualizar** instala la nueva versión en cuanto no haya ninguna conversación en ejecución. Mantén también el sistema actualizado, con actualizaciones de seguridad automáticas en un servidor.

El instalador coloca `minddy-runner` en `~/.local/share/minddy-runner/bin` (`%LOCALAPPDATA%\minddy-runner` en Windows), fuera del `PATH`: añade esa carpeta al `PATH` de la cuenta o escribe la ruta completa. En ese ordenador:

- `minddy-runner status` muestra el emparejamiento, las CLI que encuentra, si su servicio está instalado y si minddy acepta el ordenador.
- `minddy-runner update` instala a mano la última versión.
- `minddy-runner account add claude "Trabajo"` añade [otra cuenta](/docs/code-agent#code-agent-accounts) a Claude Code, llamada Trabajo, e inicia su sesión desde este terminal; pon `codex` para Codex. `minddy-runner account list` muestra las cuentas añadidas, `account login` vuelve a iniciar la sesión de una y `account remove` la cierra y la elimina.
- `minddy-runner agent add "Qwen" qwen --acp` añade [otro agente](/docs/code-agent#code-agent-added), llamado aquí Qwen: primero el nombre, luego su comando y sus argumentos. `minddy-runner agent list` muestra los agentes añadidos con sus comandos, y `agent remove` elimina uno por su nombre.
- `minddy-runner agent share` seguido de `antigravity`, `copilot`, `kimi` o el nombre de un agente que hayas añadido permite que lo usen los miembros con los que compartes el ordenador, con la cuenta que tiene en él. Un agente que hayas añadido conserva también sus servidores MCP. `agent unshare` vuelve a reservarlo para ti; las conversaciones que ya están en curso con él continúan hasta que se detienen.
- El registro del runner es `runner.log`, junto a su token. No contiene el contenido de ninguna conversación. En Linux, `systemctl --user status minddy-runner` muestra si el servicio está en ejecución.

## Quitar un runner {#runner-remove}

1. En **Ajustes de la cuenta → Código → Ordenadores**, abre el menú del ordenador y quítalo. Su token y las conexiones de sus CLI con minddy dejan de funcionar al instante; las conversaciones que ejecutó siguen siendo legibles.
2. En el ordenador, `minddy-runner logout` elimina el servicio y el token. Si te saltaste el primer paso, también quita el ordenador de minddy.
3. Revoca el acceso a git que le diste (deploy key o token) y cierra la sesión de las CLI; después elimina la carpeta `minddy` de la cuenta, o el servidor entero.
