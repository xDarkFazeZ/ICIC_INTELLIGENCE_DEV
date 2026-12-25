---
name: frontend-design
description: Diseña la administración de ICIC y componentes compartidos. Aplica a navegación, tablas, formularios, resúmenes y calendario operativo. Para el portal público consulta frontend-client-design.
---

# Frontend Design — ICIC Intelligence

## Prioridades de diseño

Ante contradicciones visuales posteriores, aplica primero estos criterios. Conserva las reglas de negocio y accesibilidad.

- Verifica tres recorridos desde cualquier módulo: registrar interés, programar una edición y consultar las sesiones de hoy.
- Agrupa destinos operativos en listas cortas. Reúne accesos globales en Crear y reserva una acción principal por vista. Evita enlaces duplicados y grupos de un solo destino.
- En tablas deja visibles búsqueda y filtros activos. Separa las acciones destructivas. En formularios conserva lo escrito ante errores e indica cómo corregir cada campo.
- En el calendario une sesiones consecutivas de una edición. Respeta interrupciones, cancelaciones y cambios de semana. Prueba solapamientos y acceso al detalle diario.
- Reutiliza shadcn/ui y variables del proyecto. Usa texto oscuro, fondos claros y rojo institucional para la acción principal. Separa con espacio antes de añadir bordes. Suprime instrucciones que repitan el título o el botón.
- Revisa a 375 y 1280 px con teclado y puntero. Documenta qué recorridos se completaron y cuáles no se pudieron verificar.

## 0. Diseño vigente: tablero institucional (25 de diciembre de 2026)

El usuario rechazó la versión minimalista («se me hace muy simple») y pidió un tablero con la estructura de Admindek, en rojo, blanco y gris de la CMIC. Esta sección manda sobre cualquier medida, color o composición distinta en el resto de esta skill. No vuelvas a la dirección minimalista.

- **Estructura:** menú lateral gris oscuro por grupos (`admin-shell.tsx`), barra superior blanca y contenido sobre lienzo gris claro. El menú se contrae y en teléfono abre como panel.
- **Todo vive en tarjetas blancas:** `.panel` para secciones con encabezado, `.collection-surface` para listas y `.stack` para apilarlas. No anides tarjetas.
- **Color:** tokens en `:root` de `src/app/globals.css`. Rojo `--primary` y `--primary-deep`, menú `--sidebar`, lienzo `--background`. Sin azul, verde ni morado decorativos.
- **Tablas:** `SmartTable` (TanStack) cuando la lista completa ya está en el cliente: ordena, oculta columnas, pagina y exporta CSV. Las listas que pagina el servidor usan `DataTable`.
- **Personas** con `Iniciales`; **estados** con `Estado`, en etiqueta sólida; **confirmaciones** con `Flash` (Sonner).
- **Gráficas** con Chart.js en `dashboard/components/charts.tsx`. Cada una responde una pregunta, trae «Ver datos» y usa datos reales. Rojo para la serie principal y gris para la secundaria.
- **Horas-hombre** = inscritos confirmados × horas de las sesiones. FECAP es cobertura y se muestra aparte de los ingresos.
- **Formularios nuevos** con React Hook Form y Zod en el cliente; la acción del servidor vuelve a validar.

## 1. Mandato de diseño

Actúa como product designer senior y frontend engineer. Construye una herramienta de trabajo que el personal de ICIC–CMIC Aguascalientes pueda utilizar varias horas al día. La interfaz debe tener criterio editorial, precisión, personalidad institucional y una experiencia operacional excelente. La modernidad surge de la composición, tipografía, ritmo, densidad, interacción y calidad de ejecución, no de efectos visuales de moda.

**Dirección de arte: precisión editorial + software empresarial contemporáneo.** La sensación buscada es la de un producto maduro, silencioso, ágil y cuidadosamente construido. Prioriza la claridad de Linear, la presentación de datos de Stripe Dashboard, la disciplina visual de Vercel y la organización de información de Notion como principios abstractos, no como plantillas, marcas o pantallas a reproducir. Desarrolla una identidad propia de ICIC.

### Independencia de Figma (decisión explícita del usuario)

