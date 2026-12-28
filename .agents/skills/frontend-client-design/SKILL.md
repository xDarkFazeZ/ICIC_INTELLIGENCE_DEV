---
name: frontend-client-design
description: Diseña y mejora el portal público de ICIC (lado del cliente), con catálogo, búsqueda, fichas de curso, registro de interés, calendario público, empresas y seguimiento. Úsala siempre que se toque algo visible en /cursos, /solicitudes, /empresas, /calendario o /mi-inscripcion, aunque solo se pida arreglar un texto o un estilo.
---

# ICIC Intelligence — Client Storefront Design

## Prioridades de diseño

Ante contradicciones visuales posteriores, aplica primero estos criterios. Conserva las reglas de negocio y accesibilidad.

- Comprueba dos recorridos: encontrar un curso por tema y fecha, y solicitar capacitación para una empresa. Conserva los filtros al volver.
- Prioriza búsqueda, categorías y tarjetas de curso. En móvil acerca los primeros resultados al buscador. Elimina anuncios sin contenido útil.
- Alinea fecha, modalidad, precio y acción en las tarjetas. En fichas distingue el curso de las ediciones disponibles. Explica el efecto real del registro antes de enviar.
- Reutiliza shadcn/ui y variables del proyecto. Usa texto oscuro, fondos claros y rojo institucional para la acción principal. Separa con espacio antes de añadir bordes. Suprime instrucciones que repitan el título o el botón.
- Revisa a 375 y 1280 px con teclado y puntero. Documenta qué recorridos se completaron y cuáles no se pudieron verificar.

## 0. Diseño vigente: tienda de cursos (25 de diciembre de 2026)

El usuario rechazó la versión minimalista y pidió cursos «como en Udemy», con los colores de la CMIC. Esta sección manda sobre las medidas, colores y composiciones de las secciones 3, 4 y 5. La referencia es el portal funcionando.

| Pantalla | Composición | Archivo |
| --- | --- | --- |
| Cabecera | Logotipo, buscador redondeado, enlaces y «Pedir información» | `public-shell.tsx` |
| Catálogo | Portada con foto y tarjeta blanca encima; tres temas con foto; categorías como pestañas; cuatro columnas de tarjetas; franja oscura para empresas | `course-catalog.tsx`, `course-card.tsx` |
| Ficha | Franja oscura con título y datos; tarjeta lateral con foto, precio y registro que sube sobre la franja | `live-views.tsx` (`CourseContent`) |
| Pedir información | Franja oscura, formulario y nota para empresas | `live-views.tsx` (`InterestContent`) |
| Empresas | Dos tarjetas: lugares en cursos abiertos o un grupo propio | `src/app/(public)/empresas/page.tsx` |
| Seguimiento | Tres pasos numerados | `src/app/(public)/mi-inscripcion/page.tsx` |

- **No inventes señales de tienda.** Sin estrellas, «más vendido», número de alumnos ni descuentos: el sistema no tiene esos datos.
- **Di lo que el sistema hace hoy.** La ficha dice «Inscribirme» y da folio: con costo es una preinscripción hasta validar el pago; sin costo inscribe al enviar. «Pedir información» solo registra interés. Ninguna cobra en línea ni aparta lugar.
- **La portada y los temas se ocultan al buscar,** para que los resultados queden arriba.
- **La tarjeta tiene un solo enlace,** en el título, que cubre toda la superficie. El precio va en negro.
- **Sin créditos de fotografías a la vista.** El usuario pidió quitarlos; el origen se conserva en `public/portal/photo-sources.json`.
- **Ancho de 80rem** y margen `--portal-gutter`. Los colores base están en `globals.css`; no los declares otra vez en `portal.css`.

Lo que un cambio visual debe conservar: nombres de campos y `request_id` de `InterestForm`, el foco en el primer error, los filtros en la URL y al volver del detalle, y los anclajes `#edicion-<id>` y `#interes-<id>`.

## 1. Mandato y alcance

Actúa como director de arte digital, product designer y frontend engineer senior. Diseña la experiencia pública de ICIC–CMIC Aguascalientes como un **storefront de capacitación profesional**: la facilidad de descubrimiento de una tienda departamental contemporánea, la claridad de un catálogo especializado y la credibilidad de una institución de la industria de la construcción.

No diseñes una landing page SaaS, un dashboard disfrazado, una plataforma de video bajo demanda ni un marketplace de vendedores. El objetivo es encontrar capacitación pertinente, comprender sus condiciones, registrar interés o preinscribirse y seguir una inscripción individual, sin una cuenta obligatoria en el MVP.

Principios, en orden:

1. Descubrimiento inmediato: buscador y oferta visibles desde el inicio.
2. Fotografía institucional y comercial, no decoración tecnológica genérica.
3. Composición editorial: pocos elementos, bien proporcionados, con jerarquía clara.
4. Transparencia: fechas, modalidad, tarifas y estados comprensibles y verdaderos.
5. Conversión sin fricción ni presión artificial; la preinscripción no es compra confirmada.
6. Accesibilidad, rendimiento, privacidad y mantenibilidad.

### Precedencia

