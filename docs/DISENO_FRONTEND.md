# Diseño de ICIC Intelligence

La dirección del portal público se actualizó con `frontend-client-design` el 18 de diciembre
de 2026. Su tema y composición quedan aislados del administrador. La cabecera fotográfica,
búsqueda, categorías, filtros con URL, grid comercial y ficha editorial sustituyen la presentación
pública anterior; los contratos de registro y los servicios se conservan. Recursos y derechos:
[fotografías del portal](RECURSOS_PORTAL.md). La bitácora registra implementación y verificaciones.

Dirección vigente: precisión editorial y herramienta empresarial contemporánea. Sustituye las referencias visuales anteriores. Este rediseño se realizó sin consultar prototipos de Figma, conservando los servicios, las rutas y los contratos del proyecto.

## Administración: dirección vigente (22 de diciembre de 2026)

El panel sigue el skill `frontend-design`. Esta sección sustituye, para el administrador, lo que
se indica más abajo sobre color, tipografía, shell y composición; el portal conserva su tema.

- **Tema:** tokens en `:root` de `src/app/globals.css`. Los valores del portal viven en
  `body:has(.public-portal)` del mismo archivo. `muted` ahora es una superficie; el texto
  secundario usa `text-muted-foreground`.
- **Tipografía:** Instrument Sans variable desde npm. Inter queda solo para el portal.
- **Estilos del panel:** `src/components/admin/admin.css`.
- **Menú por trabajo:** Inicio, Atención (Interesados, Inscripciones, Pagos) y Programación
  (Calendario, Cursos y ediciones). Lo que se crea desde cualquier lugar está en **Crear**.
- **Barra de cupo:** `src/components/icic/barra-cupo.tsx`. Un asiento por celda y una marca en el
  mínimo para abrir. `Estado`, en la misma carpeta, muestra los estados con icono y texto.
- **Color:** un solo botón rojo relleno por vista; ámbar solo para lo que espera al equipo.

## Sistema visual

Un solo sistema de tokens en `src/app/globals.css`: lienzo #F6F7F9, superficies blancas, divisiones #E0E4E9, texto #192838, secundario #526071 y rojo #B52632 reservado para acciones principales y selección. Los controles usan borde #8793A2 y foco azul #325F91. Los nombres anteriores de tokens siguen como alias semánticos para conservar compatibilidad. Inter continúa mediante next/font; no se añadieron fuentes. Las dependencias de UI se detallan más adelante.

Espaciado sobre pasos de 4 px, controles de 40 px en escritorio y 44 px en móvil, radios de 8 px en controles y 10 px en superficies. Las tablas alinean cifras a la derecha y utilizan números tabulares. Los estados conservan etiquetas textuales.

El recurso oficial es `public/ICIC.png`: PNG de 1080 × 437 px con fondo transparente; su texto es negro, así que va siempre sobre superficie clara. En zonas oscuras (menú del panel y pie del portal) se usa `public/ICIC-emblema.png`, solo el óvalo, sin recuadro. `InstitutionalLogo` lo sirve con next/image desde /ICIC.png, sin recortes, filtros ni alteración de proporciones. El shell mantiene el logo completo en escritorio y móvil; el portal reutiliza el componente.

## Shell y navegación

Sidebar claro de 236 px, navegación por tareas y selección discreta con marca lateral. Se distinguen las rutas operativas de los módulos en preparación; esta distinción expresa disponibilidad y no es autorización. Header de 56 px con contexto, breadcrumbs para páginas internas y acceso real al portal.

El menú móvil utiliza Sheet de shadcn/ui sobre Radix Dialog, con título y descripción accesibles, foco inicial, Escape, retorno al disparador y bloqueo/restauración del scroll. Se cierra al navegar o al alcanzar el ancho de escritorio. Se conserva el enlace para saltar al contenido, foco visible y prefers-reduced-motion.

## Composición de las pantallas