- No abras, consultes, importes ni reproduzcas los prototipos previos de Figma. No necesitas plugins ni acceso a Figma para ejecutar esta skill.
- Las referencias visuales de Figma, incluida la pantalla 03 Dashboard, quedan sustituidas por esta dirección de diseño. Si el documento de continuidad aún exige consultarlas, esa instrucción visual queda sin efecto. Los requerimientos funcionales, las 37 reglas de negocio y los límites de seguridad siguen vigentes.
- El frontend existente sirve para entender rutas, componentes y comportamiento, no para perpetuar decisiones estéticas deficientes. Al recibir una solicitud de rediseño puedes cambiar su presentación de manera sustancial dentro del alcance solicitado, conservando contratos y funcionalidad.
- No traslades al producto la estética de una landing page promocional ni la apariencia predeterminada de un kit de componentes. No copies un producto externo ni su identidad. No es necesario navegar por referencias externas.

## 2. Antes de implementar

1. Inspecciona `git status`, `package.json`, lockfile, `src/app`, estilos globales, layouts, componentes, configuración de Tailwind y shadcn/ui (si existen), `public/` y documentación técnica relevante. Busca la implementación real, no la arquitectura aspiracional.
2. Identifica la tarea principal, frecuencia de uso, información indispensable, acciones, permisos, estados y situaciones de error. Revisa los tipos, servicios y reglas del módulo. No inventes funcionalidades para justificar una composición.
3. Define en pocas líneas una intención visual específica: jerarquía, composición, densidad, acento de marca y comportamiento responsive. Para un rediseño amplio, establece primero tokens, shell y un módulo representativo; evita cambiar todos los módulos de golpe sin una base visual comprobada.
4. Conserva las modificaciones ajenas y los flujos existentes. No reinicies el proyecto, cambies el stack, reinstales herramientas operativas, ni modifiques archivos fuera del alcance por conveniencia estética.

## 3. Lenguaje visual propio

### 3.1. Color: marca contenida y superficies neutras

Adopta un tema claro como dirección inicial. La siguiente paleta es la propuesta de diseño de esta skill, no una afirmación sobre el manual oficial de marca. El rojo institucional documentado permanece como acento; los otros valores son neutrales de interfaz propuestos. Si existe un manual institucional vinculante, respétalo. Si el repositorio ya dispone de tokens, intégralos o migra coherentemente los afectados; no crees dos sistemas paralelos.

| Token semántico | Valor inicial | Uso |
| --- | --- | --- |
| `background` | `#F6F7F9` | Lienzo de trabajo |
| `surface` | `#FFFFFF` | Tablas, formularios, paneles |
| `surface-muted` | `#F1F3F5` | Hover neutro y superficies secundarias |
| `foreground` | `#192838` | Texto principal, títulos |
| `muted-foreground` | `#526071` | Texto secundario y metadatos |
| `border` | `#E0E4E9` | Divisiones y contornos no esenciales |
| `control-border` | `#8793A2` | Límites de controles cuando sean necesarios para identificarlos |
| `primary` | `#B52632` | Acción principal, marca |
| `primary-hover` | `#98202A` | Hover de acción principal |
| `primary-foreground` | `#FFFFFF` | Texto sobre rojo institucional |
| `primary-subtle` | `#FBEEF0` | Selección contextual discreta |
| `focus-ring` | `#325F91` | Foco visible, independiente de hover |
| `info` | `#325F91` | Información no interactiva y series de datos cuando corresponda |
| `success` | `#16734F` | Éxito o estados efectivamente validados |
| `warning` | `#8A580A` | Advertencias y revisión pendiente |
| `danger` | `#A8202D` | Errores y acciones destructivas |