- Esta skill se limita a las superficies públicas y del cliente, incluido el seguimiento por enlace individual. Para estas superficies reemplaza cualquier dirección visual anterior de `frontend-design` o de una skill pública previa.
- El panel administrativo conserva su propia skill. No modificar su layout, componentes específicos, rutas, tema ni operación como consecuencia del rediseño público.
- Compartir primitivas UI, recursos y tokens institucionales cuando convenga, pero aislar variantes visuales públicas mediante su layout y estilos acotados.
- **No reproducir las 14 pantallas originales de Figma.** El prototipo v2 de `docs/diseno/` sí es la referencia vigente. La arquitectura y las reglas de negocio sí lo son.
- Estas decisiones de arte son propuestas de implementación con libertad para refinarlas; no autorizan cambios a seguridad, contratos, requisitos institucionales o reglas comerciales.

## 2. Inspección antes de editar

1. Revisar `git status`, instrucciones del repositorio (`AGENTS.md` si existe), `package.json`, lockfile, `components.json`, estilos globales, configuración real de Tailwind, `src/app`, `src/components`, `src/modules`, servicios, tipos y documentación vigente.
2. Leer el contexto de arquitectura y las reglas RN-01 a RN-37 cuando correspondan. Distinguir lo documentado de lo implementado; el contexto v0.4.0 es una referencia de continuidad, no una prueba del estado actual.
3. Inspeccionar `public/`: identificar logo oficial ICIC, variantes, fotografía de instalaciones, aulas, instructores y materiales disponibles; comprobar rutas y formatos.
4. Identificar el layout público real, rutas, componentes existentes de shadcn/ui, mecanismos de datos y convenciones de pruebas. Reutilizar lo que funcione.
5. Revisar la experiencia actual en escritorio y móvil si hay navegador y entorno disponibles. Identificar los problemas concretos de composición antes de rediseñar.
6. Definir el plan de cambios por pantalla y preservar cambios ajenos. No reiniciar Next.js, reinstalar infraestructura, introducir un backend separado, migrar BD ni modificar producción para realizar un cambio visual.

## 3. Dirección artística: arquitectura, comercio y capacitación

La interfaz debe sentirse como un catálogo cuidadosamente curado de servicios profesionales. Una estética de blanco cálido, tipografía oscura, fotografías con carácter y acentos ICIC puntuales. Evita el aspecto de plantilla de IA.

### 3.1 Marca y fotografía

- Utiliza obligatoriamente el logo oficial ICIC disponible en `public/`, sin recrearlo, deformarlo, cambiar sus colores o asumir nombres de archivo.
- En el header, el logo tiene presencia limpia y conduce al inicio del portal. En el footer, repite la identidad con escala más discreta si procede.
- Busca fotografía real institucional como primera opción: fachada, aulas, capacitación técnica, planos, equipos, obra civil, profesionales, arquitectura y herramientas en uso.
- La imagen de fondo de la cabecera debe cubrir una sección horizontal, no todo el sitio ni la cuadrícula. Puede mostrar la institución con un recorte editorial y un degradado oscuro localizado o un overlay plano exclusivamente para legibilidad. Mantener el motivo principal visible.
- No colocar una imagen de fondo detrás de todas las tarjetas ni hacerlas translúcidas. La oferta debe leerse sobre una superficie clara y estable.
- Si faltan imágenes, usar un fallback visual deliberado de categoría, con proporción fija, o un recurso de demostración claramente identificado. No atribuir fotos de stock a las instalaciones o personas reales de ICIC. No descargar, hotlinkear ni generar imágenes sin derechos o autorización apropiados. Solicitar recursos oficiales al terminar si faltan; no bloquear el prototipo por ello.
- Usar `next/image` cuando sea adecuado; definir tamaños, proporciones y `sizes` reales, reservar espacio y optimizar archivos. No usar URLs remotas arbitrarias o de stock como dependencia de producción.

### 3.2 Paleta y tokens

Valores de partida propuestos, ajustables al logo real y al sistema existente, no una nueva identidad oficial:

| Rol | Color inicial |
|---|---|
| Fondo general | `#F8F8F6` |
| Superficie | `#FFFFFF` |
| Texto principal | `#18232C` |
| Texto secundario | `#58616B` |
| Marca / CTA principal | `#B52632` |
| Marca hover | `#95212B` |
| Azul profundo institucional | `#192838` |
| Borde neutro | `#E1E4E7` |
| Éxito | `#16734F` |

Los colores rojo, azul oscuro y verde parten de la identidad documentada; los neutros son una propuesta específica para el portal. Verificar contraste en todos los pares efectivos. No convertir todo en rojo: reservarlo para la acción primaria, selección o detalles de marca. Los estados requieren texto y no dependen solo del color.

Crear o reutilizar variables semánticas compatibles con shadcn/ui (`background`, `foreground`, `card`, `primary`, `muted`, `border`, `ring`, etc.) dentro del ámbito público. Si el proyecto usa OKLCH, respetar su formato. No sobrescribir globalmente el tema administrativo.

### 3.3 Tipografía y escala

