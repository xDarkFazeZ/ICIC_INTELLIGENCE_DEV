# Diseño de ICIC Intelligence

Dirección vigente: precisión editorial y herramienta empresarial contemporánea. Sustituye las referencias visuales anteriores. Este rediseño se realizó sin consultar prototipos de Figma, conservando los servicios, las rutas y los contratos del proyecto.

## Sistema visual

Un solo sistema de tokens en `src/app/globals.css`: lienzo #F6F7F9, superficies blancas, divisiones #E0E4E9, texto #192838, secundario #526071 y rojo #B52632 reservado para acciones principales y selección. Los controles usan borde #8793A2 y foco azul #325F91. Los nombres anteriores de tokens siguen como alias semánticos para conservar compatibilidad. Inter continúa mediante next/font; no se añadieron fuentes ni dependencias.

Espaciado sobre pasos de 4 px, controles de 40 px en escritorio y 44 px en móvil, radios de 8 px en controles y 10 px en superficies. Las tablas alinean cifras a la derecha y utilizan números tabulares. Los estados conservan etiquetas textuales.

El recurso oficial es `public/ICIC.jpg`: JPEG de 353 × 143 px, blanco opaco. `InstitutionalLogo` lo sirve con next/image desde /ICIC.jpg, sin recortes, filtros ni alteración de proporciones. El shell mantiene el logo completo en escritorio y móvil; el portal reutiliza el componente.

## Shell y navegación

Sidebar claro de 236 px, navegación por tareas y selección discreta con marca lateral. Se distinguen las rutas operativas de los módulos en preparación; esta distinción expresa disponibilidad y no es autorización. Header de 56 px con contexto, breadcrumbs para páginas internas y acceso real al portal.

El menú móvil conserva diálogo nativo, foco inicial, Escape, retorno al disparador y bloqueo/restauración del scroll. Se conserva el enlace para saltar al contenido, foco visible y prefers-reduced-motion.

## Composición de las pantallas

- **Dashboard:** encabezado Operación con periodo real, franja compacta de métricas, tabla de ediciones como bloque principal y rail secundario de meta, pendientes y sesiones. Programación y Demanda por curso son vistas distintas. Los estados vacíos ofrecen acciones reales; no hay tendencias inventadas.
- **Cursos y Ediciones:** búsqueda/filtros, cantidad, tabla y paginación en una superficie compartida. Acciones visibles por fila, nombres completos y filtros persistidos por las consultas existentes. Las tablas pueden desplazarse dentro de su región sin ensanchar la página.
- **Solicitudes:** periodo, resumen dividido entre cursos del catálogo y temas externos, tabla de solicitudes individuales e historial. Se mantienen las personas únicas y los grupos excluyentes definidos por el backend.
- **Formularios:** ancho de lectura limitado, divisores y agrupación semántica. El formulario de curso utiliza fieldsets y leyendas. Se conservan campos, ayudas, errores asociados, resumen, foco al primer error, valores capturados, validación del servidor y bloqueo de doble envío.
- **Calendario:** cuadrícula mensual real y Agenda, anterior/siguiente, Hoy, salto al mes, filtro de capacitación y detalle diario. La actualización visual no cambia el modelo de fechas ni las sesiones. Mes, selección y foco se distinguen sobre superficies claras.
- **Portal:** conserva su shell independiente, logo y oferta real; el encabezado editorial y los controles comparten tokens. No expone navegación administrativa.

## Componentes y arquitectura

Se reutilizan Button, Input, Select, Textarea, Card, Badge, PageHeading, StatusBadge e InstitutionalLogo. DataTable aporta caption y región de desplazamiento identificada y accesible con teclado. FormSection proporciona fieldset, legend y agrupación de campos.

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
Reutiliza monthDays y dayLabel del calendario y los campos/botones del sistema visual.
Ofrece rango con días de la semana o calendario mensual multiselección con botones aria-pressed,
nombres completos de fecha y foco visible. Los días seleccionados usan una superficie neutra oscura
y texto blanco; el resultado y los errores se anuncian en contexto.

El horario se conserva en hora local hasta la validación/conversión del servidor existente.
La generación añade al formulario, omite duplicados exactos, impide traslapes y mantiene la edición
individual. El guardado sigue siendo explícito. En móvil se apilan fechas y horas; la cuadrícula
mantiene siete columnas con objetivos separados y controles accesibles por teclado.