- Utiliza mayoritariamente superficies neutras. Reserva el rojo para una acción importante, un elemento activo o un detalle de identidad, no para teñir toda la página.
- Sidebar claro por defecto, separado por un borde de 1 px; no impongas una columna azul oscuro o negra por costumbre. No generes una versión oscura salvo solicitud o soporte previo que se deba conservar.
- No uses gradientes decorativos ni conviertas estados en un arcoíris. Diferencia marca, foco, selección, riesgo y error por contexto, texto y forma, no solo por color.
- Verifica contraste real de cada combinación (incluidas superficies de estado, disabled y gráficos), no asumas que un token garantiza accesibilidad. Objetivo WCAG 2.2 AA: texto normal 4.5:1, texto grande y elementos no textuales relevantes 3:1, según aplique. Los bordes decorativos pueden ser sutiles; los controles esenciales deben ser identificables.

### 3.2. Logo institucional

- Inspecciona `public/` y localiza el archivo real del logotipo oficial ICIC: nombre, formato, dimensiones, transparencia y variantes. No inventes rutas ni sustituyas el logo con letras o iconos generados.
- Incorpóralo en el encabezado del shell administrativo y en la cabecera del portal público, con tamaño y espacio de protección apropiados. Mantén reconocimiento en móvil y sidebar compacto; no recortes el logo para fabricar un símbolo. Usa una variante compacta oficial si existe, o conserva la marca visible en otra ubicación del shell.
- Respeta colores, proporciones y transparencia. No deformes, filtres, recolorees, sombres ni dupliques innecesariamente el recurso.
- Reutiliza un componente de marca existente o crea `InstitutionalLogo` si es útil. Usa dimensiones intrínsecas y `next/image` cuando sea adecuado; referencia archivos de `public/` desde la raíz de URL, sin el prefijo `public/`. Alt `ICIC` si aporta identidad; alt vacío si es redundante.
- Si no existe una variante adecuada o no encuentras el archivo, documenta el bloqueo; no inventes un logo.

### 3.3. Tipografía y microtipografía

La tipografía debe ser sobria, no ornamental. Usa Inter como punto de partida independiente de Figma, o conserva una sans serif moderna ya configurada si ofrece el mismo nivel de legibilidad. No instales fuentes adicionales sin justificación. Prefiere los recursos locales o el mecanismo de fuentes ya presente; evita introducir una dependencia de red que rompa CI.

| Elemento | Tamaño / interlineado orientativo | Peso |
| --- | --- | --- |
| Título de página | 26–30 / 34–38 px | 600–650 |
| Título de sección | 17–18 / 24 px | 600 |
| Texto de interfaz | 14 / 20 px | 400–500 |
| Texto de tabla | 13–14 / 20 px | 400–500 |
| Etiquetas y metadatos | 12–13 / 18 px | 400–500 |
| KPI principal (si aplica) | 30–36 / 38–44 px | 600 |

- Usa una sola familia de texto; no conviertas el panel en una revista tipográfica. Evita títulos gigantes, tracking excesivo, palabras enteras en mayúsculas y peso semibold en todo.
- Ajusta interlineado y longitud según el contenido. Usa `tabular-nums` en cifras, importes, porcentajes y horarios alineados en tablas.
- Alinea cantidades a la derecha, texto a la izquierda. Mantén el mismo criterio de decimales y unidades. No simules precisión que no existe.
- Redacta en español de México, con labels breves y verbos de acción. Ejemplo: «Nuevo curso», «Guardar cambios», «Revisar pago». Evita frases publicitarias, saludos redundantes, anglicismos innecesarios y descripciones obvias debajo de cada título.

### 3.4. Ritmo, bordes y profundidad

- Sistema de espaciado de 4 px con pasos habituales 4, 8, 12, 16, 20, 24, 32 y 40. Alinea contenido a una retícula compartida; no uses padding aleatorio por pantalla.
- Radios sugeridos: 6 px en controles compactos, 8 px en botones/campos, 10–12 px en paneles y diálogos. Reserva píldoras para estados compactos cuando beneficien la lectura; no redondees cada contenedor.
- Bordes de 1 px, divisiones claras y planos de superficie. Sombras nulas o discretas en contenido normal; elevación más perceptible en menús, popovers y diálogos cuando sea útil distinguir capas.
- Usa espacio negativo para jerarquía, no para vaciar el área de trabajo. Deja que tablas, listas y formularios compartan una superficie en vez de envolver cada pieza en una tarjeta.
- Una familia de iconos consistente (Lucide si está disponible). Tamaños típicos 16–20 px, trazo y alineación homogéneos. Los iconos acompañan acciones o navegación; no decoran todos los encabezados ni sustituyen etiquetas ambiguas.