- Una sans serif contemporánea: reutilizar la familia instalada si funciona (Inter, Geist u otra equivalente). Elegir una alternativa solo si hay motivo. No cargar varias familias por decoración.
- Titular hero: 42–60 px en escritorio y 30–40 px en móvil, escalado fluido y peso 600–700. Títulos de sección 26–34 px. Título de tarjeta 16–19 px. Texto general 15–16 px. Metadatos 13–14 px, sin comprometer legibilidad.
- Evitar exceso de mayúsculas, tracking exagerado, títulos enormes que empujen cursos fuera de vista y párrafos publicitarios vacíos.
- Jerarquía por tamaño, peso y espacio, no por etiquetas y recuadros en cada bloque.

### 3.4 Geometría

- Ancho de contenido orientativo 1280–1440 px; gutters 16 px móvil, 24–32 px tableta y 32–48 px escritorio.
- Escala de espacio coherente basada en múltiplos de 4/8 px. Secciones separadas por 40–64 px, tarjetas con 16–20 px de separación interna y grid con gap de 20–24 px (ajustar en móvil).
- Radios moderados, aproximadamente 8–12 px; no convertir todos los elementos en píldoras. Controles de búsqueda y CTA con geometría coherente.
- Bordes discretos, sombras muy leves si hacen falta. Sin glassmorphism, neón, blobs, gradientes decorativos, tarjetas flotantes ni iconos dentro de cuadrados de colores por sistema.

## 4. Layout público: storefront antes que landing

### 4.1 Header

Composición en escritorio: logo a la izquierda, navegación breve (Cursos, Solicitar capacitación, y opciones adicionales solo si existen), ayuda/contacto a la derecha. Si conviene al catálogo en páginas internas, integrar el buscador en el header; en home, el buscador principal pertenece al hero. Evitar duplicar dos barras grandes en el mismo viewport.

En móvil: logo, botón de menú accesible si es necesario y búsqueda a ancho completo visible en la portada. Usar `Sheet` para navegación si aporta claridad. Header sticky compacto opcional, sin tapar contenido ni foco.

Nunca mostrar botón Admin, acceso de empleados, login obligatorio del participante, carrito, favoritos, avatar ficticio ni iconos que no llevan a una función real. «Mi inscripción» no puede fingir una cuenta o permitir buscar información privada por folio: si aparece como ayuda, explicar que el acceso se recibe en el correo mediante enlace seguro.

### 4.2 Hero comercial — elemento principal

Diseñar una sección horizontal compacta de aproximadamente 280–360 px en escritorio, ajustable al contenido y la pantalla. En móvil, priorizar la lectura y no fijar una altura que recorte texto.

- Imagen institucional de fondo, composición cuidada y tratamiento de contraste. Alternativamente, utilizar un hero dividido texto/imagen si la foto disponible funciona mejor sin overlay.
- Titular breve, por ejemplo: «Encuentra tu próxima capacitación».
- Texto de apoyo de una línea o dos: «Cursos para profesionales y empresas de la industria de la construcción».
- Buscador ancho, de alto contraste, con icono Search, etiqueta accesible y placeholder como «Busca un curso, tema o herramienta…». Orientación 56–60 px de alto en escritorio; botón de buscar integrado o adyacente cuando beneficie la claridad. En móvil, permitir envío con teclado y limpiar consulta.
- Al buscar, actualizar el catálogo bajo el hero o navegar a la ruta real de catálogo con query params; llevar al encabezado de resultados de forma accesible cuando proceda. Nunca colocar un campo ornamental sin comportamiento.
- Sin dos CTA comerciales compitiendo, estadísticas ficticias, carrusel automático, ilustraciones abstractas, ni un hero de pantalla completa. El comienzo del catálogo debe quedar visible en un viewport típico de escritorio siempre que el tamaño y contenido lo permitan.

### 4.3 Descubrimiento y navegación del catálogo

Justo debajo del hero: navegación horizontal por categorías reales y disponibles, con «Todos» como opción. Ejemplos de demostración: Software y tecnología, Construcción, Seguridad, Costos y administración, Normatividad. No codificar estas taxonomías como oficiales si el catálogo utiliza otras. No inventar categoría sin registros para completar el diseño.

Después, barra del catálogo:

- Encabezado «Próximos cursos» o «Explora nuestras capacitaciones», según el conjunto mostrado.
- Conteo real de resultados y filtros visibles; sin datos, no inventar conteo.
- Filtros por categoría, modalidad y fecha/mes cuando existan datos; nivel o rango de precio solo si la fuente lo permite.
- Orden por fecha próxima de forma predeterminada para ediciones abiertas, con alternativas útiles solo si se implementan correctamente. Sin «más vendidos», «popularidad» ni recomendaciones personalizadas inventadas.
- Mantener filtros aplicados al volver del detalle. Representar query y filtros no sensibles en URL cuando sea compatible con el router, sin introducir datos personales.
- En escritorio, comenzar con toolbar horizontal para un catálogo mensual pequeño. Sidebar de filtros solo si el volumen real lo justifica. En móvil, `Sheet` o `Drawer` de filtros, botón con cantidad activa y acción «Limpiar filtros».

### 4.4 Grid comercial de cursos — obligatorio