- **Dashboard:** encabezado Operación con periodo real, franja compacta de métricas, tabla de ediciones como bloque principal y rail secundario de meta, pendientes y sesiones. Programación y Demanda por curso son vistas distintas. Los estados vacíos ofrecen acciones reales; no hay tendencias inventadas.
- **Cursos y Ediciones:** búsqueda/filtros, cantidad, tabla y paginación en una superficie compartida. Acciones visibles por fila, nombres completos y filtros persistidos por las consultas existentes. Las tablas pueden desplazarse dentro de su región sin ensanchar la página.
- **Solicitudes:** periodo, resumen dividido entre cursos del catálogo y temas externos, tabla de solicitudes individuales e historial. Se mantienen las personas únicas y los grupos excluyentes definidos por el backend.
- **Formularios:** ancho de lectura limitado, divisores y agrupación semántica. El formulario de curso utiliza fieldsets y leyendas. Se conservan campos, ayudas, errores asociados, resumen, foco al primer error, valores capturados, validación del servidor y bloqueo de doble envío.
- **Calendario:** cuadrícula mensual real y Agenda, anterior/siguiente, Hoy, salto al mes, filtro de capacitación y detalle diario. La actualización visual no cambia el modelo de fechas ni las sesiones. Mes, selección y foco se distinguen sobre superficies claras.
- **Portal:** conserva su shell independiente, logo y oferta real; el encabezado editorial y los controles comparten tokens. No expone navegación administrativa.

## Componentes y arquitectura

Se reutilizan Button, Input, Select, Textarea, Card, Badge, PageHeading, StatusBadge e InstitutionalLogo. DataTable aporta caption y región de desplazamiento identificada y accesible con teclado. FormSection proporciona fieldset, legend y agrupación de campos.

### shadcn/ui en administración

