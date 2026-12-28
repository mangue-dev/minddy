---
{
  "id": "install-locally",
  "locale": "es",
  "title": "Instancias locales",
  "shareHighlights": [
    {
      "text": "locales",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Instala una instancia local privada que la aplicación de escritorio ejecuta en Docker, actualiza y respalda, o abre un clon que preparaste.",
  "topic": "Administrar una instancia",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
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
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts",
      "lib/desktop/local-instance.ts",
      "lib/desktop/local-docker.ts",
      "desktop/src/local-runtime.ts",
      "desktop/src/local-backend.ts",
      "desktop/src/local-instance-store.ts",
      "scripts/desktop-self-host-kit.mjs",
      "scripts/local-instance.mjs",
      "lib/mcp-agents.ts",
      "components/settings/mcp-connect-panel.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "lib/managed-services.ts",
      "lib/instance-variables.ts",
      "app/api/account/mfa/route.ts",
      "components/settings/account-security-section.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/auth/desktop-local-sign-in.tsx",
      "lib/desktop/local-sign-out.ts",
      "app/api/auth/signup/route.ts",
      "components/desktop/install-progress.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/desktop/recovery-copy.ts",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: translated from English revision 36; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 35; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/es.json); agent:claude-code (MIN-1178 lot: translated from English revision 32; see the English fact for sources); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-858 second-instance passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1162 passages on the loopback ports and View log, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1174 loopback sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1166 invitations passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1164 two-factor sentence translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
  ],
  "aliases": [],
  "tags": [
    "Ejecutar una instancia local desde la aplicación de escritorio"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/es/install-locally-flow.svg",
      "alt": "Diagrama: La app instala y actualiza minddy. Aplicación loopback: puerto 6463. Supabase mínimo y datos duraderos. Salir detiene la aplicación y el backend.",
      "caption": "La aplicación de escritorio instala, inicia, actualiza y detiene la instancia local; sus datos se quedan en volúmenes de Docker.",
      "revision": 39,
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
            "title": "La app instala y actualiza minddy"
          },
          {
            "title": "Aplicación loopback: puerto 6463"
          },
          {
            "title": "Supabase mínimo y datos duraderos"
          },
          {
            "title": "Salir detiene aplicación y backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/es/install-locally-wizard.webp",
      "alt": "Asistente público de instalación con el perfil de este ordenador seleccionado.",
      "caption": "Elige la instalación personal cuando la aplicación de escritorio deba gestionar los servicios locales.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        660
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## Instalar minddy en este equipo {#install-locally}

Una instancia local ejecuta minddy en Docker en un solo equipo, con su propia base de datos, para evaluarlo o para uso personal. Sus datos se quedan en ese equipo. La aplicación de escritorio la instala, la inicia y la detiene, la actualiza y hace sus copias de seguridad: no instalas ninguna herramienta a mano ni escribes ningún comando de Docker. Necesita Docker y Supabase CLI, que la aplicación instala o actualiza si faltan o son demasiado antiguos. Reserva al menos 4 GB de RAM libre, dos núcleos de CPU y 10 GB libres en SSD; se recomiendan 8 GB, cuatro núcleos y 20 GB. Instala primero la aplicación de escritorio firmada desde la página de descargas. Windows usa Microsoft Store; macOS y Linux usan sus descargas de plataforma.

1. Abre la aplicación de escritorio. Se inicia en minddy Cloud: el primer inicio abre su pantalla **Inicia sesión o regístrate**. Haz clic en **Autoalojar minddy**, en la parte inferior de esa pantalla. Cuando ya hayas iniciado sesión, abre la misma pantalla con **Connect to a Server…** en el menú nativo minddy (el menú nativo está en inglés; en Windows y Linux, pulsa Alt para mostrar la barra de menús) o desde **Ajustes de cuenta** → **Preferencias** → **Aplicación de escritorio** → **Servidor conectado** → **Cambiar…**.
2. En **Autoalojar minddy**, elige **Instalar en este equipo**.
3. En **Requisitos**, la aplicación comprueba Supabase CLI y Docker. Una herramienta que falta muestra **No encontrado, se instalará**. Una Supabase CLI distinta de la versión 2.115.0 muestra **Se encontró la versión …, se actualizará**. Un Docker Engine anterior a la 27.0.0 muestra **Se encontró la versión …, se necesita 27.0.0 o posterior**, y la nota bajo la lista dice que la actualización reinicia Docker, lo que detiene tus otros contenedores hasta que vuelva; **Instalar** lo actualiza entonces. Un Docker instalado pero detenido muestra **Instalado pero detenido, se iniciará**, y uno que aún se está iniciando muestra **Instalado pero aún no responde, minddy lo esperará**. Un Docker ya instalado nunca se vuelve a instalar. En Linux, un Docker que tu cuenta aún no puede usar muestra **Tu cuenta aún no puede usarlo, se le dará acceso**. No necesitas instalar nada antes: **Instalar** se encarga. **Comprobar de nuevo** repite la comprobación. Cuando hay que instalar o actualizar Docker, **Lo que te pedirá tu equipo**, bajo la lista, anuncia las ventanas que esperarán tu respuesta.
4. Haz clic en **Instalar**. No hay carpeta que elegir ni correo que dar: una nota explica que minddy crea tu cuenta en este equipo e inicia tu sesión por sí solo.
5. Mantén la ventana abierta durante las cuatro fases. La fase en curso muestra sus pasos. **Preparar Docker** descarga, instala, actualiza o inicia Docker, según lo que necesite este equipo, y se marca enseguida cuando Docker está listo. **Descargar minddy**, seguido del número de versión, descarga la imagen del servidor de minddy de la versión con la que se compiló la aplicación. La aplicación conoce esa imagen por su digest, así que Docker no acepta ninguna otra. **Preparar la base de datos** instala Supabase CLI si falta, descarga la base de datos, convierte tu cuenta local en administradora de la instancia, inicia Supabase en Docker y aplica las migraciones y la configuración de Storage de la versión. **Abrir minddy** inicia el servidor y su planificador, espera a que el servidor responda y crea tu cuenta en la instancia. Un paso en curso muestra el tiempo transcurrido, y una descarga, cuánto ha llegado. Tras un minuto sin novedades, el paso indica que sigue en curso. **Te toca a ti** significa que una ventana del sistema espera tu respuesta; si no la ves, búscala detrás de tus otras ventanas. La primera instalación puede tardar varios minutos mientras Docker descarga las imágenes.
6. Cuando minddy está en marcha, la aplicación lo abre con tu cuenta local ya conectada.

La instancia vive en la carpeta `instances/default` de la carpeta de datos de usuario de la aplicación: sus ajustes (`.env.local`), su configuración de Supabase, sus registros y sus copias de seguridad. Su base de datos y sus archivos están en volúmenes de Docker con el nombre del proyecto de Supabase propio de la instancia (`minddy_desktop_` seguido de ocho caracteres), así que un proyecto de Supabase que desarrolles en el mismo equipo nunca se toca. El servidor responde en el puerto 6463. Supabase usa los puertos 54321 y 54322, o el siguiente par libre (54421 y 54422, y así sucesivamente) si otro programa los ocupa; la aplicación anota los puertos elegidos y los conserva. Las claves que abren los datos, como la clave raíz de cifrado, también se guardan cifradas en el llavero del sistema, así que una reinstalación las encuentra de nuevo.

La cuenta local es una cuenta normal, con el nombre de tu cuenta de usuario del equipo y la dirección `owner@local.minddy.app`. Administra la instancia, y los ajustes y la propiedad de los proyectos funcionan como siempre. La aplicación genera su contraseña y la guarda cifrada en el llavero del sistema: nunca la escribes, y la página solo recibe una sesión. Cada vez que la ventana muestra esta instancia, la aplicación inicia la sesión de la cuenta por sí sola tras una breve pantalla **Abriendo tu minddy…**. Si vuelves a instalar después de una desinstalación que conservó los datos, la aplicación retoma esos datos, encuentra la misma cuenta y le asigna una contraseña nueva. Esto solo se aplica a una instancia instalada por la aplicación: una carpeta abierta con **Usar una instalación existente** › **En este equipo** conserva sus propias cuentas y el inicio de sesión habitual, y los servidores remotos siempre usan el inicio de sesión habitual. La aplicación también escribe `MINDDY_CONFIG_OVERRIDES=1` en el archivo `.env.local` de la instancia, así que la pestaña **Variables** del panel de administración edita las variables de la instancia; consulta [editar las variables de la instancia](/docs/instance-administration#instance-variables).

La aplicación también escribe ahí `MINDDY_LOCAL_OWNER_ADMIN=1`, así que la cuenta local abre el panel de administración sin autenticación de dos factores. La sección Seguridad no ofrece la autenticación de dos factores en esta instancia. Consulta [la consola de administración](/docs/instance-administration#instance-administration). Para iniciar sesión en esta instancia desde un navegador del mismo equipo, da una contraseña a la cuenta con **Definir mi contraseña** en tus ajustes de seguridad; la aplicación inicia sesión después con esa contraseña.

**Cerrar sesión** deja esta instancia en **Has cerrado sesión**, y la aplicación ya no inicia sesión por sí sola hasta que haces clic en **Iniciar sesión como** seguido de tu nombre, o hasta que vuelves a abrir la aplicación. No se pide ninguna dirección ni contraseña, y los registros están cerrados: la instancia tiene una sola cuenta, la tuya. **Cambiar de servidor** abre **Autoalojar minddy**, donde la tarjeta **minddy Cloud** vuelve a Cloud; desde Cloud, **Abrir minddy en local** en **Autoalojar minddy** inicia de nuevo esta instancia e inicia tu sesión. Si la aplicación no responde en 30 segundos, **minddy no pudo iniciar tu sesión** ofrece **Reintentar** y **Ver registro**, que abre la carpeta de registros de la instancia. También puedes pasar a Cloud con **Usar minddy Cloud**, en **Ajustes de cuenta** → **Preferencias** → **Aplicación de escritorio**.

Supabase CLI se instala sin derechos de administrador en una carpeta `toolchain` dentro de la carpeta de datos de usuario de la aplicación. Procede de la publicación de GitHub de la propia Supabase CLI, comprobada con el digest SHA-256 que lleva la aplicación, y no sustituye a una Supabase CLI que ya esté en el sistema: la aplicación la pone primero en `PATH` solo para sus propios procesos.

Docker pasa por la confirmación de tu sistema. En macOS y Windows, la aplicación descarga Docker Desktop, comprueba que lo firmó Docker Inc, lo instala y lo inicia en segundo plano. Instalar Docker Desktop acepta el Docker Subscription Service Agreement, como dice la nota de los requisitos, así que Docker Desktop no vuelve a pedirlo. Aun así, puede hacer sus propias preguntas la primera vez que se inicia. macOS pide una contraseña de administrador en una ventana que dice «minddy necesita tu contraseña para instalar Docker.»; Windows la pide a través del Control de cuentas de usuario. Un Docker Desktop demasiado antiguo se actualiza de la misma forma: se detiene, se reemplaza y vuelve a iniciarse. En Linux, una sola solicitud de contraseña del sistema instala o actualiza Docker Engine con el script oficial `get.docker.com` de Docker, inicia el servicio Docker y te añade al grupo `docker`. Cierra la sesión y vuelve a iniciarla para que tu cuenta pueda usar Docker, y luego haz clic en **Reintentar**. Si Docker Desktop para Linux está instalado, la aplicación lo inicia sin esa solicitud.

Cada vez que la aplicación necesita Docker y lo encuentra detenido, lo inicia en segundo plano y lo espera. A un Docker que ya se está iniciando solo lo espera. Docker Desktop no abre su panel: la aplicación desactiva su ajuste para abrir el panel al iniciarse, salvo que lo hayas cambiado tú, y nunca abre Docker Desktop una segunda vez mientras está en marcha. El registro de ejecución de la aplicación, incluido en **Export Diagnostic…**, anota lo que respondió Docker y lo que hizo la aplicación. Salir de la aplicación detiene minddy y su pila de Supabase, pero deja Docker en marcha para tus otros programas. Mientras la aplicación está abierta, Docker reinicia por sí solo los contenedores de minddy tras un fallo o tras reiniciarse Docker.

Como una instalación manual, la nueva instancia cifra el contenido del espacio de trabajo de forma predeterminada. Consulta el [cifrado del espacio de trabajo](/es/documentacion/workspace-encryption#workspace-encryption).

La nueva instancia no tiene IA compartida. Añade tu propia clave de proveedor en **Ajustes de la cuenta** → **IA**, o añade un proveedor en **Proveedores**, en la pestaña **IA** del panel de administración, para compartirlo con todas las cuentas de esta instancia ([compartir una IA de la instancia](/docs/instance-configuration#instance-ai)). Después de tu perfil, los primeros pasos se abren en **Configura tu instancia**, donde **Configurar** junto a la IA añade ese proveedor sin salir de ellos ([configurar la instancia desde los primeros pasos](/es/documentacion/instance-administration#instance-setup)).

![Diagrama: La app instala y actualiza minddy. Aplicación loopback: puerto 6463. Supabase mínimo y datos duraderos. Salir detiene la aplicación y el backend.](/documentation/es/install-locally-flow.svg)

## Actualizaciones de una instancia local {#local-updates}

Cada versión de la aplicación de escritorio lleva la versión de minddy que instala. Cuando una instancia usa una versión anterior a la que lleva la aplicación, esta te pregunta antes de iniciarla, en una pantalla que indica las dos versiones:

- **Actualizar** instala la nueva versión y luego abre tu instancia.
- **Más tarde** inicia la instancia con su versión actual. La aplicación vuelve a preguntar la próxima vez que la abras.
- **Omitir esta versión** también inicia la instancia con su versión actual. La aplicación vuelve a preguntar cuando lleve una versión más reciente.

Una instancia que mantienes en su versión funciona como antes. Para actualizarla después, elige **Local Instance** › **Update to minddy**, seguido del número de versión, en el menú nativo minddy.

La actualización se ejecuta tras una pantalla **Actualizando tu instancia** con sus pasos:

1. **Hacer una copia de seguridad de tus datos** escribe un archivo de copia de la base de datos y de los archivos en la carpeta `backups` de la instancia. Si la copia falla, no pasa nada más: la instancia sigue con la versión anterior.
2. **Descargar minddy**, seguido del nuevo número de versión, descarga la nueva imagen del servidor.
3. **Actualizar la base de datos** aplica las migraciones de la nueva versión. La versión principal de PostgreSQL de una instancia existente nunca cambia con una actualización.
4. **Iniciar minddy** inicia el nuevo servidor, y **Comprobar que minddy responde** espera su comprobación de estado.

Si la nueva versión no responde, la aplicación vuelve a iniciar la anterior y te lo dice: tus datos se copiaron antes de la actualización, y las migraciones siguen siendo compatibles con la versión anterior. La aplicación vuelve a preguntarte en su siguiente inicio.

Una instancia que una versión anterior de la aplicación instaló en una carpeta de tu elección se retoma en su primer inicio con esta versión: la aplicación copia sus ajustes a `instances/default` y conserva su proyecto de Supabase, sus puertos y sus claves, así que sus datos se quedan donde están. Ese primer inicio pasa por los pasos de actualización de arriba, copia de seguridad incluida, sin preguntar: la aplicación no tiene una imagen de la versión anterior con la que seguir. La carpeta queda como estaba; cuando la instancia esté en marcha, puedes borrarla.

Mientras la instancia está en marcha, la aplicación comprueba cada minuto que minddy responde. Tras dos comprobaciones sin respuesta, reinicia el servidor, esperando un poco más antes de cada intento, hasta cinco veces seguidas. Después, deja la instancia como está hasta que la reinicies.

## El menú Local Instance {#local-instance-menu}

Mientras la aplicación de escritorio muestra una instancia que instaló, el menú nativo minddy tiene el submenú **Local Instance**. Sus etiquetas están en inglés.

- **Update to minddy**, seguido de un número de versión, aparece mientras hay una actualización de la instancia pendiente. Tras una confirmación, inicia la [actualización](#local-updates).
- **Restart** detiene la instancia y la vuelve a iniciar.
- **Back Up Now** escribe un archivo de copia de seguridad en la carpeta `backups` de la instancia, con el mismo formato que las copias de una instalación en servidor; consulta [copias de seguridad y restauración](/docs/backups-and-restoration#minddyctl). **Show Backups** abre esa carpeta.
- **Restore a Backup…** sustituye los datos de la instancia por un archivo, tras una confirmación. Un archivo de otra instalación de minddy pide también el archivo de frase de contraseña de ese servidor, `backup.passphrase`. Los datos actuales no se borran: se quedan en sus volúmenes de Docker junto a los restaurados. Si la restauración falla, la instancia vuelve a iniciarse con sus datos actuales. Cuando hay una actualización de la instancia pendiente, restaurar una copia también la instala, y la confirmación lo indica.
- **Export Diagnostic…** guarda un archivo de texto con el estado de la instancia, la versión de Docker, sus contenedores y sus registros recientes, sin claves ni contraseñas. Adjúntalo cuando informes de un problema.
- **Uninstall…** detiene la instancia y elimina sus contenedores y las imágenes descargadas. **Eliminar y conservar mis datos** conserva la base de datos, los archivos y las claves, para que una instalación posterior los retome. **Eliminar todo** elimina además la base de datos, los archivos y las copias de seguridad de este equipo, y no se puede deshacer. En ambos casos, Docker y Supabase CLI siguen instalados. También puedes empezar por **Eliminar la instancia local**, en **Ajustes de cuenta** → **Preferencias** → **Aplicación de escritorio** o bajo las opciones de **Autoalojar minddy**. Si Docker no puede eliminarlo todo, la aplicación lo indica y conserva la instancia, para que puedas volver a intentarlo.

## Usar un clon preparado {#launch}

Prepara el clon tú mismo si quieres elegir la versión o revisar el repositorio antes de ejecutarlo. Usa un clon dedicado y selecciona en él la versión que deseas evaluar antes de instalar las dependencias.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

Las nuevas instalaciones locales cifran el contenido del espacio de trabajo de forma predeterminada. Para registrar una elección explícita, ejecuta `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (o `--encryption disabled`) en el clon antes de abrirlo en la aplicación; los inicios posteriores conservan la elección guardada.

Abre el paso **Autoalojar minddy** como en el primer paso anterior, elige **Usar una instalación existente**, luego **En este equipo**, y selecciona la raíz del clon. La aplicación ejecuta `self-host:local --no-open`, prepara un Supabase mínimo, aplica las migraciones y la configuración de Storage, compila cuando hace falta y espera a que `/api/health` responda antes de abrir el registro. Solo escucha en loopback, en el puerto 6463, recuerda la carpeta y controla tanto el inicio como la parada. La guía pública de instalación describe la misma instalación personal.

En cada inicio, si el Supabase local sigue en marcha con la autenticación de dos factores desactivada mientras la configuración del clon la activa, como tras actualizar desde una versión antigua, minddy reinicia Supabase una vez para aplicar el ajuste. Tus datos se conservan.

Cada instalación tiene sus propias claves de Supabase. El primer inicio genera un secreto JWT, las claves `anon` y `service_role` firmadas con él y las claves `sb_publishable_` y `sb_secret_`, y las escribe en el `.env.local` del clon, de donde las lee la CLI de Supabase. Supabase se ejecuta en la red de Docker `minddy_local`, y sus puertos se publican solo en `127.0.0.1`: la API en el puerto 54321 y PostgreSQL en el puerto 54322 responden a este equipo, no a tu red. Docker Desktop ignora el ajuste de loopback de la propia red, así que minddy da esa dirección a cada puerto cuando la CLI de Supabase crea los contenedores. Si Docker publica igualmente un puerto más allá de este equipo, minddy detiene Supabase y explica por qué en lugar de dejar la base de datos en tu red. La base de datos conserva la contraseña de la CLI de Supabase, `postgres`, que la CLI no permite cambiar, así que los programas de este equipo pueden seguir accediendo a ella. Una instancia iniciada por una versión anterior usaba las claves públicas de la CLI de Supabase, en todas las interfaces de red. El primer inicio con esta versión le da sus propias claves y reinicia Supabase una vez; tus datos se conservan. En una instancia que instaló, la aplicación de escritorio lo hace en su siguiente inicio aunque el clon sea más antiguo, y muestra una notificación. Las cuentas con sesión en la instancia deben volver a iniciar sesión, salvo la cuenta propia de la aplicación, que lo hace sola.

![Asistente público de instalación con el perfil de este ordenador seleccionado.](/documentation/es/install-locally-wizard.webp)

## Ejecutar una segunda instancia junto a la primera {#second-instance}

Para probar una versión o una rama sin tocar la instancia que usas a diario, inicia una segunda desde un clon que hayas preparado y dale un nombre:

```bash
pnpm self-host:local -- --instance test
```

Tiene su propio proyecto de Supabase (`minddy-test`), con sus propias cuentas y datos, y sus propios puertos, elegidos en su primer inicio y conservados después. La terminal muestra su dirección, por ejemplo `http://localhost:6481`; `--port` la cambia. Su configuración y su `.env.local` se guardan en la carpeta `.minddy/instances/test/` del clon; el `supabase/config.toml` y el `.env.local` del clon no cambian. La instancia que ejecuta la aplicación de escritorio sigue funcionando a su lado.

Ctrl+C detiene la instancia y su Supabase; los datos se conservan para el siguiente inicio. Si la iniciaste con `--keep-backend`, `pnpm self-host:local -- --instance test --stop` detiene su Supabase. Para eliminar la instancia con sus cuentas, sus datos y su carpeta, ejecuta `pnpm self-host:local -- --instance test --destroy` y escribe su nombre para confirmar.

## Tareas programadas de una instancia local {#scheduled-work}

Una instancia local solo ejecuta sus tareas programadas mientras minddy está en marcha en este ordenador: rutinas, el trabajo de Numo en segundo plano, la reescritura de páginas, Smart Fill, la asignación automática, el índice de búsqueda y la limpieza de archivos huérfanos. Cuando el ordenador está en reposo o apagado, o cuando cierras la app de escritorio, no se ejecuta nada. Cuando minddy vuelve a arrancar, cada tarea que se saltó su hora se ejecuta una vez: la limpieza nocturna perdida con el ordenador apagado se ejecuta al arrancar, y una rutina perdida a las 9:00 se ejecuta enseguida, marcada como tardía en sus ejecuciones. Las ocurrencias perdidas nunca se repiten una a una. En una instancia que instaló la aplicación, un contenedor de planificación se inicia y se detiene con el servidor; `pnpm self-host:local` hace lo mismo con un clon. Ambos usan el `CRON_SECRET` escrito en `.env.local`. **Tareas programadas**, en la pestaña **Instancia** de la consola de administración, muestra la última y la próxima ejecución de cada tarea. Para rutinas que deben ejecutarse a una hora fija, usa una instancia en un servidor que siga encendido.

## Disponibilidad de MCP y acceso a la red {#mcp-network-access}

MCP está incluido en minddy autoalojado y se inicia con la aplicación. Funciona directamente en `/api/mcp`, en el origen de la instancia configurado con `MINDDY_PUBLIC_APP_URL`. Incluye el descubrimiento OAuth y el registro dinámico de clientes: no necesitas un servidor MCP separado, una aplicación OAuth dedicada ni un proxy de minddy Cloud. Conecta tu cliente MCP al endpoint de tu instancia, inicia sesión y concede acceso mediante el consentimiento en el navegador.

La disponibilidad del servicio no garantiza que sea accesible por la red. Tanto el cliente MCP como el navegador de autorización deben poder acceder a las URL MCP y OAuth anunciadas. Si defines explícitamente `OAUTH_ISSUER`, ese origen también debe ser accesible. El cliente debe admitir la conexión, el flujo OAuth y la ruta de red elegida; algunos clientes exigen HTTPS incluso en redes privadas.

Este perfil gestionado por la aplicación de escritorio solo escucha en la interfaz de bucle local. Los clientes que se ejecutan en el mismo ordenador, como Claude Code, Codex o Cursor, se conectan a `http://localhost:6463/api/mcp`, escrito exactamente así: el inicio de sesión nombra `localhost` y rechaza `127.0.0.1`. Claude Desktop se conecta a través del puente local que configura el asistente de conexión. Otro ordenador, un agente alojado en la nube y los conectores web como claude.ai o ChatGPT no pueden llegar a este perfil. Para acceder por LAN/VPN, utiliza una instalación de servidor con un origen configurado accesible, como `http://192.168.1.50`, y permite el acceso al puerto de la aplicación mediante la dirección de escucha, el cortafuegos y el enrutamiento. Fuera de esa red, el cliente necesita un origen HTTPS accesible como `https://tickets.example.com`, u otra ruta de red compatible. La instalación local no permite automáticamente el acceso desde Internet.

[Consulta la guía de acceso a la red de MCP antes de conectar un cliente remoto](/docs/minddy-mcp#network-access).

## Lo que una instancia local no puede recibir {#inbound-reachability}

Una instancia local solo responde en este ordenador, en `http://localhost:6463`. Todo lo que tiene que llegar a minddy desde otro lugar se queda ahí:

- **Las integraciones.** El código que se ejecuta en este ordenador, como tu aplicación en desarrollo, puede llamar a la API de integración. Una aplicación desplegada, un navegador en otro dispositivo o un servicio en línea no pueden. El asistente **Nueva integración** lo indica en su primer paso, y las notas de uso de la clave y el prompt generado se lo dicen a tu agente de código.
- **Las invitaciones.** Nadie más puede abrir la instancia, así que minddy no ofrece invitar a nadie ni unirse a un proyecto. Los primeros pasos no tienen el paso **Invitar a alguien**, el asistente de proyecto no muestra **Quiero unirme a un proyecto** y ninguna pantalla muestra **Compartir**.
- **El tablero de colaboración y los enlaces compartidos.** Un enlace a una página, base de datos o vista solo se abriría en este ordenador, así que minddy no ofrece crear ninguno nuevo ni activar un tablero de colaboración. Lo que ya estaba compartido sigue en la lista de **Ajustes del proyecto** → **Compartir**, donde puedes abrirlo o desactivarlo. Esa pestaña desaparece cuando ya no hay nada compartido. Un enlace para restablecer la contraseña también se abre solo en este ordenador.

Lo que sale de la instancia sigue funcionando: los webhooks salientes hacia una dirección que expone tu aplicación y las conexiones de Numo con servicios en línea.

Para recibir integraciones o abrir el tablero desde otros dispositivos, instala minddy en un servidor y define en `MINDDY_PUBLIC_APP_URL` una dirección a la que puedan llegar. Con una dirección de red privada o VPN como `http://192.168.1.50`, minddy indica que solo los dispositivos conectados a ella pueden abrir sus enlaces. Detrás de una dirección HTTPS pública, como un proxy inverso delante del servidor, estas notas desaparecen. La aplicación de escritorio no abre ningún túnel hacia una instancia local.

## Recuperarse de un fallo {#recover}

La pantalla de elección de servidor está integrada en la app de escritorio: se abre sin conexión a Internet, así que siempre puedes elegir o cambiar una instancia local sin conexión.

Si falla un paso de la instalación, la pantalla de instalación lo marca y explica la causa en palabras sencillas cuando la reconoce: Docker detenido, disco lleno, WSL 2 ausente en Windows, un puerto que usa otro programa, una cuenta sin permiso para usar Docker en Linux, un Docker demasiado antiguo o una imagen que no se pudo descargar. Si no, indica que minddy no pudo iniciarse, y **Ver registro** abre los detalles. Si cancelas o rechazas una ventana del sistema, la pantalla muestra **Instalación sin terminar** y no se pierde nada: **Reintentar** vuelve a preguntar. Un paso de herramienta fallido ofrece además **Instalar manualmente**, que abre la página de descarga de esa herramienta. Corrige la causa, por ejemplo aceptando las solicitudes de Docker Desktop o liberando espacio en disco, y haz clic en **Reintentar**. La instalación continúa: las herramientas ya instaladas y las imágenes ya descargadas no se vuelven a obtener. **Volver** regresa a los requisitos. **Cancelar**, bajo los pasos, detiene una instalación en curso, igual que salir de esta pantalla; cerrar la ventana solo la oculta.

Si la instancia no se inicia, la aplicación muestra **minddy no pudo iniciarse** con la causa y, cuando lo tiene, el botón que la corrige, como **Iniciar Docker**, o **Reintentar**. Bajo un paso de instalación fallido y en esta pantalla, **Ver registro** abre la carpeta de registros de la instancia, con lo que imprimió cada comando. **Otras opciones** lleva a la elección de servidor, por ejemplo para usar minddy Cloud mientras tanto. Para informar del problema, elige **Local Instance** › **Export Diagnostic…** y adjunta el archivo.

Cerrar una ventana deja la aplicación de escritorio en marcha; usa el comando Salir de la aplicación para detenerla junto con la instancia local. La ventana muestra entonces **Cerrando minddy** y se cierra sola cuando la instancia se ha detenido. Para un clon que preparaste, `pnpm self-host:local` es una alternativa de diagnóstico desde el terminal. Detenlo con Ctrl+C antes de devolver el control a la aplicación, que no asume procesos ajenos. Salir de la aplicación normalmente también detiene Supabase. La opción `--keep-backend` modifica ese comportamiento de forma explícita. No utilices `supabase db reset --local` como método de recuperación: destruye los datos de evaluación. Comprueba la creación de una cuenta, un proyecto, una incidencia y un archivo adjunto antes de confiar en la instancia.