Usar CSS Grid real y orden de lectura natural. Objetivo: 4 columnas en escritorio amplio, 3 en escritorio medio, 2 en tableta y 1 en móviles pequeños; permitir 2 en móviles anchos solamente si cada tarjeta conserva ancho y legibilidad suficientes. Usar breakpoints del proyecto y verificar tamaños reales, no dispositivos supuestos. Mantener altura visual coherente por fila, sin recortar información esencial.

En la home mostrar la oferta abierta como grid principal, no slider, lista vertical ni tabla. Si hay pocas ediciones, evitar placeholders simulando resultados o columnas vacías artificiales. Si el volumen crece, añadir paginación o «Ver más» funcional, conservando posición y filtros. No cargar toda la base innecesariamente.

Orden recomendado de una tarjeta:

1. Fotografía temática a proporción constante (preferencia 16:10), con recorte y fallback definidos.
2. Categoría o modalidad como metadato ligero; badge solo para un estado que importe (p. ej. lista de espera, si aplica), no decorar cada dato.
3. Nombre completo del curso, con jerarquía protagonista. Evitar truncarlo si impide distinguir cursos; detalle accesible con nombre completo.
4. Fecha o rango, modalidad y duración solo cuando estén respaldadas por la edición y sesiones. Mostrar como metadatos compactos, con iconos Lucide solo donde mejoren el escaneo.
5. Tarifa en MXN, transparente y etiquetada. Mostrar «Desde» solo si corresponde al mínimo de tarifas publicables y se explican los criterios en el detalle; si solo aplica a afiliados, indicarlo expresamente. No mostrar `$0` por ausencia de datos ni «Gratis» sin respaldo.
6. Acción «Ver curso» o «Ver detalles». La preinscripción se inicia desde la edición elegida; no inscribir accidentalmente desde una tarjeta sin contexto.

Usar `Card` o estructura semántica equivalente si es más natural, personalizada con Tailwind y primitivas de shadcn/ui. El enlace de título/imagen debe ser accesible; evitar controles interactivos anidados dentro de un enlace que abarque toda la tarjeta. Hover discreto: borde de contraste o imagen que escala ligeramente dentro de su propio recorte; nunca desplazar el layout. Focus visible y paridad de interacción con teclado.

No repetir etiquetas de marketing, estrellas, descuentos, precio tachado, cuenta regresiva ni «últimos lugares» falsos. No usar una tarjeta visual idéntica para cada sección del sitio: el grid sí es deliberadamente consistente; el hero, banners, detalle y formularios no deben parecer variaciones de esa misma caja.

### 4.5 Secciones complementarias

Una vez presentado el grid, incluir únicamente secciones que resuelvan necesidades reales:

- Banner editorial de solicitud: «¿No encuentras el curso que necesitas?», con CTA «Solicitar un curso». Dirigir a un flujo de interés real.
- Bloque de capacitación para empresas, con acceso a solicitud empresarial; distinguir lugares en cursos abiertos de capacitación cerrada.
- Footer sobrio con identidad, contacto institucional, aviso de privacidad y enlaces existentes/verificados. No inventar teléfonos, direcciones, redes, políticas o certificaciones.

No añadir automáticamente testimonios, FAQ interminables, rankings, beneficios con iconos, estadísticas institucionales, precios comparativos ni secciones de relleno. Si una sección no aporta descubrimiento, decisión o confianza verificable, eliminarla.

### 4.6 Wireframe de referencia (estructura, no plantilla rígida)

```text
┌──────────────────────────────────────────────────────────────────────┐
│ ICIC     Cursos    Solicitar capacitación                    Ayuda │
├──────────────────────────────────────────────────────────────────────┤
│                 FOTOGRAFÍA INSTITUCIONAL                            │
│          Encuentra tu próxima capacitación                          │
│          Cursos para profesionales y empresas                       │
│         [ Buscar curso, tema o herramienta…         Buscar ]       │
├──────────────────────────────────────────────────────────────────────┤
│ Todos    Software    Construcción    Seguridad    Administración    │
│ Próximos cursos                         Modalidad · Mes · Ordenar  │
│ N resultados                                                        │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐      │
│ │ Fotografía  │ │ Fotografía  │ │ Fotografía  │ │ Fotografía  │      │
│ │ Curso       │ │ Curso       │ │ Curso       │ │ Curso       │      │
│ │ Fecha · Mod.│ │ Fecha · Mod.│ │ Fecha · Mod.│ │ Fecha · Mod.│      │
│ │ Tarifa      │ │ Tarifa      │ │ Tarifa      │ │ Tarifa      │      │
│ │ Ver curso   │ │ Ver curso   │ │ Ver curso   │ │ Ver curso   │      │
│ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘      │
│                     Más cursos (si aplica)                         │
├──────────────────────────────────────────────────────────────────────┤
│ ¿No encuentras lo que buscas?                 Solicitar un curso  │
│ Capacitación empresarial                                           │
├──────────────────────────────────────────────────────────────────────┤
│ ICIC              Contacto · Privacidad · Ayuda                    │
└──────────────────────────────────────────────────────────────────────┘
```

Este esquema fija prioridades y jerarquía, no coordenadas, tipografías ni distribución final. Se permite innovar en composición sin sacrificar búsqueda y grid.