## 4. Reglas explícitas contra el aspecto de UI generada

Rechaza estos patrones salvo una necesidad específica comprobada:

- Hero administrativo con «Bienvenido a ICIC Intelligence», subtítulo promocional, banner degradado y botón llamativo antes de los datos.
- Tarjetas gigantes de KPI idénticas, iconos encerrados en cuadrados de colores, badges «+12%» ficticios o una cuadrícula de widgets solo para llenar espacio.
- Bento grid sin jerarquía funcional, paneles anidados, bordes redondeados de 20–32 px en todas partes, exceso de cápsulas, glassmorphism, blobs, brillos, fondos con puntos o rejillas decorativas.
- Gradientes azul-violeta, sombras flotantes, ilustraciones 3D genéricas, emojis como iconografía del producto o recursos visuales creados solo para adornar el panel.
- Menús y filtros dentro de múltiples cajas redundantes, tablas transformadas en colecciones de tarjetas en escritorio, demasiado espacio entre filas, o cada etiqueta dentro de un badge.
- Copia genérica de shadcn/ui sin ajuste de tokens, composición, densidad, tipografía e interacción.
- Animaciones de entrada escalonadas, conteos animados, hover que mueve el layout, efectos que dependen de pasar el cursor para entender una acción.
- Gráficas de dona o área decorativas sin pregunta de negocio; botones, búsquedas, notificaciones, perfiles o filtros de adorno que no funcionan.
- Imágenes de stock, iconos o contenido inventado que aparenten representar a instructores, afiliados o actividades reales.

**Regla de sustitución:** no basta con eliminar decoración. Sustituye cada patrón por una decisión útil: encabezado breve, toolbar compacta, tabla bien alineada, métrica con contexto, separación por líneas, acción visible, composición asimétrica cuando exista prioridad real, o estado vacío que indique el siguiente paso. Si la pantalla parece una plantilla intercambiable, revisa su estructura y lenguaje, no solo sus colores.

## 5. Shell administrativo y composición

Construye o refina un shell compartido que admita los módulos existentes y el roadmap, sin presentar rutas pendientes como funcionales.

- Sidebar de 228–248 px como referencia en escritorio, con navegación agrupada por tareas, logo arriba, texto legible, iconos discretos y sección activa inequívoca. Estado activo: fondo tenue, texto contrastado y, si aporta claridad, una marca lateral discreta. No pintes todo el menú de rojo. Colapsable solo si el beneficio justifica implementarlo; no sacrifiques accesibilidad.
- Header superior de aproximadamente 52–60 px cuando sea necesario para navegación contextual y acciones globales reales. No inventes un perfil autenticado, buscador global, campana o selector de organización en la fase local.
- Área de contenido flexible con márgenes de 24–32 px en escritorio y 16–20 px en móvil. Las tablas anchas pueden ocupar el ancho disponible; los formularios deben limitar su longitud de lectura cuando convenga. No impongas el mismo `max-width` a todas las páginas.
- Encabezado de módulo: breadcrumb solo si ayuda, título de página, contexto breve cuando haga falta, acción primaria a la derecha y acciones secundarias subordinadas. Evita repetir el nombre del módulo en sidebar, header, título y tarjeta interna sin razón.
- Contenido: toolbar próxima a los datos; tabs solo para vistas genuinamente distintas; acciones de registro alineadas; pie de paginación integrado. En escritorio amplio, utiliza columnas principal/secundaria solo cuando haya información simultánea útil, por ejemplo una bandeja y detalle.
- Agrupa navegación de acuerdo con las rutas reales: Dashboard, Clientes, Demanda, Planeación, Calendario, Cursos/Catálogos, Inscripciones, Pagos, Participantes/Asistencia y Comunicaciones. Decide agrupación concreta tras inspeccionar los módulos. Oculta o identifica claramente lo que aún no está disponible; nunca simules que una ruta pendiente funciona.

