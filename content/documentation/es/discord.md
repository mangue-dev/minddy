---
{
  "id": "discord",
  "locale": "es",
  "title": "Discord",
  "summary": "Publica las nuevas incidencias y los cambios de estado de un proyecto en un canal de Discord, pregunta a Numo desde ese servidor y configura la aplicación de Discord de una instancia autoalojada.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "operator"
  ],
  "workflows": [
    "N12",
    "N14",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 2,
  "sourceRevision": 2,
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
      "lib/capabilities.ts",
      "components/settings/account-discord-section.tsx",
      "lib/server/discord/numo-mention.ts",
      "lib/server/discord/numo-reply.ts",
      "app/api/discord/events/route.ts",
      "app/api/discord/interactions/route.ts",
      "app/api/discord/link/route.ts",
      "deploy/self-hosted/discord-gateway.mjs",
      "scripts/discord-register-commands.mjs"
    ]
  },
  "review": {
    "revision": 2,
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/es.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (es MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publicar la actividad de las incidencias en un canal de Discord",
    "Preguntar a Numo desde un servidor de Discord",
    "Configurar Discord en una instancia autoalojada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy puede publicar las nuevas incidencias y los cambios de estado de un proyecto en un canal de un servidor de Discord, y Numo puede responder allí a los miembros del proyecto. El propietario del proyecto conecta el servidor desde los ajustes del proyecto. Una instancia autoalojada necesita antes su propia aplicación de Discord.

## Publicar la actividad de las incidencias en un canal de Discord {#discord}

Como propietario del proyecto, abre **Ajustes del proyecto** y luego **Integraciones**. En la tarjeta **Discord**, selecciona **Conectar Discord**. Discord pregunta qué servidor recibe el bot de minddy; necesitas el permiso para gestionar ese servidor. El bot puede ver canales, leer su historial de mensajes, enviar mensajes en canales e hilos, e insertar enlaces, nada más. De vuelta en minddy, elige el **Canal**: no se publica nada antes. Después activa o desactiva **Nuevas incidencias** y **Cambios de estado**.

La tarjeta no aparece cuando la instancia no tiene una aplicación de Discord. Un canal privado solo aparece en la lista después de dar acceso a ese canal al rol de minddy en Discord.

### Qué recibe el canal {#channel-messages}

Un mensaje contiene el identificador y el título de la incidencia, la mención **Nueva incidencia** o el estado anterior y el nuevo, y un botón **Abrir en minddy**. Las descripciones, los comentarios y los demás cambios de campo no se envían. Los mensajes usan el idioma de interfaz del propietario que conectó el servidor y nunca notifican a los miembros del servidor de Discord.

minddy cifra los títulos de las incidencias en reposo, pero un título publicado lo puede leer cualquiera que lea el canal y Discord lo conserva. Elige un canal cuyos lectores puedan ver los títulos del proyecto. Abrir el enlace sigue requiriendo acceso al proyecto.

### Cambiar de canal o desconectar {#disconnect}

Elige otro **Canal** en cualquier momento. La tarjeta indica cuándo se envió el último mensaje o que no se pudo enviar. Si Discord rechaza un mensaje, por ejemplo porque el canal se eliminó o el bot perdió el acceso, minddy deja de publicar hasta que elijas un canal de nuevo. Si el bot fue expulsado del servidor, la tarjeta indica que minddy ya no tiene acceso: selecciona **Conectar Discord** de nuevo.

**Desconectar** detiene las publicaciones y quita el servidor del proyecto. El bot abandona el servidor, salvo que otro proyecto siga publicando en él. Los mensajes ya publicados permanecen en Discord.

## Preguntar a Numo desde un servidor de Discord {#numo-discord}

En un servidor conectado a un proyecto, menciona al bot en un mensaje o usa el comando `/numo` y escribe tu petición. Numo funciona como en minddy, con las mismas herramientas, en el proyecto conectado al servidor y con los derechos de tu cuenta de minddy. Puede, por ejemplo, listar lo que queda en un ciclo, crear una incidencia o cambiar un estado.

### Vincular tu cuenta de Discord {#link-account}

Numo solo responde a una cuenta de Discord cuando está vinculada a una cuenta de minddy. En minddy, abre **Ajustes de la cuenta** y luego **Numo**. En la tarjeta **Discord**, selecciona **Vincular Discord**, luego inicia sesión en Discord y autoriza la solicitud. minddy lee el identificador de tu cuenta de Discord y nada más. Una cuenta de minddy tiene una sola cuenta de Discord a la vez.

Si le preguntas a Numo antes de vincularla, te envía la dirección de este paso en lugar de una respuesta. **Desvincular**, en la misma tarjeta, hace que Numo deje de responder a esa cuenta de Discord.

### A qué puede acceder Numo y dónde responde {#numo-answers}

Cada petición se comprueba con tu acceso actual. Si tu cuenta de minddy no es miembro de un proyecto conectado al servidor, Numo se niega. Cuando varios de tus proyectos están conectados al mismo servidor, pregunta en el canal elegido para el proyecto al que te refieres o en uno de sus hilos.

Numo responde a tu mensaje en el mismo canal o hilo, y `/numo` muestra su respuesta en lugar del comando. Una respuesta larga se divide en varios mensajes y nunca notifica a los miembros del servidor de Discord. Las peticiones usan tu presupuesto de IA, como una conversación en minddy. Numo mantiene una conversación por canal y por persona, así que recuerda lo que le preguntaste allí antes. No lee los demás mensajes del canal.

Cualquiera que pueda leer el canal ve la respuesta de Numo, incluidas las personas que no son miembros del proyecto, y Discord la conserva. Pregunta en un canal cuyos lectores puedan ver aquello sobre lo que preguntas.

## Configurar Discord en una instancia autoalojada {#discord-instance}

Como operador, crea una aplicación en el Discord Developer Portal y añádele un bot. El nombre del bot es el que la gente menciona en un canal. En sus ajustes de OAuth2, registra la redirección `https://<public-origin>/api/discord/callback` con el origen público de tu instancia. Define `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` y `DISCORD_CLIENT_SECRET` en el entorno protegido y reinicia. `GIT_STATE_SECRET`, que genera el instalador, firma el recorrido de conexión.

Con un conjunto incompleto, la capacidad se indica como desactivada y las tarjetas permanecen ocultas. Discord pide verificar una aplicación antes de que se una a más de 100 servidores.

### Activar Numo en Discord {#numo-discord-instance}

El comando `/numo` llega a minddy por HTTP. Copia la clave pública de la aplicación en `DISCORD_PUBLIC_KEY`, reinicia y luego define `https://<public-origin>/api/discord/interactions` como Interactions Endpoint URL de la aplicación; Discord comprueba la dirección cuando la guardas. Registra el comando una sola vez con `node scripts/discord-register-commands.mjs`, ejecutado con `DISCORD_APPLICATION_ID` y `DISCORD_BOT_TOKEN` en su entorno.

Un mensaje que menciona al bot solo llega a una aplicación a través del Gateway de Discord, una conexión que permanece abierta. El servicio `discord-gateway` de los archivos Compose de referencia la mantiene y reenvía esos mensajes a minddy. Define `DISCORD_GATEWAY_SECRET` con un valor aleatorio de al menos 32 caracteres, reinicia minddy y luego inicia el servicio:

```bash
docker compose --profile discord up -d discord-gateway
```

El servicio solo pide a Discord los mensajes de servidores. Discord entrega el texto de un mensaje que menciona al bot sin el intent privilegiado Message Content, así que el intent permanece desactivado. Si las menciones llegan sin su texto, activa **Message Content Intent** en la página Bot de la aplicación y define `DISCORD_GATEWAY_MESSAGE_CONTENT=1` para el servicio.

Un servidor que añadió el bot antes de esta versión no le concedió los permisos para leer el historial de mensajes y enviar mensajes en hilos. Hasta que su propietario seleccione **Conectar Discord** de nuevo, las respuestas de Numo allí no se muestran como respuestas y faltan en los hilos.