## 5. Ficha de curso y edición: experiencia de producto

Usar una ficha editorial, no un modal enorme ni un formulario como primera pantalla. Breadcrumb breve si aporta contexto. En escritorio, composición de dos columnas: contenido principal (aprox. 60–65%) y resumen de edición/preinscripción (35–40%). En móvil, orden natural de lectura, CTA accesible y sin overlays intrusivos.

- Presentar fotografía, título, descripción, a quién se dirige si hay datos, temario, instructor con información autorizada, modalidad, ubicación publicable, sesiones, fechas y horarios, duración y tarifas aplicables. No inventar requisitos, constancias, beneficios, instructor o acreditaciones.
- Si un curso tiene varias ediciones, elegir explícitamente la edición y actualizar resumen, sesiones, tarifa y CTA. El catálogo permanente (`courses`) no es lo mismo que la edición (`course_editions`); la preinscripción siempre referencia una edición concreta.
- CTA principal «Preinscribirme» cuando la edición sea pública, publicada, apta y acepte solicitudes. Mostrar «Registrar interés» si no hay edición adecuada; «Unirme a la lista de espera» cuando el servicio realmente lo admita y el cupo esté agotado.
- Mantener la acción de preinscripción visible en una columna sticky opcional que no bloquee navegación ni contenido; en móvil, barra inferior solo si no tapa campos, alertas o footer y contempla safe area.
- Presentar tarifas diferenciadas cuando correspondan (`afiliado`, `publico`, `estudiante`, `empresarial`, `otro`), con etiquetas comprensibles y total calculado según las reglas del servidor. No adjudicar afiliación ni FECAP desde el navegador.
- Los enlaces de sesiones virtuales privadas, datos internos, costos estimados y contactos no autorizados no forman parte del detalle público.

## 6. Formularios, preinscripción y seguimiento

Diseñar estos flujos con una estética transaccional y calmada, sin copiar un checkout de tarjeta bancaria.

### 6.1 Registrar interés o solicitar capacitación

- Formulario corto, con información condicionada al tipo de solicitante y la lógica vigente. Personas y empresas, cursos existentes o temas propuestos, preferencias de horario y nivel cuando correspondan.
- Para solicitudes empresariales, distinguir lugares en cursos abiertos de capacitación cerrada y recabar participantes, nivel, duración, instalaciones y documentación según RN-01–03 y el servicio existente.
- Si no hay resultados, vincular el tema buscado con un formulario de interés cuando sea posible, sin transferir información sensible en URL.
- Confirmar el registro solo al recibir respuesta válida del servicio. No confundir interés con preinscripción ni prometer que un curso será programado.

### 6.2 Preinscripción

- Mostrar resumen persistente de edición, fechas, modalidad y tarifa antes de enviar. Agrupar datos del participante, datos empresariales cuando apliquen, método de pago y consentimiento correspondiente.
- Preferir un formulario de una página bien dividido; usar pasos solo si la longitud real lo justifica, especialmente para empresas. Conservar campos al corregir errores recuperables. No guardar PII en localStorage por defecto.
- Métodos previstos: transferencia, efectivo y FECAP cuando corresponda. No agregar tarjeta, checkout externo, carrito, pasarela, cupones ni compra inmediata sin requerimiento aprobado.
- Mostrar «Enviar preinscripción» con estado de envío, protección contra doble clic y validación de servidor. El servidor controla publicación, cupo, duplicados, tarifas e idempotencia.
- Confirmación posterior: folio real devuelto, pasos para pago y consulta del estado si el servicio los proporciona, con mensaje inequívoco: «Tu preinscripción fue registrada. Tu lugar aún no está confirmado». No mostrar éxito, folio, correo enviado o lugar reservado antes de confirmación efectiva del backend.

### 6.3 Mi inscripción

- Acceso sin cuenta obligatoria mediante el enlace individual seguro previsto en la arquitectura. Nunca consultar expedientes usando únicamente folio, correo o teléfono; no convertirlo en perfil de usuario.
- Presentar resumen del curso, folio y tres estados independientes: inscripción (`preinscrita`, `lista_espera`, `confirmada`, `cancelada`); pago (`pendiente`, `por_validar`, `validado`, `rechazado`); respuesta de asistencia (`no_habilitada`, `por_confirmar`, `confirmada`, `no_asistira`). Traducir a etiquetas humanas sin alterar valores del dominio.
- Usar una línea de progreso solo si refleja etapas verificables; no convertir tres estados independientes en una única barra lineal engañosa.
- Carga de comprobante, cuando esté habilitada: selector de archivo con etiqueta, tipo/tamaño permitidos según backend, nombre, progreso real si se puede medir, error y reintento. No marcar recibido hasta guardar archivo y referencia. Bucket privado `comprobantes` a través del backend; nunca enlaces públicos.
- Permitir corregir evidencia rechazada y mostrar observaciones autorizadas. No sustituir el histórico de forma destructiva.
- Mostrar «Sí asistiré» y «No podré asistir» solo cuando la inscripción confirmada y el servicio permitan la respuesta; no asumir devolución ni cancelación por negativa. No confundir respuesta previa con asistencia efectiva.
- Para enlace inválido, vencido o revocado, mostrar ayuda segura sin revelar si existe un expediente o permitir enumeración. No indexar páginas privadas ni almacenar en caché compartida su contenido. No incluir tokens en analytics, logs, enlaces externos o mensajes persistidos; evitar fuga por referrer y configurar controles del servidor conforme a la arquitectura.

