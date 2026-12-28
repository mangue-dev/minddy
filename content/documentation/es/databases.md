---
{
  "id": "databases",
  "locale": "es",
  "title": "Bases de datos",
  "shareHighlights": [
    {
      "text": "Bases de datos",
      "tone": "sky",
      "icon": "database"
    }
  ],
  "summary": "Crea una base de datos en un proyecto de minddy, edita sus valores y páginas de entradas, cambia su esquema con cuidado e importa una base completa.",
  "topic": "Páginas y bases de datos",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "P08",
    "P09",
    "P10",
    "P11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 30,
  "sourceRevision": 29,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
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
      "components/view-name-dialog.tsx",
      "lib/use-generating-views.ts",
      "components/pages/database-pages-cell.tsx",
      "lib/server/page-database-pages.ts",
      "lib/database-text-mentions.ts",
      "content/knowledge/pages.md",
      "components/pages/database-setup-banner.tsx",
      "components/pages/database-property-dialogs.tsx",
      "lib/page-creation-settlement.ts",
      "components/pages/page-database-view.tsx",
      "components/pages/database-cell-editor.tsx",
      "components/pages/database-column-name.tsx",
      "components/pages/database-import-dialog.tsx",
      "lib/server/database-import.ts",
      "lib/database-import/types.ts",
      "lib/database-import/archive.ts",
      "lib/database-import/dates.ts",
      "lib/database-import/mapping.ts",
      "lib/database-import/prepare.ts",
      "components/pages/page-database-properties.tsx",
      "components/date-time-picker.tsx",
      "lib/page-databases.ts",
      "scripts/page-database-date-times.integration.test.mjs",
      "components/pages/page-promotion-context.tsx",
      "components/pages/page-promotion-context.test.tsx",
      "components/pages/database-view-strip.tsx",
      "lib/use-page-database-views.ts",
      "lib/server/page-database-views.ts",
      "components/pages/database-table-scroll.tsx",
      "components/ui/checkbox.tsx",
      "lib/server/database-view-tools.ts",
      "lib/page-database-filters.ts",
      "components/pages/database-filter-editor.tsx",
      "supabase/migrations/20270109200092_page_database_views_realtime.sql",
      "components/pages/page-peek-panel.tsx",
      "components/pages/pages-shell.tsx",
      "components/global-page-panel.tsx",
      "lib/page-database-number.ts",
      "lib/page-database-schema-patch.ts",
      "lib/use-page-database.ts",
      "lib/undo/undo-context.tsx",
      "components/pages/database-choice.tsx",
      "components/pages/page-document-actions.tsx",
      "lib/server/database-tool-schema.ts",
      "supabase/migrations/20270109200126_page_database_metadata_recurrence_formats.sql",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/view-shares.ts"
    ]
  },
  "review": {
    "revision": 30,
    "fact": "agent:claude-code (MIN-1374: the import reads times with a space or without a zone, in the device zone when none is written, lists the values a column type cannot hold before leaving their cells empty, and reads slashed dates in one order per column, asked when the values leave it open; checked against lib/database-import/dates.ts, lib/database-import/mapping.ts, lib/database-import/prepare.ts and components/pages/database-import-dialog.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1255: a new database view can be described to Numo, checked against components/view-name-dialog.tsx, components/pages/database-view-strip.tsx, components/pages/page-database-view.tsx, lib/use-page-database-views.ts and messages/en.json, with a component test; not exercised in a browser with a live Numo; no figure shows the New view window); agent:claude-code (MIN-1186: the Linked pages column type, up to 100 pages per cell from any project the writer can open, the pill per linked page and its Unavailable form, linking limited to pages the writer can open, publications and exports naming only included pages, the Linked pages filter conditions, archive import keeping links to imported pages and conversions clearing the values, checked against lib/page-databases.ts, lib/page-database-filters.ts, lib/page-database-document.ts, lib/server/page-database-pages.ts, lib/server/database-import.ts, lib/server/page-database-conversion-protected.ts, components/pages/database-pages-cell.tsx and messages/en.json, with their unit tests; not exercised in a browser; figure database-property-types (database-property-types.webp) predates the new type and needs a recapture, its alt text kept to match the current image); agent:claude-code (MIN-1187: mentions in text cells, the @ menu, the pill opened by a click, the unavailable pill, the 2,000-character limit and search and filters reading the text around mentions, checked against components/pages/database-cell-editor.tsx, components/pages/database-cell-text.tsx, lib/database-text-mentions.ts and lib/page-database-filters.ts and their tests; not exercised in a browser; no figure shows a mention in a cell, existing figures kept); agent:claude-code (relative date filters: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1088: recurring dates with a step of several units through Custom, the typed date field linked to the issues article, and agents writing such a step, checked against lib/page-databases.ts, components/pages/page-database-properties.tsx, components/date-time-picker.tsx, lib/server/database-tool-schema.ts, lib/server/mcp/page-tools.ts and messages/es.json; figure database-date-time-preview (database-date-time.png) recaptured with the typed field on a local candidate against the preview database, its alt text updated); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest always reads a database; a guest on a Can edit link editing values, entries and columns, the guest named as last editor, the read-only table kept for Can read and Can comment links and for Readers, and no bulk selection for guests, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/es.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share… label checked against messages/es.json; a guest always reading a database and the strict read-only table for anyone without write access (cells that do not open, no New button, no column settings, sort, filter and search kept, entries opened in the side panel first) written from the ticket's change description and the canWrite guards of components/pages/page-database-view.tsx; not exercised in a browser for this review; no figure affected); agent:claude-code (MIN-1065: a published database always shares its entries and stays read-only for a guest with edit access, checked against components/pages/page-publish-dialog.tsx, components/pages/page-database-view.tsx, lib/server/view-shares.ts and docs/security/project-roles.md section 8; labels checked against messages/es.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows a published database, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-990 changes mirrored from en revision 20; labels checked against messages/es.json; agent review, not human acceptance); agent:claude-code (MIN-1012 changes mirrored from en revision 21; agent review, not human acceptance); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (view dropdown sentence mirrored from en revision 23; labels checked against messages/es.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1374 import passages, written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1255 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1186 passages on linked pages, written from the English source with the catalog label and the locale's mention-pill wording; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1187 paragraph, written from the English source with the locale's glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es relative date filter passage, translated from the English revision in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1088 recurrence step and typed date passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels and examples checked against the parser; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 paragraph on publishing a database and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es translation of the changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es translation of the MIN-1012 views sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es translation of the view dropdown sentence; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "pages"
  ],
  "aliases": [
    "create-a-database",
    "database-cells-and-entries",
    "change-a-database-schema",
    "import-a-database"
  ],
  "tags": [
    "Crear una base de datos y sus columnas",
    "Editar valores y páginas de entradas de una base de datos",
    "Cambiar el esquema de una base de datos con seguridad",
    "Importar una base de datos con el contenido de sus entradas"
  ],
  "figures": [
    {
      "id": "database-setup-cards-preview",
      "kind": "screenshot",
      "src": "/documentation/es/database-setup-cards.webp",
      "alt": "Vista previa del componente con tarjetas para configurar una nueva base de datos con Numo o importar una existente.",
      "caption": "Sugerencias para una nueva base con datos de demostración. Elige Numo o la importación, o cierra las tarjetas para continuar manualmente.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-10-11",
      "viewport": [
        712,
        240
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    },
    {
      "id": "create-a-database-steps",
      "kind": "screenshot",
      "src": "/documentation/es/database-property-types.webp",
      "alt": "Selector de tipo de columna con un campo de búsqueda, texto, número, selecciones, fecha, personas, casilla de verificación y los cuatro tipos de solo lectura.",
      "caption": "Elige un tipo que corresponda a los valores que deseas guardar.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-11-14",
      "viewport": [
        448,
        453
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "database-cells-and-entries-steps",
      "kind": "screenshot",
      "src": "/documentation/es/database-entry.webp",
      "alt": "Entrada de demostración con descripción, duración 2.5, casilla marcada y selección vacía.",
      "caption": "Abre una entrada para leer el texto completo y editar los valores según su tipo.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1178,
        429
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "change-a-database-schema-steps",
      "kind": "screenshot",
      "src": "/documentation/es/database-conversion-warning.webp",
      "alt": "Advertencia de conversión: cambiar de Texto a Número borra una celda incompatible, con botones para cancelar o confirmar.",
      "caption": "Revisa el número real de celdas incompatibles antes de confirmar. Cancelar conserva los valores actuales.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        456,
        282
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "import-a-database-steps",
      "kind": "screenshot",
      "src": "/documentation/es/database-import-review.webp",
      "alt": "Revisión de un CSV local: dos páginas de entradas y dos columnas, con el botón Importar base de datos.",
      "caption": "Revisa las entradas analizadas y el número de columnas antes de importar a la base vacía.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        744,
        511
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "database-options-preview",
      "kind": "screenshot",
      "src": "/documentation/es/database-options.webp",
      "alt": "Vista previa del componente Editar opciones con estados en español, tiradores de arrastre, papeleras y la explicación de la eliminación.",
      "caption": "Edita juntos los nombres, colores y orden de las opciones. Arrastra un tirador para reordenar; la papelera retira una opción del borrador; Guardar aplica los cambios. Se muestran datos de demostración.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-11-14",
      "viewport": [
        560,
        448
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    },
    {
      "id": "database-date-time-preview",
      "kind": "screenshot",
      "src": "/documentation/es/database-date-time.webp",
      "alt": "Vista previa del selector de fecha, con el campo para escribir una fecha sobre el 24 de julio de 2026 seleccionado, Añade una hora activado y Hora en 02:00 AM.",
      "caption": "Activa Añade una hora para introducir una hora. Esta vista previa del componente usa datos de demostración y la zona horaria del dispositivo.",
      "revision": 30,
      "reviewed": true,
      "capturedAt": "2026-12-08",
      "viewport": [
        324,
        576
      ],
      "deviceScaleFactor": 2,
      "theme": "light",
      "padding": 24
    }
  ],
  "requiredFigures": [
    "create-a-database-steps",
    "database-cells-and-entries-steps",
    "change-a-database-schema-steps",
    "import-a-database-steps"
  ]
}
---

Una base de datos combina una tabla de propiedades tipadas con una página completa por entrada. Puedes crear columnas y editar entradas manualmente o importar una base existente en un destino vacío. Antes de cambiar el tipo de una propiedad o eliminar una columna, revisa qué valores se sustituirán o perderán.

## Crear una base de datos y sus columnas {#create-a-database}

La configuración de una nueva base de datos ofrece dos tarjetas: **Crear con Numo** para preparar la estructura e **Importar una base existente**. El control de cierre, con la etiqueta **Ocultar la ayuda de creación**, oculta estas sugerencias; la edición manual sigue disponible.

Como propietario o Miembro del proyecto, abre Páginas, usa + y elige una base de datos. Una base nueva tiene el nombre de sus entradas y ninguna columna opcional. Su aviso «Nueva base de datos» ofrece configuración con Numo o importar una base existente. La configuración manual sigue disponible sin IA. Elegir **Crear con Numo** abre una solicitud preparada con esta base de datos como contexto de página, una vez terminada su creación. Revisa y envía la solicitud para pedir la estructura que necesitas; abrir la conversación no completa la configuración. El trabajo real de IA necesita un proveedor configurado y uso disponible o una clave personal compatible. Comprueba el esquema y las entradas resultantes antes de utilizarlos.

Abre «Columnas» y elige «Añadir columna», o usa la columna + del extremo derecho. Nombra la columna y elige Texto, Número, Selección, Selección múltiple, Fecha, Personas, Páginas vinculadas, Casilla de verificación, Fecha de creación, Última edición, Creado por o Última edición por. Usa el selector de tipos con búsqueda para encontrarlo. Guarda, añade una entrada y verifica que la columna aparezca en la tabla y en la página de entrada.


![Vista previa del componente con tarjetas para configurar una nueva base de datos con Numo o importar una existente.](/documentation/es/database-setup-cards.webp)

### Elegir tipos y respetar límites {#database-types}

Una base admite hasta 30 columnas de propiedades además del nombre de entrada. Selección permite una opción; Selección múltiple permite varias, con hasta 100 opciones por columna. Las celdas de texto admiten 2.000 caracteres. Número acepta una cifra escrita con punto o coma, con separadores de miles, un símbolo de moneda o un signo de porcentaje, y rechaza letras. También acepta un cálculo: escribe `14 + 2` y la celda guarda 16. Los cálculos admiten `+`, `-`, `*`, `/`, `^` y paréntesis, y un porcentaje dentro de un cálculo se aplica a lo que lo precede, de modo que `80 + 20 %` da 96.

Una columna de Número adapta su presentación a lo que escribes. Escribe un importe con un símbolo o un código de moneda, por ejemplo `12 €`, `$40` o `40 CHF`, y toda la columna muestra importes en esa moneda. Escribe una cifra seguida del signo de porcentaje, por ejemplo `25 %`, y la columna muestra porcentajes. Una cifra simple o un cálculo dejan la columna como está. Para volver a las cifras simples, abre el menú del encabezado de la columna y elige **Mostrar como número simple**. El formato cambia cómo se muestran los valores y nunca el número guardado. Un número simple se muestra con separadores de miles a partir de cinco cifras, así que un año se sigue leyendo 2026.

Cuatro tipos de columna se rellenan solos a partir de cada entrada y no se pueden editar: Fecha de creación y Última edición muestran cuándo se creó la entrada y cuándo se modificó por última vez; Creado por y Última edición por muestran quién lo hizo. Un cambio hecho por Numo o por un agente MCP se muestra como hecho por minddy.

Personas selecciona miembros del proyecto, no correos de cuentas arbitrarias. Los miembros recién mencionados pueden recibir notificaciones. Una entrada de base de datos también es una página completa con contenido normal, comentarios y adjuntos.

Páginas vinculadas enlaza una entrada con otras páginas de minddy, de este proyecto o de cualquier otro proyecto que puedas abrir, hasta 100 por celda. Haz clic en la celda, busca páginas y marca las que quieras vincular. Cada página vinculada aparece como una mención en forma de etiqueta con su título actual, y al hacer clic en ella se abre la página. Solo puedes vincular páginas que puedas abrir; quien no pueda abrir una página vinculada la ve como **No disponible**. Una base de datos publicada o exportada solo nombra las páginas vinculadas que incluye.

No hay fórmulas avanzadas ni automatizaciones. Elige una propiedad de texto o un documento enlazado cuando los datos no encajen en un tipo admitido; no describas una fórmula no compatible como una columna funcional.


![Selector de tipo de columna con un campo de búsqueda, texto, número, selecciones, fecha, personas, casilla de verificación y los cuatro tipos de solo lectura.](/documentation/es/database-property-types.webp)

## Editar valores y páginas de entradas de una base de datos {#database-cells-and-entries}

En el editor de opciones, añade una opción debajo de las filas existentes, incluso si la lista está vacía. Dale a cada opción un nombre distinto y no vacío, y guarda. Funciona tanto para selección simple como múltiple.

Pulsa una celda de la tabla o la propiedad situada sobre el cuerpo de una entrada. Enter guarda, Escape cancela y Shift+Enter inserta una línea de texto. Salir del editor guarda. Un número inválido mantiene el editor abierto hasta corregirse; un fallo de guardado revierte el valor y muestra un error.

En una celda de texto, escribe `@` para mencionar a una persona, un proyecto, una incidencia, un objetivo, una página u otro destino, como en el texto de una página; las fechas van en una columna Fecha y no se ofrecen. Mientras editas, una mención se lee `@` seguida de su nombre. Una vez guardada, se muestra como una etiqueta con el nombre actual del destino, y un clic en la etiqueta abre el destino. Quien no puede ver el destino ve en su lugar una etiqueta no disponible. Cada mención ocupa parte de los 2.000 caracteres de la celda, y la búsqueda y los filtros leen el texto alrededor de una mención, no su nombre.

Mientras otra persona edita una celda, en la tabla o en las propiedades de una entrada, la celda muestra un marco del color de esa persona con su nombre en la esquina, el mismo color que tiene su cursor en el texto de una página. Un invitado de un enlace compartido aparece como «Nombre (invitado)». El marco desaparece cuando la persona sale de la celda, y solo lo muestran quienes pueden editar la base de datos, nunca los lectores. Los valores de las celdas, las entradas nuevas o eliminadas y los cambios de columnas que hacen otras personas aparecen sin recargar la página: al momento para los miembros del proyecto, en un par de segundos para un invitado de un enlace compartido.

Usa una celda de Selección para una opción o Selección múltiple para varias. Busca opciones existentes o crea una nueva desde el menú. Abre «Editar opciones» desde una celda, o desde el menú del encabezado de una columna de Selección o Selección múltiple (haz clic en el nombre de la columna), para cambiar nombres o colores y después guarda el conjunto o cancela. Fecha, Personas, Páginas vinculadas y Casilla de verificación usan sus controles; Fecha de creación, Última edición, Creado por y Última edición por permanecen en solo lectura.

Las opciones nuevas reciben un color aleatorio de la paleta que aún no se usa en la columna, tanto si las creas desde una celda como en el diálogo de opciones. Una vez usados los diez colores, pueden repetirse. Puedes seguir eligiendo un color manualmente.

En «Editar opciones», arrastra el tirador situado al principio de una fila para reordenar las opciones. Con el teclado, pon el foco en el tirador, pulsa Espacio, mueve la opción con las flechas Arriba y Abajo y vuelve a pulsar Espacio para soltarla; Escape cancela. Usa la papelera de la fila para eliminar una opción. Guardar aplica los nombres, colores, orden y eliminaciones juntos; si eliminaste opciones, primero las enumera y pide confirmar con **Eliminar y guardar**. Una notificación ofrece entonces **Deshacer**, que recupera las opciones con los valores que las usaban. Una opción eliminada se retira de todas las entradas que la usan, incluidas las de la papelera; las demás opciones seleccionadas se conservan. Cancelar descarta los cambios del borrador.

Elige un día en Fecha. Para incluir una hora, activa Añade una hora y rellena Hora. El valor se guarda al editar y el selector permanece abierto. Los valores con hora se muestran en la zona horaria de tu dispositivo, incluida la medianoche. Al desactivar Añade una hora, el día mostrado se conserva como fecha sin hora. Los filtros de fecha coinciden con el día mostrado.

Una fecha puede repetirse, como la fecha límite de una incidencia. En el selector de fecha, elige **Recurrente** en lugar de **Una vez** y después un ritmo: cada día, semana, mes o año, o **Personalizado** para un paso de varias unidades, como cada 2 semanas o cada 3 meses. También puedes escribir la fecha o el ritmo en el campo de la parte superior del selector, como [para una fecha límite](/docs/issues#typed-dates). La celda muestra un icono de repetición y la próxima ocurrencia, que avanza sola cuando el día ha pasado; la ordenación y los filtros usan esa ocurrencia. Elige **Una vez** para volver a tener una sola fecha.

![Vista previa del componente Editar opciones con estados en español, tiradores de arrastre, papeleras y la explicación de la eliminación.](/documentation/es/database-options.webp)

![Vista previa del selector de fecha, con el campo para escribir una fecha sobre el 24 de julio de 2026 seleccionado, Añade una hora activado y Hora en 02:00 AM.](/documentation/es/database-date-time.webp)

### Abrir, seleccionar e insertar entradas {#entry-actions}

El contenido de una entrada vacía muestra un texto indicativo para localizar el área de escritura. La duplicación desde las acciones de una fila o una selección de varias filas pide confirmación antes de crear las copias. Mover las entradas a la papelera también pide confirmación y permite recuperarlas, sin eliminarlas definitivamente.

Abre una entrada para editar su página completa en un panel flotante. «Ampliar» la abre como página completa cuando terminan los guardados pendientes del documento. En el teléfono, ese botón se llama **Abrir**. Si fallan, el panel permanece abierto para resolverlo. El encabezado del panel también tiene el menú **Opciones de la página** (`…`) de la entrada, entre «Ampliar» y cerrar; mover la entrada a la papelera desde ahí cierra el panel y deja la tabla en su sitio. Una entrada vacía sigue en la base hasta que la elimines.

Usa las casillas de las filas para seleccionar y Shift-clic para un intervalo. La descripción emergente de cada casilla indica **Seleccionar** o **Deseleccionar**. La casilla del encabezado (**Seleccionar todas las entradas**, o **Deseleccionar todo** cuando todas lo están) muestra un guion mientras solo una parte de las entradas está seleccionada y una marca cuando lo están todas; al hacer clic en ella desde una selección parcial, se seleccionan todas las entradas. Pasa el puntero sobre una fila para mostrar su margen: el tirador abre el menú de la entrada y permite reordenar entradas en orden manual, y el + inserta debajo de la entrada; Option/Alt inserta encima. La inserción adyacente quita los filtros de la vista activa para que se vea la nueva entrada. Las entradas marcadas abren la barra de selección flotante: elige **Acciones**, o pulsa Command+K en macOS o Ctrl+K en otros sistemas, para convertirlas en incidencias, **Duplicar** o **Mover a la papelera**, cada una tras su confirmación, y **Pregúntale a Numo** abre Numo con todas las entradas marcadas en su contexto. En una pantalla táctil, las filas no tienen margen y sus casillas siguen visibles; la misma barra de selección actúa sobre las entradas marcadas, y mover una entrada hacia arriba o hacia abajo no está disponible allí.

El menú del tirador de una sola entrada empieza por **Abrir página** y después ofrece lo mismo que la barra lateral para cualquier página: **Añadir una subpágina**, **Añadir a favoritos**, **Copiar**, **Convertir en incidencia**, **Compartir…** y **Exportar**, seguidos de **Duplicar** y **Mover a la papelera**. Un lector ve **Abrir página**, **Copiar** y **Exportar**. Cuando el menú se aplica a varias filas seleccionadas, conserva **Duplicar** y **Mover a la papelera**.

Desde ese menú, el propietario o un Miembro puede elegir **Convertir en incidencia** para que Numo convierta esa entrada, su contenido y sus propiedades en una incidencia. La entrada permanece en la base de datos. Cuando el menú se aplica a varias filas seleccionadas, conviértelas desde **Acciones** en la barra de selección: una sola conversación con Numo crea una incidencia por entrada. La [guía de páginas](/es/documentacion/pages#promote-page-to-issue) describe las preguntas de Numo y qué hacer si la entrada no se puede guardar antes.

Una base de datos se comparte como una página, desde **Compartir…**, y sus entradas siempre se comparten con ella: no se ofrece **Incluir subpáginas**. Los visitantes leen la tabla y sus vistas. Un invitado que ha dado su nombre en un enlace en **Puede editar** edita la base de datos como una página: valores de las celdas, casillas de verificación, opciones de selección, entradas nuevas con **Nuevo** y columnas. Un valor que cambia un invitado lo indica como último editor, como «Nombre (invitado)». Un visitante con un enlace en **Puede leer** y un invitado con un enlace en **Puede comentar** obtienen la tabla de solo lectura descrita más abajo. Ningún invitado ve el historial de versiones ni la actividad, su panel solo muestra los comentarios, y a los invitados no se les ofrece seleccionar varias entradas para actuar sobre ellas a la vez. La [guía de páginas](/docs/pages#page-guests) describe los niveles de acceso y los invitados.

La solo lectura es estricta para quien no puede escribir, incluidos los Lectores del proyecto: las celdas no se abren, no se puede escribir nada y no hay menú de celda, botón **Nuevo** ni ajustes de columna. Ordenar, filtrar y buscar siguen funcionando. Al abrir una entrada, esta se muestra primero en el panel lateral, como en la aplicación, y **Ampliar** la abre a página completa.

### Vistas de la base de datos {#database-display}

Una base de datos muestra sus entradas mediante vistas, listadas encima de la tabla. Cada vista conserva su propia ordenación, su filtro y sus columnas ocultas, y todos los miembros del proyecto ven las mismas vistas. El propietario o un Miembro añade una vista con **Nueva vista** (+), que parte de la vista en pantalla, hace clic derecho en una vista para elegir **Cambiar el nombre de la vista** o **Eliminar vista**, y arrastra las vistas para reordenarlas. Cuando las vistas ya no caben en una fila, un desplegable las sustituye; su menú ofrece **Nueva vista**, **Cambiar el nombre de la vista** y **Eliminar vista**. Los cambios de ordenación, filtro y columnas se guardan en la vista activa para todos. Una base de datos conserva al menos una vista; antes de su primer cambio muestra la vista **Tabla** predeterminada. Los lectores cambian de vista y pueden ajustar una para sí mismos hasta que salen de la página. Tu navegador recuerda la última vista abierta; la búsqueda nunca se guarda. El orden manual se comparte con el árbol de páginas. Desplázate horizontalmente con un gesto de trackpad, Shift y rueda del ratón o la barra de desplazamiento de la parte inferior del área de contenido, que aparece mientras la tabla se desplaza. Una pantalla táctil no muestra esa barra: desliza la tabla con el dedo. Una vista previa de texto recortada no acorta el valor guardado. Las entradas con valores de columnas se pueden reordenar dentro de su base, pero no mover fuera de ella. Numo puede listar las vistas de una base de datos y, cuando se lo pides, crearlas, cambiarles el nombre, reordenarlas o eliminarlas (nunca la última), o cambiar su ordenación, sus filtros (todos o cualquiera), sus columnas ocultas y los cálculos bajo las columnas de Número. Si la base de datos aún no tiene una vista guardada, ese cambio guarda su vista predeterminada, como lo hace tu primer cambio. En la página de una base de datos, Numo entiende «una vista» como una vista de la base de datos, no del tablero de incidencias. El orden de las columnas no forma parte de una vista: pertenece al esquema de la base de datos. Los clientes de minddy MCP pueden gestionar las vistas de la misma manera.

Cuando Numo está disponible, la ventana **Nueva vista** incluye también el campo **Describe la vista a Numo (opcional)**. Escribe qué entradas quieres y en qué orden, por ejemplo «las entradas atrasadas que tengo asignadas, las más antiguas primero», y elige **Continuar**: la vista se abre con todas las entradas y Numo ajusta sus filtros, su orden y sus columnas en el panel de al lado. El nombre de la vista muestra un icono de carga hasta que llegan los cambios de Numo. Deja el campo vacío para configurar la vista por tu cuenta.

Abre **Ordenar por** para elegir una columna y después un sentido formulado según lo que contiene la columna: **De la A a la Z** o **De la Z a la A** para texto y personas, **Primera opción primero** o **Última opción primero** para una columna de Selección o Selección múltiple, que se ordena según el orden de sus opciones, **Menor primero** o **Mayor primero** para un número, **Más antiguo primero** o **Más reciente primero** para una fecha, **Sin marcar primero** o **Marcadas primero** para una casilla de verificación, y **De arriba abajo** o **De abajo arriba** para el orden manual. Las listas de columnas de **Ordenar por** y **Filtrar** muestran el icono del tipo de cada columna.

Arrastra el borde derecho del encabezado de una columna para ajustar su ancho; haz doble clic en ese borde para volver al ancho predeterminado. Bajo una columna de Número, pasa el cursor por la parte inferior de la tabla y elige **Calcular** para mostrar la **Suma**, el **Promedio**, el **Mínimo**, el **Máximo** o el **Recuento** de las entradas que conserva la vista. Los anchos y los cálculos se guardan con la vista, igual que su orden y sus filtros.

Abre **Filtrar** para crear una lista de condiciones con **Añadir un filtro**; **Quitar este filtro** elimina una. Cada condición elige una columna, una condición y un valor, y las condiciones dependen del tipo de columna. Texto ofrece contiene, no contiene, es, no es, está vacío y no está vacío. Número ofrece es, no es, mayor que, menor que, está vacío y no está vacío. Selección ofrece es, no es, está vacío y no está vacío. Selección múltiple, Personas y Páginas vinculadas ofrecen contiene, no contiene, está vacío y no está vacío. Fecha, Fecha de creación y Última edición ofrecen es el, está en el periodo, no está en el periodo, es posterior a, es anterior a, está vacío y no está vacío. Con está en el periodo o no está en el periodo, elige Esta semana, Este mes o Este año: la vista sigue el calendario, y la semana empieza el día que fijaste en **Primer día de la semana** de tus [preferencias de cuenta](/docs/accounts#preferences). No está en el periodo también conserva las entradas sin fecha. Creado por y Última edición por ofrecen es y no es, con un miembro del proyecto. Casilla de verificación coincide con **Marcada** o **Sin marcar**. Una condición sin valor todavía no filtra. Con dos o más condiciones, elige **Todos los filtros** para conservar las entradas que cumplen todas, o **Cualquier filtro** para las que cumplen al menos una. Una vista admite hasta 10 condiciones; una vista guardada antes con un solo filtro lo conserva.

Las vistas se actualizan en directo: una vista que crea o cambia un compañero de equipo o Numo aparece sin recargar la página. Mientras una base de datos no tenga ninguna vista guardada, haz clic derecho en su vista predeterminada para elegir **Cambiar el nombre de la vista**: al cambiarle el nombre se guarda como vista con nombre con los ajustes actuales, y **Eliminar vista** sigue sin estar disponible.

En un teléfono, elige una vista en el desplegable encima de la tabla; su menú ofrece **Nueva vista**, **Cambiar el nombre de la vista** y **Eliminar vista**. La barra de herramientas solo muestra la búsqueda, **Ajustes de la vista** y **Nuevo**. **Ajustes de la vista** abre una hoja con **Ordenar por**, **Filtrar** y **Columnas**, y cada una abre su propia hoja. La búsqueda despliega un campo bajo la barra de herramientas, con un botón para cerrarlo. La tabla ocupa todo el ancho, con filas más altas y casillas siempre visibles. Las celdas de texto y número se abren en una hoja inferior con un botón **Guardar**, como ya hacían las selecciones, las personas y las fechas.

Una base de datos abierta en el panel lateral, desde una mención, un enlace inverso, una página adjunta a una incidencia o un enlace en un comentario, también usa esta barra de herramientas compacta en el ordenador: el desplegable de vistas, cuyo menú ofrece **Nueva vista**, **Cambiar el nombre de la vista** y **Eliminar vista**, y después la búsqueda, **Ajustes de la vista** y **Nuevo**. La búsqueda abre un campo en una ventana emergente. **Ajustes de la vista** abre un menú: **Ordenar por** muestra las columnas y el sentido del orden en un submenú, mientras que **Filtrar** y **Columnas** abren cada uno su ventana emergente bajo el botón. La tabla se desplaza en horizontal dentro del panel, con su propia barra de desplazamiento. Una entrada abierta desde esa tabla ocupa su lugar en el panel; **Volver**, arriba a la izquierda del panel, regresa a la tabla, y **Ampliar** abre como página completa lo que muestra el panel.


![Entrada de demostración con descripción, duración 2.5, casilla marcada y selección vacía.](/documentation/es/database-entry.webp)

### Deshacer y rehacer {#database-undo}

Pulsa ⌘Z (Ctrl+Z en Windows y Linux) para deshacer tu último cambio en una base de datos, y ⌘⇧Z (Ctrl+Shift+Z) para rehacerlo. Esto incluye el valor de una celda, una columna añadida, renombrada, reordenada, convertida a otro tipo o eliminada, las opciones editadas, una entrada creada, duplicada, reordenada o movida a la papelera, y los ajustes de una vista: orden, filtros, columnas ocultas, anchos de columna y cálculos. Deshacer la eliminación de una columna o de una opción restaura los valores que eliminó. Un cambio aplicado a varias entradas seleccionadas se deshace en un solo paso.

El historial pertenece a la pestaña abierta y contiene tus propios cambios: se pierde al recargar la página y no incluye los cambios hechos por compañeros de equipo, Numo o un agente MCP. Mientras el cursor está en un campo de texto o en el cuerpo de una página, las mismas teclas deshacen lo escrito. Si otra persona cambió el mismo valor entretanto, la acción de deshacer se rechaza y la tabla muestra el valor actual.

## Cambiar el esquema de una base de datos con seguridad {#change-a-database-schema}

El arrastre de una columna empieza después de mover el puntero y se mantiene horizontal. El cursor de agarre aparece solo durante el arrastre; un clic normal sigue abriendo las acciones de la columna. Con el foco en el encabezado de una columna, Intro o Espacio abre sus acciones. Pulsa F8 para iniciar la reordenación, usa Izquierda o Derecha y pulsa Intro para confirmar o Escape para cancelar.

En Columnas, utiliza el control del ojo para mostrar u ocultar propiedades y arrastra el tirador de una fila de esa lista para reordenar las columnas. Con el teclado, pon el foco en el tirador, pulsa Espacio, mueve la columna con las flechas Arriba y Abajo y vuelve a pulsar Espacio para soltarla; Escape cancela. Haz clic o clic derecho en una cabecera para abrir su menú, por ejemplo para cambiar el nombre de la columna, o arrastra las cabeceras para reordenarlas. La columna con el nombre de la entrada permanece en primer lugar. Las opciones de Selección o Selección múltiple se pueden editar desde el menú de la celda o desde Columnas; sus nombres y colores se guardan juntos.

Ocultar una columna cambia las preferencias de visualización y conserva sus valores. Para eliminar una columna personalizada, elige **Eliminar columna** en el menú de su cabecera o su botón de papelera en Columnas; ambos piden confirmación. La eliminación borra sus valores en todas las entradas. Una notificación ofrece entonces **Deshacer**, y [deshacer](#database-undo) recupera la columna y sus valores mientras la página sigue abierta; pasado ese momento, la eliminación es definitiva.

### Convertir el tipo de una propiedad {#convert-column}

Elige Editar columna en una propiedad personalizada y selecciona el nuevo tipo. El diálogo convierte los valores existentes al guardar. Si algunos son incompatibles, la advertencia indica cuántas celdas quedarán vacías. Continúa solo si aceptas perder esos valores, o cancela para conservar el tipo anterior y todos los valores. Páginas vinculadas no se convierte en ningún otro tipo ni desde ningún otro: la conversión vacía todos los valores de la columna.

Al cambiar a Fecha de creación, Última edición, Creado por o Última edición por, los valores existentes se sustituyen por lo que minddy registra para cada entrada, y aparece una advertencia antes de hacerlo. Revisa entradas representativas después de la conversión, sobre todo cuando un número, una selección o una fecha puedan interpretarse de otra manera.

Numo y los agentes MCP leen y escriben las mismas columnas: pueden añadir las columnas de solo lectura, definir un formato de número y escribir una fecha recurrente, también con un paso de varias unidades como cada 3 meses. Las modificaciones del esquema realizadas por un agente utilizan la revisión actual de la base y un token de vista previa de la conversión. Los cambios simultáneos invalidan esa vista previa. Vuelve a leer el estado actual y a generar la vista previa en lugar de forzar una conversión antigua. Vaciar los valores incompatibles requiere una confirmación explícita.


![Advertencia de conversión: cambiar de Texto a Número borra una celda incompatible, con botones para cancelar o confirmar.](/documentation/es/database-conversion-warning.webp)

## Importar una base de datos con el contenido de sus entradas {#import-a-database}

Crea una base de datos sin columnas opcionales ni entradas existentes. En el aviso de la nueva base, elige **Importar una base existente**. Sube un ZIP de Notion en formato Markdown & CSV con subpáginas, un CSV de una base de datos o un archivo de base de datos de minddy. Si el archivo contiene varias bases, selecciona la que quieres importar.

Antes de confirmar, revisa los nombres y tipos de columna propuestos y después el número de páginas. Numo puede sugerir tipos a partir de una muestra pequeña si la asistencia de importación está configurada; también puedes establecer la correspondencia manualmente. Las propiedades de origen no compatibles se conservan como texto. Cuando una columna de números, fechas o casillas contiene un valor de otro tipo, la ventana lo indica con su fila y su columna. Puedes continuar y dejar esa celda vacía, o importar la columna como texto para conservar todos los valores. Un tipo que no corresponde a ningún valor de la columna bloquea la importación.

Una columna de fechas acepta días escritos `2026-01-15` y horas escritas `2026-01-15 21:52:08` o `2026-01-15T21:52:08`, con o sin zona horaria. Sin ella, la hora se lee en la zona horaria de tu dispositivo, así que la celda te muestra la hora escrita en el archivo.

Las fechas escritas con barras, como `15/01/2026` o `1/15/2026 9:52 PM`, se leen en un solo orden para toda la columna. Un número mayor que 12 solo puede ser un día, así que una fecha de ese tipo fija el orden. Cuando todas las fechas pueden leerse de las dos formas, como `03/04/2026`, elige **Día/mes** o **Mes/día** debajo de la columna; el orden de tu idioma aparece seleccionado. Una columna que mezcla los dos órdenes se propone como texto. Si eliges Fecha, selecciona el orden: las fechas que no lo siguen aparecen con los demás valores ilegibles. En una base de datos anidada en una entrada, las fechas que pueden leerse de las dos formas quedan como texto.

### Qué se conserva y qué debes comprobar {#database-import-result}

La importación incluye el contenido de las entradas, los documentos anidados y los archivos locales presentes en el archivo de importación. Un archivo de minddy también conserva el esquema exacto y los colores de las opciones, y reasigna los enlaces internos a páginas y archivos. Una columna de Páginas vinculadas conserva los vínculos a las páginas que trae el archivo y descarta los demás. Las personas pueden asociarse con miembros del proyecto de destino. Una exportación de Notion no contiene el esquema original, los colores de las opciones ni las definiciones de las fórmulas; esa información ausente no se puede recuperar.

Los archivos tienen un límite de 20 MB comprimidos, 50 MB descomprimidos, 1.000 páginas y 100 adjuntos. Cada adjunto mantiene el límite de 20 MB de los archivos de página. La escritura de la base de datos es transaccional. Reintentar el mismo intento en el diálogo abierto mantiene su identificador de solicitud, por lo que un intento ya completado se devuelve sin duplicar filas. Cargar otro archivo o abrir un diálogo nuevo puede crear un intento distinto. Si el resultado de red es incierto, examina el destino antes de empezar de nuevo; una base ya poblada deja de cumplir el requisito de destino vacío.

Tras una importación correcta, comprueba algunas entradas, sus valores, las páginas anidadas y los adjuntos. Conserva el archivo original hasta terminar esta revisión. Si la importación falla, lee el primer error y corrige el formato o la correspondencia antes de reintentarlo. No rellenes manualmente la base de destino dando por hecho que después seguirá cumpliendo el requisito de estar vacía.


![Revisión de un CSV local: dos páginas de entradas y dos columnas, con el botón Importar base de datos.](/documentation/es/database-import-review.webp)


## Rutinas para nuevas entradas {#entry-routines}

El propietario del proyecto puede elegir esta base como desencadenante en [Rutinas](/docs/scheduled-routines#conditions). Las condiciones usan las propiedades tipadas de la entrada. Una entrada vacía puede esperar a que se rellenen. Creación, duplicación, importación de base y traslado permitido hacia la base cuentan como llegadas; restaurar no. Eliminar una propiedad referenciada o cambiar su tipo requiere corregir el filtro de la rutina.