## 6. Composición por tipo de pantalla

No resuelvas todos los módulos con la misma cuadrícula. Elige el patrón según la tarea principal y la información que realmente existe.

### Dashboard — tablero de operaciones

- Encabezado sobrio con periodo/filtros reales. En vez de una portada decorativa, muestra primero información accionable: próximos cursos, inscripciones que requieren seguimiento, pagos por validar y demás indicadores pertinentes que estén disponibles.
- Para métricas comparables, usa una franja compacta con divisores o paneles agrupados, cifra, unidad, periodo y etiqueta clara. Usa tarjetas separadas solo si aportan independencia semántica.
- Diferencia visualmente el bloque de trabajo prioritario y el resumen secundario. Ejemplo de composición, no obligación: indicadores arriba, tabla de próximos cursos o pendientes como bloque principal, lista de actividad o tareas a un lado. No construyas un muro de tarjetas.
- Muestra gráfica de tendencia o barras únicamente si hay datos, unidad, periodo y pregunta de negocio. Etiquetas legibles, ejes cuando correspondan, paleta contenida, leyenda solo si es necesaria y alternativa textual. No inventes datos históricos ni tendencias.
- Identifica fixtures como «Datos de demostración». Si no existe el origen de una métrica, omítela o presenta un estado vacío honesto. No muestres cifras simuladas como estadísticas de ICIC.

### Catálogos, clientes, inscripciones y pagos — data tables

- Tabla en escritorio como patrón principal para registros comparables. Toolbar integrada con búsqueda, filtros relevantes y acción «Nuevo …» cuando exista. Filtros activos visibles y eliminables; diferencia «sin registros» de «sin coincidencias».
- Filas de 44–48 px como punto de partida; 52–56 px si necesitan dos líneas. Encabezados de columna claros, ordenamiento solo cuando funciona, divisores horizontales discretos y hover que no cambie dimensiones. Columnas numéricas a la derecha; nombres y datos de contacto legibles. No repitas el mismo dato varias veces.
- Acciones principales por fila visibles cuando sean frecuentes; secundarias en menú contextual accesible. No ocultes operaciones críticas exclusivamente detrás de hover. Selección masiva solo si existe una acción masiva permitida.
- Paginación y cantidad de registros reales. Conserva filtros y posición tras editar cuando sea razonable. En móvil, prioriza columnas esenciales o lista compacta con detalle; permite scroll interno cuando la naturaleza de la tabla lo requiera.
- Para revisión de pagos, muestra estado del pago, estado de inscripción y respuesta de asistencia por separado. En una vista de detalle, separa evidencia, importe, orden y revisión; no muestres comprobantes privados ni controles de validación ficticios.

### Formularios y detalle de registro

- Usa página dedicada para flujos largos y panel lateral/dialog para tareas cortas que preservan contexto. No metas un expediente complejo en un modal estrecho.
- Agrupa por significado: datos generales, condiciones, contacto, programación, revisión, etc., según el módulo. Una columna por defecto, dos solo para campos relacionados y espacio suficiente. Ancho de lectura orientativo 640–840 px en formularios independientes.
- Campos con label persistente, ayuda contextual cuando haga falta, validación junto al campo y resumen para errores generales. Campos de 36–40 px de alto en escritorio; cómodos en móvil. No uses placeholder como label.
- Acciones al final o en barra persistente si el formulario es largo; «Guardar cambios» tiene prioridad sobre «Cancelar». Prevén doble envío y conserva valores ante errores recuperables. No anuncies éxito hasta confirmación del servicio.
- Para detalles, usa resumen compacto y secciones con encabezados/divisores; usa historial si existe, no timelines inventadas. Separa operaciones destructivas y confirma con un mensaje que indique qué registro será afectado.

### Demanda y planeación — decisión y programación

- Presenta rankings como tablas ordenables con periodo, personas únicas, lugares potenciales y demanda pendiente claramente diferenciados, si el backend los provee. No dupliques métricas ni atribuyas inteligencia artificial o predicción a una consulta ordinaria.
- Distingue iniciativa institucional y demanda; usa filtros y agrupaciones discretos. La meta inicial documentada es 10 cursos mensuales (5+5), configurable; no hardcodees como restricción permanente.
- La planeación debe facilitar revisar fechas, instructor, modalidad, cupo, costos, viabilidad y conflictos. Aprobación humana explícita antes de publicar. Si un servicio aún no valida un requisito, no inventes una confirmación.