## 7. Sistema de componentes shadcn/ui — obligatorio

Utiliza los componentes de shadcn/ui como primitivas de interacción y accesibilidad, no como tema visual terminado. Tailwind define el layout y refinamiento comercial. No sustituir por MUI, Ant Design, Bootstrap, Chakra u otro kit paralelo.

| Necesidad | Base preferida |
|---|---|
| Búsqueda | Input + Button o Input Group si está disponible |
| Acciones | Button |
| Tarjetas | Card adaptada / article semántico con primitivas |
| Categorías y filtros | Toggle Group, Tabs solo si son paneles reales, Select, Checkbox, Radio Group |
| Navegación | Navigation Menu si aporta valor, Sheet para móvil |
| Filtros móviles | Sheet o Drawer |
| Orden y opciones | Select, Dropdown Menu |
| Formulario | Field/Form según versión, Label, Input, Textarea, Select |
| Temario desplegable | Accordion, si beneficia la lectura |
| Estados | Badge puntual, Alert, Skeleton, Empty si existe |
| Feedback | Sonner/Toast si está disponible, además de feedback inline persistente |
| Confirmación | Alert Dialog o Dialog cuando la operación lo requiera |
| Paginación | Pagination si es necesaria |
| Ubicación | Breadcrumb cuando ayude |

- Revisar `components.json` y `src/components/ui` antes de instalar. Añadir solo componentes faltantes compatibles con la versión actual y estilo existente. No sobrescribir componentes compartidos ni ejecutar inicialización de shadcn indiscriminadamente.
- Usar Lucide si está instalado; una sola familia de iconos, tamaño y stroke coherentes. Los iconos decorativos no deben anunciarse; controles de solo icono deben tener nombre accesible.
- Usar Zod para validación conforme a contratos existentes; aprovechar el manejo de formularios instalado. No introducir React Hook Form, un gestor global de estado ni otra dependencia por obligación si no es necesario.
- HTML semántico y CSS Grid/Flexbox para composición editorial; shadcn no exige encapsular todo en Card.
- Evitar alterar primitives compartidas para resolver un caso específico del storefront: preferir wrapper/variante pública.

## 8. Organización técnica propuesta

Mantener Next.js App Router + TypeScript + React + Tailwind + shadcn/ui, con Supabase PostgreSQL y servicios de aplicación existentes. La arquitectura v0.4.0 define monolito modular, SQL versionado y cliente Supabase, sin Prisma en ese MVP documentado; si el repositorio ha evolucionado, verificar la decisión vigente antes de tocar persistencia. El trabajo de diseño no requiere cambiar ORM ni base de datos.

Adaptar nombres al código real. Esta estructura es orientativa, no una orden de crear todos los archivos o rutas:

```text
src/
  app/
    (public)/
      layout.tsx
      cursos/
        page.tsx
        [slug]/page.tsx           # ejemplo, si no existe un contrato distinto
      solicitudes/
      mi-inscripcion/[token]/
    admin/                        # no modificar por este rediseño
  components/
    ui/                           # shadcn compartido
    public/                       # shell y piezas visuales transversales
      public-header.tsx
      public-footer.tsx
      catalog-hero.tsx
  modules/
    courses/
      components/                 # grid, cards, filtros, ficha de edición
    demand/                       # interés y solicitudes
    enrollments/                  # preinscripción y seguimiento
    payments/                     # carga/estado de evidencia cuando proceda
```

- Los grupos de ruta `(public)` no forman parte de la URL. Respetar rutas existentes; `/cursos`, `/solicitudes` y `/mi-inscripcion/[token]` son las rutas de referencia documentadas. No introducir rutas duplicadas solo por estética. Si existe `/`, decidir si reutiliza el catálogo o redirige conforme al diseño de navegación vigente.
- Server Components por defecto para lectura y estructura; Client Components únicamente donde se necesite interacción (búsqueda, filtros, formularios, menus). No convertir todo el layout a `use client`.
- Separar servicios, repositorios, esquemas, tipos y presentación; no colocar lógica de negocio compleja en `page.tsx`. Reutilizar los servicios disponibles; no realizar consultas privilegiadas desde componentes cliente.
- Definir un DTO público mínimo para cursos y ediciones: ID/slug necesario, título, descripción o resumen, categoría, nivel si existe, fechas, modalidad, datos publicables de sesiones, tarifas publicables, estado y disponibilidad calculada por servidor. No exponer modelos de BD completos. El SQL inicial no define campos de imagen en `courses` o `course_editions`: para el prototipo usar recursos locales mapeados deliberadamente por categoría/slug o un mecanismo existente; no añadir columna o migración sin aprobación.
- Buscar y filtrar usando el mecanismo que corresponda al volumen y contrato actual; tolerar acentos y mayúsculas si es viable, representar query params públicos, validar filtros, tratar resultados vacíos y evitar respuestas obsoletas. No filtrar datos privados solo en navegador.
- Formatear moneda con `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })`. Formatear instantes en `America/Mexico_City` y fechas de calendario sin desplazamiento por UTC. No calcular duración, disponibilidad o tarifa de manera engañosa en la UI.
- Datos ficticios identificados en DEV y separados de servicios reales. Adaptadores simulados deben declarar que lo son; no presentar un éxito de pago o correo ficticio como real.

