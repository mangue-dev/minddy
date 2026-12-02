---
{
  "id": "discord",
  "locale": "es",
  "title": "Discord",
  "summary": "Publica las nuevas incidencias y los cambios de estado de un proyecto en un canal de un servidor de Discord, elige qué se envía y configura la aplicación de Discord de una instancia autoalojada.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "owner",
    "operator"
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
  "updatedAt": "2026-12-03",
  "compatibility": {
    "version": "0.40.0 (MIN-948)",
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
      "components/settings/project-discord-section.tsx",
      "app/api/projects/[id]/discord/route.ts",
      "app/api/discord/callback/route.ts",
      "lib/server/discord/feed.ts",
      "lib/server/discord/message.ts",
      "lib/server/discord/api.ts",
      "lib/capabilities.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/es.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (es MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publicar la actividad de las incidencias en un canal de Discord",
    "Configurar Discord en una instancia autoalojada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy puede publicar las nuevas incidencias y los cambios de estado de un proyecto en un canal de un servidor de Discord. El propietario del proyecto conecta el servidor desde los ajustes del proyecto. Una instancia autoalojada necesita antes su propia aplicación de Discord.

## Publicar la actividad de las incidencias en un canal de Discord {#discord}

Como propietario del proyecto, abre **Ajustes del proyecto** y luego **Integraciones**. En la tarjeta **Discord**, selecciona **Conectar Discord**. Discord pregunta qué servidor recibe el bot de minddy; necesitas el permiso para gestionar ese servidor. El bot puede ver canales, enviar mensajes e insertar enlaces, nada más. De vuelta en minddy, elige el **Canal**: no se publica nada antes. Después activa o desactiva **Nuevas incidencias** y **Cambios de estado**.

La tarjeta no aparece cuando la instancia no tiene una aplicación de Discord. Un canal privado solo aparece en la lista después de dar acceso a ese canal al rol de minddy en Discord.

### Qué recibe el canal {#channel-messages}

Un mensaje contiene el identificador y el título de la incidencia, la mención **Nueva incidencia** o el estado anterior y el nuevo, y un botón **Abrir en minddy**. Las descripciones, los comentarios y los demás cambios de campo no se envían. Los mensajes usan el idioma de interfaz del propietario que conectó el servidor y nunca notifican a los miembros del servidor de Discord.

minddy cifra los títulos de las incidencias en reposo, pero un título publicado lo puede leer cualquiera que lea el canal y Discord lo conserva. Elige un canal cuyos lectores puedan ver los títulos del proyecto. Abrir el enlace sigue requiriendo acceso al proyecto.

### Cambiar de canal o desconectar {#disconnect}

Elige otro **Canal** en cualquier momento. La tarjeta indica cuándo se envió el último mensaje o que no se pudo enviar. Si Discord rechaza un mensaje, por ejemplo porque el canal se eliminó o el bot perdió el acceso, minddy deja de publicar hasta que elijas un canal de nuevo. Si el bot fue expulsado del servidor, la tarjeta indica que minddy ya no tiene acceso: selecciona **Conectar Discord** de nuevo.

**Desconectar** detiene las publicaciones y quita el servidor del proyecto. El bot abandona el servidor, salvo que otro proyecto siga publicando en él. Los mensajes ya publicados permanecen en Discord.

## Configurar Discord en una instancia autoalojada {#discord-instance}

Como operador, crea una aplicación en el Discord Developer Portal y añádele un bot. En sus ajustes de OAuth2, registra la redirección `https://<public-origin>/api/discord/callback` con el origen público de tu instancia. Define `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` y `DISCORD_CLIENT_SECRET` en el entorno protegido y reinicia. `GIT_STATE_SECRET`, que genera el instalador, firma el recorrido de conexión. El bot no necesita ningún intent privilegiado de la pasarela.

Con un conjunto incompleto, la capacidad se indica como desactivada y la tarjeta permanece oculta. Discord pide verificar una aplicación antes de que se una a más de 100 servidores.