### Calendario y asistencia — operación temporal

- Prioriza mes/semana o agenda según necesidad y datos disponibles. Encabezado con periodo, navegación anterior/siguiente y «Hoy» cuando existan. Evita un calendario puramente decorativo; permite consultar el detalle real de una edición.
- Eventos con etiquetas legibles, bloques compactos y color semántico consistente; no asignes un color aleatorio a cada curso. Móvil: agenda cronológica cuando una cuadrícula sea impracticable.
- Diferencia la respuesta previa del cliente de la asistencia efectiva por sesión. En listas de asistencia, evita que una confirmación previa marque automáticamente una presencia real.

### Comunicaciones — bandeja y seguimiento

- Muestra destinatario, canal, asunto o evento, estado, fecha y acciones permitidas. Usa vista maestro-detalle si facilita revisar varios registros.
- WhatsApp es asistido: preparar, copiar o abrir Click to Chat; nunca simular entrega, lectura o envío automático. No presentes como realizado lo que el operador todavía debe confirmar. Correo y Drive reales permanecen desactivados en la fase de pruebas documentada.

### Portal público — diseño editorial de servicio

- Conserva logo, acento institucional y lenguaje común, con mayor respiración visual y una jerarquía enfocada a encontrar cursos, consultar fechas, modalidad, precio/cupo aplicable y registrar interés o preinscribirse.
- No reutilices literalmente el shell administrativo. El catálogo puede usar una cuadrícula de cursos si ayuda a descubrir oferta; utiliza fotografías institucionales disponibles y apropiadas solo cuando aporten contexto, no imágenes genéricas obligatorias.
- Evita testimonios, ratings, promesas, contadores, ofertas, urgencia y fotografías inventados. Separa curso permanente, edición publicada y registro de interés. Un curso sin edición abierta puede ofrecer registrar interés.
- No muestres enlace al panel administrativo. «Mi inscripción» requiere el mecanismo seguro definido por arquitectura; el folio no es una credencial. No hagas que un diseño aparente seguridad que no se implementó.

## 7. Componentes, interacción y accesibilidad

- Crea o reutiliza tokens semánticos CSS para colores, tipografía, spacing, radios, bordes, sombras, alturas, capas y duración. Usa la sintaxis compatible con la versión instalada de Tailwind y el esquema shadcn real. No dupliques valores hardcodeados ni migres de versión solo para aplicar esta skill.
- shadcn/ui es una base técnica si está instalado, no el arte final. Adapta Button, Input, Select, Table, Tabs, Dialog, Sheet, DropdownMenu, Badge, Tooltip, Alert, Skeleton, etc. a los tokens y patrones compartidos. No instales componentes que no se necesitan ni crees abstracciones prematuras.
- Botón primario: sólido institucional y texto claro. Secundario: neutral contorneado o discreto. Terciario: texto/ghost. Destructivo: inequívoco y contextual. Cada control debe tener hover, focus-visible, active, disabled y loading cuando corresponda.
- Estados semánticos: texto preciso, icono opcional y fondo tenue si ayuda. No todas las categorías necesitan badge; mantén separados los dominios de estado. Los estados visuales no modifican las reglas de negocio.
- Carga inicial: skeleton de geometría similar al contenido o indicador simple. Vacío: título informativo, explicación breve y siguiente acción real. Error: mensaje comprensible y reintento cuando sea seguro. Durante mutaciones, informa progreso, evita envíos duplicados y conserva el contexto. Toast para feedback transitorio; errores persistentes deben permanecer accesibles en contexto.
- Microinteracciones discretas: 120–180 ms para hover/selección y 180–240 ms para apertura/cierre cuando aporten continuidad. No retrases acciones ni animes toda la página. Respeta `prefers-reduced-motion`.
- HTML semántico, orden de tabulación lógico, foco visible, `aria-current` para navegación, labels asociados, nombre accesible para icon buttons, `aria-sort` donde corresponda y feedback anunciado cuando proceda. Dialogs con foco gestionado y restaurado, escape y cierre coherentes. No escondas información crítica en tooltips. Usa controles táctiles preferentemente de 44 px y respeta requisitos de tamaño de objetivo WCAG aplicables.
- Verifica 375, 768, 1280 y 1440 px; añade 320 px/reflow a 400% cuando sea viable. No scroll horizontal de página, clipping de textos, popovers fuera del viewport ni acciones inaccesibles. Sidebar móvil como drawer accesible; tablas complejas con scroll interno o alternativa legible. Contempla textos largos, acentos, nombres de cursos extensos, cifras grandes y ausencia de datos.