## 9. Seguridad y reglas de negocio no negociables

- RN-03, RN-04, RN-10 y RN-11: solo ediciones públicas, autorizadas, publicadas y completas aptas para inscripción se ofrecen como tales; distinguir catálogo permanente de ediciones. No publicar borradores, ediciones empresariales privadas o información interna. Cursos activos sin edición pueden permitir interés. La publicación y disponibilidad deben venir de lógica validada del servidor.
- RN-13–16, RN-19–25 y RN-31: preinscripción, pago y confirmación son operaciones distintas. El servidor valida cupos, duplicados, precios y autorizaciones; nunca confiar en valores enviados por el cliente ni inferir reserva de cupo. Confirmación transaccional a cargo del dominio.
- RN-18 y RN-22: no exponer admin ni información privada; los enlaces individuales requieren token aleatorio, hash en BD, caducidad y revocación según diseño de seguridad.
- RN-17, RN-28 y RN-35–37: respetar consentimiento; no afirmar correo enviado hasta confirmación del servicio. Resend para avisos transaccionales cuando esté configurado; WhatsApp asistido Click to Chat, sin envío automatizado ni Twilio/Meta API en el MVP. Los fallos de correo no revierten inscripciones válidas.
- RN-26–27 y RN-30: respuesta de asistencia y registro efectivo no equivalen.
- RN-29, RN-32–34: PostgreSQL es fuente oficial; nada de Excel/Sheets como intermediario. Comprobantes en el bucket privado `comprobantes`; guardar referencias y metadatos, no binarios en PostgreSQL.
- No desactivar RLS, exponer service-role/secret keys, acceder a expedientes ajenos, agregar logs sensibles ni hacer cambios de permisos para que funcione la UI. El esquema inicial revoca acceso directo a anon/authenticated; respetar acceso cerrado y servicios autorizados.
- En prototipo sin autenticación: exclusivamente local/DEV y datos ficticios, siguiendo la sección 6.5 de continuidad. Mantener RLS, guardias servidor y Drive/Resend reales desactivados hasta autorización. No publicar el panel ni el prototipo inseguro. El aplazamiento de login no autoriza exposición.
- No inventar políticas institucionales sobre tarifas, IVA, FECAP, reembolsos, expiración de cupos, pagos parciales o accesos. Mostrar únicamente reglas implementadas y aprobadas; si una función aún no existe, identificarla como pendiente o deshabilitarla con explicación.

## 10. Interacción y estados completos

- Búsqueda: inicial, consulta activa, carga, resultados, sin coincidencias, error recuperable y limpieza. Debounce moderado cuando la consulta sea dinámica, sin bloquear envío por Enter. Evitar pérdida de foco, layout shift o conteos contradictorios.
- Carga de catálogo: skeletons con geometría de la tarjeta final, solo si hay latencia real; nunca un spinner gigante sin contexto.
- Catálogo vacío: diferenciar falta de oferta de falta de coincidencias. Ofrecer «Limpiar filtros» y/o «Solicitar un curso» según causa.
- Curso sin disponibilidad: indicar estado sin falsa urgencia; ofrecer interés o lista de espera solo si corresponde.
- Formularios: etiquetas persistentes, requeridos claros, error junto al campo, resumen si hay múltiples errores, manejo de envío pendiente y éxito real, conservación de datos y reintento cuando sea seguro.
- Error general: mensaje útil y acción de reintento o navegación. No mostrar trazas, claves, códigos internos ni datos privados.
- Movimiento: transiciones cortas (aprox. 120–220 ms), hover/focus discretos; respetar `prefers-reduced-motion`. No animar cada tarjeta al hacer scroll, usar parallax pesado, popups de marketing ni autoplay.

## 11. Responsive, accesibilidad y rendimiento

- Diseñar de forma mobile-first y comprobar al menos 360/390, 768, 1024, 1440 px. No introducir scroll horizontal accidental; verificar a 200% de zoom y texto largo.
- Objetivo WCAG 2.2 AA: contraste suficiente (4.5:1 texto normal, 3:1 texto grande y componentes cuando aplique), foco visible, orden de tabulación natural, etiquetas accesibles, errores asociados, estados no dependientes de color. Objetivo táctil cómodo de 44 px en controles principales, contemplar mínimos y excepciones WCAG.
- Un `h1` significativo por pantalla, jerarquía de headings, `main`, `nav`, `header`, `footer`, skip link si procede. Usar botones para acciones y enlaces para navegación. Restaurar foco después de cerrar diálogos; gestionar anuncios de resultados de forma no intrusiva.
- Fotos informativas con alt útil; decorativas con alt vacío o CSS. No incrustar texto necesario dentro de imágenes.
- Priorizar la imagen LCP del hero solo cuando sea realmente la principal, optimizar tamaño y formato; lazy-load imágenes fuera del viewport, reservar dimensiones. Evitar cargar librerías pesadas, videos o múltiples fuentes sin razón.
- Mantener metadata pública y URLs coherentes para SEO cuando corresponda; páginas privadas de seguimiento sin indexación y con caché segura. No prometer objetivos de rendimiento sin medición; si se puede medir, aspirar a LCP ≤ 2.5 s, INP ≤ 200 ms y CLS ≤ 0.1 en condiciones representativas.