`components.json` configura el estilo new-york, Tailwind 4 y aliases existentes. Los componentes
se incorporaron desde el [registro oficial new-york-v4](https://ui.shadcn.com/r/styles/new-york-v4/calendar.json),
sin reinicializar el proyecto ni reemplazar el tema. Fuentes: `button`, `input`, `textarea`,
`native-select`, `card`, `badge`, `table`, `checkbox`, `sheet`, `tabs` y `calendar` del mismo registro.
El aviso MIT se conserva en `THIRD_PARTY_NOTICES.md`.

Dependencias fijadas: `radix-ui` 1.9.0, `react-day-picker` 10.0.3 y `date-fns` 4.4.0.
Las primitivas se mantienen como código del proyecto en `src/components/ui`. Button conserva
sus variantes y `asChild`; los componentes de tabla se usan en dashboard, cursos, ediciones y
solicitudes. DataTable conserva su API y región accesible. `Select` de `input.tsx` reexporta
NativeSelect para mantener `name`, `onChange`, opciones nativas y contratos FormData/GET.
Checkbox conserva los nombres y el valor `on` de los formularios existentes.

Los alias de shadcn para input, ring, secondary, accent, destructive y popover apuntan a los
tokens ICIC. El token legado `muted` sigue representando texto: las superficies nuevas usan
`surface-muted`. Se evita introducir otra paleta o el aspecto predeterminado del kit.

El calendario administrativo utiliza [Calendar de shadcn/ui](https://ui.shadcn.com/docs/components/radix/calendar),
con celdas que añaden las sesiones y el detalle diario existente. Tabs conecta Mes y Agenda
con sus paneles. La selección de días y teclado conserva los filtros y navegación del módulo;
se utiliza `America/Mexico_City`, semana de lunes a domingo y el día actual recibido del servidor.
La cuadrícula compartida se encuentra en `SessionMonthCalendar`; el calendario público también
utiliza Calendar y Tabs, con sus consultas, reglas de visibilidad y enlaces públicos existentes.
El portal conserva su shell y sus flujos independientes.

### shadcn/ui en el portal del cliente

`PublicShell` mantiene cabecera horizontal, logo oficial `/ICIC.png`, navegación exclusivamente
pública y pie de servicio. El menú móvil utiliza Sheet a la derecha; se cierra al navegar,
con Escape o al alcanzar el ancho de escritorio y devuelve el foco a su disparador.
Las variantes de navegación y las superficies del portal se ajustan en `src/components/portal/portal.css`,
bajo clases propias, sin reproducir el sidebar ni las herramientas administrativas.

El catálogo compone Card, CardHeader, CardContent y CardFooter para las actividades, con Badge,
Button, Input y NativeSelect. Conserva búsqueda, categorías, fechas, tarifas y enlaces por edición.
Se distinguen «Sin coincidencias» y ausencia de oferta; limpiar filtros no modifica registros.

El registro compone Card y Checkbox con los campos shadcn existentes. Se conservan los nombres
FormData, la clave request_id, la edición elegida, la Server Action, Zod, RPC y respuesta genérica.
El Checkbox envía el mismo valor on; los valores devueltos restauran su selección después de una
validación fallida. El foco utiliza el ID del control visible, incluyendo Checkbox, en lugar del
input auxiliar de Radix. Los errores permanecen asociados y el envío anuncia progreso.
La confirmación sigue expresando interés, sin inscripción confirmada, cobro ni reserva de cupo.

Mes/Agenda utiliza Tabs y la cuadrícula Calendar compartida; conserva detalle por fecha, filtro
por capacitación, salto al mes, Hoy, flechas, Inicio/Fin y navegación de mes con RePág/AvPág.
Se mantienen America/Mexico_City y las consultas separadas por contexto. No se añadieron dependencias.
En 320 px el salto al mes se apila para mantener legible la fecha; comentarios conserva 96 px
de altura mínima. La revisión visual y las comprobaciones funcionales están en BITACORA.

Los módulos conservan su lógica de dominio. No se migró el stack ni se sustituyeron servicios. El dashboard sigue consultando Supabase con sus límites existentes. El programa base de enero de 2027 incluye nueve actividades en planeación, con 34 sesiones; la oferta visible depende de su habilitación y del estado del catálogo. Las capturas administrativas adicionales se conservan. Interés, preinscripción, confirmación y pago siguen siendo conceptos diferentes.

Los calendarios usan America/Mexico_City y límites UTC. El público consulta exclusivamente su oferta habilitada y mantiene enlaces públicos. No se cambió la publicación, aprobación de ediciones, tarifas, cupos o reglas de IVA.

## Verificación y límites

La segunda pasada visual revisa escritorio y móvil, textos largos, tablas, navegación y validación de formularios. Los resultados técnicos y de navegador del hito se registran en docs/BITACORA.md.

Autenticación, sesiones y roles permanecen aplazados. Se conservan RLS, claves solo en servidor, guardias local/DEV y acceso por loopback. No se ejecutan migraciones ni se envían mensajes o registros de negocio durante las pruebas de presentación. Los módulos en preparación siguen pendientes de desarrollo funcional.


## Eliminación de cursos

El listado incluye una papelera con nombre accesible por curso; la edición ofrece también
«Revisar y eliminar curso». Ambas acciones abren una página dedicada de revisión, sin borrar
por el simple hecho de navegar. La identidad del registro y sus relaciones preceden a los controles.
En móvil, los datos se apilan y los identificadores largos pueden partirse sin desbordar la página.

La variante destructive de Button utiliza el token danger. Escribir ELIMINAR y marcar la aceptación
habilitan la acción; el envío muestra progreso y evita duplicados. El servidor repite las validaciones
y el borrado se bloquea cuando hay relaciones, incluidas las archivadas. Los errores son persistentes
y reciben foco; «Volver a revisar» recarga los datos. Solo una respuesta correcta del servicio conduce
al catálogo con resultado de eliminación. La migración y sus pruebas se documentan en README y BITACORA.

## Eliminación de ediciones

Solo los borradores tienen una acción para revisar su eliminación. La pantalla muestra el curso,
el periodo, las fechas, las sesiones y tarifas que se quitarían, además de todas las relaciones
que bloquean el borrado. Solicitudes, ofertas, órdenes, inscripciones, pagos, asistencia, referencias
desde otras ediciones o historial impiden eliminar. Los demás estados se conservan como historial.
La operación es transaccional, confirma el identificador y la revisión, y no usa borrado en cascada;
una constancia técnica permanece después de quitar la edición y sus sesiones/tarifas.


## Generación de sesiones

Dentro de Sesiones y horarios se incorpora un bloque desplegable de generación con horario común.
Reutiliza dateKey y dayLabel del calendario y los campos/botones del sistema visual.
Ofrece rango con Checkbox para días de la semana o Calendar mensual en modo multiple,
selección anunciada en la cuadrícula, nombres completos de fecha en español y foco visible.
La navegación del selector queda acotada al periodo de la edición. Los días seleccionados usan una superficie neutra oscura
y texto blanco; el resultado y los errores se anuncian en contexto.

El horario se conserva en hora local hasta la validación/conversión del servidor existente.
La generación añade al formulario, omite duplicados exactos, impide traslapes y mantiene la edición
individual. El guardado sigue siendo explícito. En móvil se apilan fechas y horas; la cuadrícula
mantiene siete columnas con objetivos separados y controles accesibles por teclado.
En anchos pequeños las celdas comparten el ancho disponible y conservan altura de 44 px;
la anchura compacta evita recortes y desbordes de las siete columnas.