## 8. Contratos funcionales y seguridad: no negociables

Esta skill modifica presentación y experiencia; no sustituye el documento de arquitectura ni las RN-01 a RN-37. Revisa la regla aplicable antes de implementar una transición o consulta. Si el contrato no existe o está pendiente de decisión, no lo inventes: limita la UI al estado disponible y declara el pendiente.

- Curso de catálogo, edición programada e interés son entidades diferentes. Una preinscripción referencia una edición y no es inscripción confirmada. Demanda cuenta personas únicas por curso/periodo en grupos excluyentes; solicitudes cerradas empresariales aparte, sin duplicar lugares vinculados.
- Pago: `pendiente`, `por_validar`, `validado`, `rechazado`. Inscripción: `preinscrita`, `lista_espera`, `confirmada`, `cancelada`. Respuesta previa: `no_habilitada`, `por_confirmar`, `confirmada`, `no_asistira`. Asistencia real por sesión: `presente`, `ausente`, `justificado`. Usa labels en español y los valores reales del contrato vigente; no mezcles sus significados.
- Confirmación de inscripción requiere cobertura/pago o autorización aplicable, requisitos y cupo; no la deduzcas de un comprobante. La decisión y validación son del servidor de forma transaccional. FECAP es cobertura autorizada, no ingreso en efectivo. No multipliques ingresos por participantes de una orden ni inventes asignación de pagos parciales.
- Publicación de cursos exige aprobación humana y validaciones aplicables. No sugieras que el frontend autoriza, evita sobrecupos por sí solo o permite ignorar conflictos. No cambies el esquema para simplificar un componente.
- Preserva datos privados, historial y trazabilidad. Comprobantes en Drive institucional privado y referencias en PostgreSQL, no binarios en Supabase Storage ni enlaces públicos. Tokens de seguimiento y secretos nunca en logs. No simules guardado, entrega o validación si falló una operación.
- Fase documentada: prototipo local DEV con datos ficticios, auth/sesiones/roles aplazados hasta la fase correspondiente. No los implementes como efecto colateral del rediseño ni inventes un usuario autenticado. No expongas panel por red, túnel o internet. No desactives RLS ni reveles claves privilegiadas. Si se necesita persistencia temporal, usa servicios servidor validados, guardia local/DEV que falle cerrado y los límites documentados. La UI nunca es un control de autorización. Si el repositorio ya avanzó a una fase posterior, preserva la seguridad implementada.
- No conectar Drive/Resend reales ni contactar clientes durante pruebas de UI. WhatsApp manual asistido, con consentimiento y estados reales. No usar Excel ni Google Sheets como intermediario o fuente de datos.

## 9. Convenciones de ingeniería

