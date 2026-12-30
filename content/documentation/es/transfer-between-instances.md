---
{
  "id": "transfer-between-instances",
  "locale": "es",
  "title": "Transferencia de datos de la cuenta",
  "shareHighlights": [
    {
      "text": "Transferencia",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Traslada los datos de tu cuenta entre instancias de minddy: exporta un archivo JSON privado, impórtalo de forma aditiva, revisa los conflictos y reconecta tus servicios.",
  "topic": "Cuenta y aplicaciones",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 12,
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
      "content/knowledge/settings-and-data.md",
      "components/settings/account-data-section.tsx",
      "lib/server/account-import.ts",
      "components/settings/account-settings-page.tsx",
      "lib/account-transfer.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1277: secrets stay out of the export, checked against lib/server/account-export.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: project workflows are exported but not brought back by import, checked against lib/account-transfer.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: the export no longer holds home briefs; checked against lib/account-data-manifest.ts; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of transfer-between-instances-workflow, transfer-between-instances-export-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "choose-an-instance",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Transferir datos entre instancias"
  ],
  "figures": [
    {
      "id": "transfer-between-instances-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/transfer-between-instances-workflow.webp",
      "alt": "Ajustes de transferencia con botón para importar un archivo.",
      "caption": "Elige el JSON intacto exportado de la cuenta de origen; revisa el resultado antes de cerrar.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "transfer-between-instances-export-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/transfer-between-instances-export-workflow.webp",
      "alt": "Control de exportación de la cuenta.",
      "caption": "Control de exportación de la cuenta. El archivo excluye claves y tokens; la captura muestra el botón antes de descargarlo.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "transfer-between-instances-workflow",
    "transfer-between-instances-export-workflow"
  ]
}
---

## Exportar e importar {#transfer-between-instances}

Inicia sesión en la instancia de origen y abre la pestaña **Privacidad y datos** de los ajustes de la cuenta. Elige **Descargar mis datos** y guarda el archivo JSON de forma privada: contiene datos de la cuenta y de los proyectos, incluidos los bytes de los archivos. Crea una cuenta o inicia sesión en la instancia de destino, comprueba tu dirección, abre la misma pestaña y elige **Importar un archivo de transferencia**. Selecciona el archivo exportado sin modificarlo y espera el resultado antes de cerrar la página.

La importación añade datos; no sustituye los que ya existen en el destino. Conserva los identificadores que pueden reutilizarse de forma segura y asigna otros nuevos cuando hay conflictos. El resultado informa de los identificadores reasignados y de las membresías omitidas. Una membresía del archivo solo se conserva si ya eres miembro de ese proyecto en el destino; la importación nunca te añade a un proyecto. Después de que la página se recargue, revisa los proyectos, tickets, páginas y datos personales.


La importación restaura los ajustes de tu cuenta, tus proyectos con sus tickets, páginas, objetivos, categorías, vistas, rutinas y ciclos, tus comentarios y archivos, tus conversaciones, la memoria y las preferencias de Numo, tu cuaderno de tareas, las notificaciones y las estadísticas, y los proyectos que habías ocultado de tu barra lateral. Los proyectos ocultos solo vuelven si existen en el destino y puedes abrirlos; las demás entradas se descartan. El archivo también contiene datos que son solo para leer y conservar, y que la importación no recupera: el diario de Numo y sus vigilancias, los [workflows](/docs/workflows) de tus proyectos (comparte o descarga cada uno para añadirlo de nuevo en el destino), tus membresías de proyecto (el propietario del proyecto vuelve a conceder el acceso en el destino), los dispositivos push, las claves de API, las aplicaciones conectadas, las conexiones e identidades de Git, las claves de proveedores de IA, el estado de tu suscripción y el registro de uso de IA. Tus datos de inicio de sesión y tu correo se quedan en la cuenta de destino.

![Ajustes de transferencia con botón para importar un archivo.](/documentation/es/transfer-between-instances-workflow.webp)

## Volver a conectar los servicios {#exclusions}

No se transfieren contraseñas, claves API, tokens OAuth, credenciales de repositorios, [secretos](/docs/secrets) de los proyectos ni suscripciones. Configura y autoriza de nuevo los servicios necesarios en el destino; un proyecto exportado no demuestra que el acceso a su proveedor siga funcionando. Revisa los archivos adjuntos y su disponibilidad en lugar de tratar el JSON como una copia operativa de la base de datos y de los archivos de Storage. Una exportación creada con v0.11.0 o anterior puede contener vistas guardadas de la paleta de comandos y conversaciones del agente de código; esta versión ya no tiene esas funciones y las ignora al importar. El léame al principio del archivo indica, para cada sección, si la importación la restaura.

Conserva la instancia de origen hasta comprobar el trabajo transferido. Si la importación falla, guarda el mensaje de error y verifica el estado del destino antes de repetirla. Elimina o protege los archivos de transferencia cuando ya no los necesites; nunca los adjuntes a un informe público de error.

![Control de exportación de la cuenta.](/documentation/es/transfer-between-instances-export-workflow.webp)

El resultado permanece abierto hasta que pulses Recargar la cuenta o cierres el diálogo. Ambas acciones recargan la cuenta después de que hayas revisado los recuentos.