## 12. Anti-patrones: detectar y corregir aspecto genérico de IA

Rechazar un resultado si se parece a cualquiera de estos casos:

- Landing de SaaS con hero gigante, pill «Plataforma de capacitación», texto centrado, dos CTA, tres métricas inventadas y tarjetas de beneficios antes de mostrar cursos.
- Dashboard con sidebar administrativo, KPIs, tablas o paneles de filtro sobredimensionados en la home.
- Cientos de chips, bordes redondos exagerados, degradado morado/azul, sombras suaves en todos los bloques, glassmorphism, bento grid arbitrario o emojis como iconografía institucional.
- Todas las secciones repiten título, descripción, icono coloreado y tres tarjetas idénticas.
- Catálogo que parece una lista de posters: carteles con texto incrustado, alturas incoherentes, fotos estiradas, títulos truncados y precios ilegibles.
- Barra de búsqueda ornamental, botones sin acción, estados falsos, enlaces sin destino, filtros que pierden selección, tarjetas que cambian de altura al pasar el cursor.
- Checkout de ecommerce literal (carrito, descuentos, urgencia, reseñas, pasarela) que contradice el flujo de ICIC.

Antes de finalizar, haz una segunda pasada de dirección de arte: reduce ruido, mejora escala tipográfica y recortes fotográficos, revisa alineaciones, elimina contenedores redundantes y confirma que la página parezca un catálogo de ICIC, no una demo de componentes.

## 13. Flujo de implementación y criterio de finalización

Para un rediseño completo del portal, avanzar por cortes verificables:

1. Auditar interfaz y arquitectura actual; definir tokens públicos y recursos fotográficos utilizables.
2. Implementar o mejorar el shell público, hero con buscador, navegación por categorías, toolbar y grid funcional con estados. Esta es la prioridad visual inicial.
3. Refinar la ficha del curso y elección de edición.
4. Aplicar el sistema a interés, solicitudes, preinscripción y seguimiento según alcance solicitado y servicios disponibles. No rehacer módulos que no estén incluidos en la tarea.
5. Revisar en tamaños representativos, teclado, formularios, contraste, búsqueda, filtros, navegación atrás, imágenes y escenarios de vacío/error. Usar navegador o capturas solo si están disponibles. No afirmar revisión visual que no se realizó.
6. Ejecutar las verificaciones pertinentes del repositorio. En el proyecto documentado, desde PowerShell:

```powershell
npx next typegen
npm run lint
npx tsc --noEmit
npm run build
```

   Confirmar scripts reales y dependencias instaladas antes de correr comandos. Si hay pruebas de Vitest/Playwright u otras, ejecutar las relacionadas; no asumir que están instaladas. Si Jenkins local está apagado, reportarlo y no afirmar CI exitosa. No alterar el pipeline, hacer push, ejecutar migraciones o desplegar sin autorización.

7. Entregar resumen breve: cambios visuales, archivos tocados, comportamiento real, pruebas ejecutadas y resultado, decisiones de diseño, pendientes y limitaciones. Actualizar bitácora de continuidad cuando proceda, sin secretos.

### Definition of Done

- [ ] Logo oficial y fotografía institucional utilizada o fallback honesto, sin inventar imágenes/rutas.
- [ ] En home, búsqueda protagonista y cursos en cuadrícula visibles rápidamente; no hay diseño de landing genérica.
- [ ] Cada curso es escaneable, las tarifas y estados corresponden a datos disponibles y hay una acción útil.
- [ ] Diseño editorial limpio, consistente, con identidad ICIC y diferencias claras respecto al admin.
- [ ] shadcn/ui reutilizado, estilos públicos aislados, sin dependencia UI paralela ni duplicación innecesaria.
- [ ] Búsqueda, filtros, detalle y estados incluidos en el alcance funcionan; los servicios pendientes se declaran.
- [ ] Flujo real de interés/preinscripción/seguimiento conserva semántica del dominio, cuando se interviene.
- [ ] Responsive, teclado, foco, contraste y reduced motion revisados según herramientas disponibles.
- [ ] Sin regresiones conocidas en admin, seguridad, RLS, contratos ni persistencia; limitaciones documentadas.
- [ ] Lint, tipos, build y pruebas aplicables ejecutados o impedimentos explícitos.

**Regla final:** si hay conflicto entre una decoración y la capacidad de encontrar un curso, elige el curso. Si hay conflicto entre una interacción atractiva y la integridad del negocio, elige la integridad. Innova en composición, fotografía, tipografía y microinteracciones, no en reglas de negocio no autorizadas.