- Stack del documento de continuidad v0.4.0: Next.js App Router, React, TypeScript, Tailwind, shadcn/ui, Supabase PostgreSQL con SDK, Zod cuando aplique. MVP sin Prisma ni backend Express separado según esa versión. Confirma el estado actual y no fuerces cambios tecnológicos por esta skill.
- Conserva rutas, contratos de datos, validaciones, migraciones y servicios. Separa componentes de dominio y primitivas UI según patrones existentes. Mantén lógica de negocio fuera de `page.tsx`. Server Components cuando corresponda; componentes cliente solo donde exista interactividad necesaria. No introduzcas una nueva librería para un efecto que CSS o el stack existente resuelve.
- Mantén performance: evita animaciones costosas, imágenes de relleno y dependencias de alto peso; usa recursos optimizados y layouts estables. No aumentes el JavaScript cliente sin razón. En tablas, utiliza paginación/virtualización solo según volumen y necesidades reales.
- Formatos consistentes con `es-MX`, moneda MXN y `America/Mexico_City`. No alteres instantes persistidos en UTC/timestamptz por presentación. Distingue fechas de instantes y evita desfases de hidratación.
- No ejecutes migraciones, resets, despliegues, push, cambios de Jenkins o instalaciones de infraestructura como parte automática de una tarea visual. No edites el workspace de Jenkins. Conserva la infraestructura operativa y valida los cambios en el repositorio de trabajo. Documenta el hito si corresponde.

## 10. Proceso de diseño y revisión visual obligatorio

1. Inspeccionar código y contexto del módulo; identificar qué se preserva y qué cambia.
2. Definir composición concreta antes de codificar: superficie principal, jerarquía, acción prioritaria, densidad y adaptación móvil. Selecciona un patrón según tarea, no según una cuadrícula estándar.
3. Implementar en componentes reales con estados y datos existentes/fixtures identificados; evitar funcionalidad falsa.
4. Ejecutar el frontend local cuando sea posible (si el script es `next dev`, `npm run dev -- --hostname 127.0.0.1`). Inspeccionar la UI en navegador o mediante capturas con herramientas disponibles, sin instalar herramientas nuevas de forma automática. Recorre los flujos afectados con datos ficticios, incluyendo errores y estados vacíos. No envíes datos a servicios externos.
5. Realizar una segunda pasada visual explícita antes de entregar: comprueba alineación, proporciones, jerarquía, densidad, marca, textos largos, foco y responsive. Elimina decoración sin propósito, contenedores redundantes y controles falsos. No consideres que compilar equivale a aprobar diseño.
6. Ejecutar validaciones compatibles con el repositorio. El pipeline documentado incluye `npx next typegen`, `npm run lint`, `npx tsc --noEmit`, `npm run build` (en ese orden después de dependencias). Revisa scripts primero; usa pruebas existentes pertinentes. No afirmes que Jenkins se ejecutó si solo corriste comandos locales. Si falta navegador, datos o herramienta, informa qué no se verificó.

### Criterio de aceptación visual y funcional

- [ ] Se reconoce la marca ICIC sin depender de un color llamativo o de Figma; el logo real está donde corresponde.
- [ ] Existe una tarea principal inequívoca; no hay saludo promocional ni encabezados repetidos.
- [ ] La composición corresponde al módulo y no es una plantilla de tarjetas intercambiable.
- [ ] Tipografía, alineación, espacios, bordes y radios mantienen coherencia; las cifras y tablas son fáciles de escanear.
- [ ] Las superficies y el acento están equilibrados; el color tiene función y cumple contraste pertinente.
- [ ] Los controles y estados son reales; carga, vacío, error, sin resultados y éxito están resueltos cuando aplican.
- [ ] Se conserva navegación por teclado, foco, legibilidad móvil y flujos existentes.
- [ ] Los datos de ejemplo no se confunden con información real; estados de dominio, privacidad y cupos se respetan.
- [ ] Se revisó visualmente la pantalla y se corrigieron problemas observados, o se declaró el bloqueo específico.
- [ ] No se alteraron reglas de negocio, seguridad, contratos ni arquitectura fuera del alcance autorizado.

## 11. Entrega

Resume en español: pantallas y archivos modificados, decisiones de composición y sistema visual, logo utilizado (ruta real), funcionalidades conservadas o añadidas, validaciones ejecutadas y resultado, bloqueos y pendientes. No digas que se implementó una función, se hizo una revisión visual o pasó una prueba si no ocurrió. No entregues solo un plan cuando el usuario pidió implementación y tienes acceso al repositorio.

La meta no es una interfaz más decorada. Es un producto que se siente diseñado intencionalmente, consistente y fiable cuando el equipo de ICIC lo utiliza a diario.
