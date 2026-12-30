---
{
  "id": "secrets",
  "locale": "es",
  "title": "Secretos",
  "summary": "Guarda las contraseñas, los tokens y los archivos que necesita un proyecto, elige quién puede abrirlos y pide a un agente que guarde uno.",
  "topic": "Proyectos e incidencias",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "W20"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "components/settings/project-secrets-section.tsx",
      "components/settings/secret-dialogs.tsx",
      "lib/project-secrets.ts",
      "lib/server/project-secrets.ts",
      "lib/server/project-secret-content.ts",
      "lib/server/secret-uploads.ts",
      "lib/server/mcp/secret-tools.ts",
      "lib/server/mention-access.ts",
      "lib/server/code-sessions/secret-redaction.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1277: new article, checked against the listed evidence and walked through on a local build against the preview database: adding, showing, copying and downloading a secret, history, access given and removed, a mention with and without access, creation by an agent through minddy_create_secret; replacing, deleting, the ownership transfer and what other members read of an agent conversation covered by tests; figure captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (es MIN-1277 article translated from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Compartir contraseñas y archivos .env"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/es/project-secrets.webp",
      "alt": "Pestaña Secretos del proyecto Aurora: un archivo, una clave y un token aún sin valor, y después la lista de personas, con el propietario y un interruptor para cada una de las otras dos.",
      "caption": "La pestaña Secretos tal como la ve el propietario, con datos de ejemplo.",
      "revision": 1,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        496
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-secrets"
  ]
}
---

Los secretos de un proyecto son las contraseñas, los tokens y los archivos pequeños, como `.env`, que necesita su trabajo. minddy los guarda cifrados en los ajustes del proyecto, para el propietario y las personas que elija. No los rellena en sitios web ni los escribe en tus ordenadores: los copias o los descargas cuando los necesitas.

## Añadir un secreto {#secrets}

Abre el proyecto, después sus ajustes y luego **Secretos**. Elige **Nuevo secreto**, ponle un nombre y pega su valor o selecciona **Elegir un archivo**. La nota es opcional: úsala para indicar dónde se usa el secreto o cómo renovarlo. Todas las personas con acceso leen el nombre y la nota, así que nunca escribas el valor en ellos.

Un secreto contiene 256 KB como máximo, y un proyecto, 100 secretos.

Si la pestaña indica que la instancia no puede guardar secretos, su administrador debe definir antes `MINDDY_DATA_ROOT_KEY`. Consulta [Cifrado del espacio de trabajo](/docs/workspace-encryption).

## Abrir un secreto {#open-secret}

El botón de la fila de un secreto copia su valor, o lo descarga si es un archivo. El menú de al lado ofrece **Mostrar** para un texto, **Editar** para el nombre y la nota, e **Historial**.

**Historial** indica quién añadió el secreto, reemplazó su valor y lo abrió, con las fechas. Mostrar, copiar y descargar cuentan como abrir.

## Elegir quién tiene acceso {#secret-access}

En **Quién tiene acceso**, el propietario activa o quita el acceso de cada persona del proyecto. Abarca todos los secretos del proyecto, incluidos los que se añadan más tarde o los que añada otra persona. No se puede compartir un solo secreto.

![Pestaña Secretos del proyecto Aurora: un archivo, una clave y un token aún sin valor, y después la lista de personas, con el propietario y un interruptor para cada una de las otras dos.](/documentation/es/project-secrets.webp)

| Persona | Qué puede hacer |
| --- | --- |
| Propietario | Abrir, añadir, editar, reemplazar y eliminar secretos, y elegir quién tiene acceso |
| Miembro con acceso | Abrir, añadir, editar, reemplazar y eliminar secretos |
| Lector con acceso | Abrir los secretos y leer su historial |
| Cualquier otra persona del proyecto | Ver a quién pedir acceso, pero no los nombres ni el número de secretos |

El acceso termina cuando la persona deja el proyecto o se la quita de él, y no vuelve si se une otra vez. Tras una [transferencia de propiedad](/docs/projects#transfer-ownership), el nuevo propietario tiene acceso y puede devolvérselo al anterior si hace falta.

Quitar el acceso a una persona no recupera lo que ya copió o descargó. Cambia las contraseñas y los tokens importantes en el servicio que los emitió y después reemplaza su valor en minddy.

## Pedir a un agente que guarde un secreto {#agent-secrets}

Un agente conectado al [MCP de minddy](/docs/minddy-mcp) puede guardar un secreto cuando se lo pides, por ejemplo «Guarda el `.env` de este proyecto en sus secretos de minddy». Necesitas acceso a los secretos y un rol distinto de Lector.

El agente llama a `minddy_create_secret`, que crea el secreto sin su valor y devuelve una dirección. Su terminal envía después el archivo a esa dirección, que sirve una sola vez y durante 10 minutos. Por eso el valor no está ni en la llamada a la herramienta ni en su respuesta. En cambio, si el agente abre o muestra el archivo, su proveedor de IA recibe el contenido: pídele que lo envíe sin leerlo.

En una conversación vinculada a una incidencia, los demás miembros del proyecto no ven ni el nombre ni la dirección en las llamadas del agente. Sí leen lo que tú y el agente escribís en ella.

Hasta que llega el valor, el secreto muestra **Aún sin valor**. Si el agente no lo envió, elige **Añadir el valor** o pídele una dirección nueva.

Un agente no puede listar, leer, reemplazar ni eliminar secretos. El que se ejecuta en [un ordenador compartido con un proyecto](/docs/code-agent#code-agent-share) no puede añadir ninguno. Numo no tiene acceso a los secretos.

## Mencionar un secreto {#mention-secret}

En una incidencia, un comentario o una página del proyecto, escribe `@` y elige el secreto. La mención abre la pestaña **Secretos**. No contiene el valor ni da acceso a nadie.

Las personas con acceso ven el nombre del secreto. Las demás ven **No disponible**. Los agentes, las exportaciones y las notificaciones leen la palabra «Secret» en lugar del nombre.

## Reemplazar o eliminar un secreto {#replace-secret}

**Reemplazar el valor** elimina el valor actual y conserva el nombre, el historial y las menciones del secreto. **Eliminar** borra el secreto, su valor y su historial. minddy no guarda ningún valor anterior, y un secreto eliminado no pasa por la papelera: ninguna de las dos acciones se puede deshacer.

## Qué protege el cifrado {#secret-protection}

El nombre, la nota, el nombre del archivo y el valor se cifran con la clave del proyecto antes de llegar a la base de datos, incluso en una instancia con el cifrado de contenido desactivado. Una copia de la base de datos por sí sola no revela ninguno. El tamaño de un valor, las fechas y quién tiene acceso siguen siendo legibles.

El servidor descifra un secreto para las personas con acceso. El cifrado no protege frente a quien controle el servidor y su clave raíz, ni frente a quien use una sesión que hayas dejado abierta.

Los secretos no se incluyen en la exportación de la cuenta ni en una [transferencia entre instancias](/docs/transfer-between-instances): cópialos tú antes de dejar una instancia. En una instancia autoalojada no se pueden leer sin la clave raíz: guárdala junto con tus copias de seguridad.
