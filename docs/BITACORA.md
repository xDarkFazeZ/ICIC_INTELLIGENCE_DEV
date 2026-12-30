# Bitácora de desarrollo — ICIC Intelligence

## 2026-12-09 · Estructura administrativa y dashboard de demostración

### Resultado

Se sustituyó la bienvenida de Next.js por la entrada al prototipo administrativo.
Las rutas `/` y `/admin` redirigen a `/admin/dashboard`.

Se creó un layout compartido con sidebar, encabezado, indicador de demostración,
pie de página, enlace para saltar al contenido y navegación móvil mediante un
diálogo modal nativo. La navegación identifica la página activa. El menú cierra
con Escape, restaura el foco y permite recorrer todos los módulos.

El dashboard se implementó tomando la pantalla 03 de Figma como referencia:
cuatro indicadores, barras de demanda, pendientes y actividad reciente. Conserva
la paleta institucional y reutiliza Geist, ya configurada en el proyecto; el
mockup de referencia utiliza Inter. Se añadieron encabezado, iconos y enlaces
operativos entre páginas. Las cifras corresponden al escenario ficticio de enero
de 2027, sin consultas ni cálculos reales de demanda.

Hay rutas explícitas para dashboard, clientes, solicitudes, seguimiento, oferta y
demanda, planeación mensual, calendario, catálogo, inscripciones, pagos,
participantes/asistencia, comunicaciones y reportes. Las doce páginas de módulos
son vistas de entrada que describen su alcance y conectan con módulos relacionados.
La captura y persistencia todavía no están implementadas.

### Organización y archivos

- `src/app/admin/`: layout, entrada, dashboard y páginas de los doce módulos.
- `src/components/admin/`: shell adaptable, encabezado, iconos y vista de entrada.
- `src/components/ui/`: Button con Radix Slot/CVA, Card y Badge.
- `src/lib/admin/navigation.ts`: definición central de módulos y destinos.
- `src/lib/utils.ts`: composición de clases con clsx y tailwind-merge.
- `src/modules/dashboard/`: componentes y fixtures aislados de la presentación general.
- `src/proxy.ts`: barrera temporal para el prototipo local.
- `src/app/{layout.tsx,page.tsx,globals.css}`: metadata, idioma, entrada y tokens visuales.
- `package.json` y `package-lock.json`: dependencias UI y arranque ligado a loopback.
- `README.md`: instrucciones locales, validación, vista previa y siguiente etapa.

Se añadieron lucide-react, @radix-ui/react-slot, class-variance-authority, clsx y
tailwind-merge, sin actualizar Next.js ni reinstalar el proyecto. La instalación
utilizó una caché temporal escribible porque la caché global de npm tenía permisos
restringidos.

### Límite local

`npm run dev` y `npm start` escuchan por defecto en `127.0.0.1`.
El proxy limita `/admin/*` a autoridades loopback y exige desarrollo o
`ICIC_LOCAL_PROTOTYPE=true` para una vista previa local del build. En producción
el panel devuelve 403 por defecto. Se verifican Host y, cuando existe,
X-Forwarded-Host: Next.js puede reconstruir nextUrl con localhost y por eso no se
usa ese valor como única comprobación.

La barrera es temporal y no autentica usuarios. Se mantienen aplazados login,
sesiones y roles. No se debe publicar el panel ni interponer un túnel o proxy público.

### Validación ejecutada

- `npx next typegen`: correcto.
- `npm run lint`: correcto, sin errores ni advertencias.
- `npx tsc --noEmit`: correcto; el build final también completó TypeScript.
- `npm run build`: correcto; las trece páginas administrativas se prerenderizan.
- HTTP en desarrollo: trece rutas con respuesta 200; destinos administrativos
  reconocidos; redirecciones de entrada correctas.
- Barrera en desarrollo: tres autoridades loopback permitidas; cuatro hosts no
  permitidos y dos variantes de hosts reenviados rechazados.
- Build de producción: entrada y módulos bloqueados por defecto; las trece páginas
  responden 200 con habilitación local explícita; Host externo sigue bloqueado.
- Navegador: dashboard en 1440 × 1000 y 390 × 844; catálogo en móvil;
  enlace del catálogo, indicación de ruta activa, apertura del menú, cierre por
  Escape, devolución de foco y navegación al dashboard verificados. Sin
  desbordamiento horizontal ni errores o advertencias de consola observados.
- `git diff --check`: correcto.

La revisión inicial detectó que comprobar solo nextUrl no rechazaba un Host externo.
Se corrigió y se repitieron las comprobaciones afectadas sobre desarrollo y build.

No se ejecutó Jenkins para esta revisión: el job usa un checkout independiente.
Se ejecutaron localmente sus verificaciones de tipos, lint y build. No se hicieron
commit, push, despliegues ni cambios en el Jenkinsfile.

### Datos y continuidad

No se aplicaron migraciones ni se consultó o modificó Supabase. Tampoco se
modificaron RLS, credenciales ni servicios de Drive, correo o WhatsApp. No se
enviaron mensajes. El documento de contexto v0.4.0 que ya estaba en el repositorio
de trabajo se conservó sin cambios.

Siguiente hito: verificar el esquema DEV existente de `courses` e implementar
listado, creación y edición con Zod, servicios de servidor y persistencia
controlada, conservando el curso separado de sus ediciones. Los restantes
módulos mantienen únicamente su estructura de navegación.

## 2026-12-09 · Portal del cliente separado de administración

### Resultado

Se añadió el grupo de rutas `src/app/(public)/` con layout, encabezado,
navegación y pie de página propios. El grupo no forma parte de las URLs.
El portal no contiene enlaces ni imports del área administrativa. Solo comparte
primitivas de interfaz; PageHeading se trasladó a `src/components/ui/` y se
actualizaron sus consumidores administrativos sin cambiar su comportamiento.

La raíz `/` ahora muestra el catálogo del cliente directamente, igual que
`/cursos`. Administración conserva `/admin/dashboard` y la redirección de
`/admin`. Se mantiene intacta la barrera local del panel.

El portal permite recorrer:

- Catálogo con seis cursos ficticios, búsqueda sin distinguir acentos o mayúsculas,
  filtros por categoría y disponibilidad, y estado sin resultados con limpieza.
- Detalle de cada curso, temario y, cuando existe, su edición pública de ejemplo,
  con fechas, horario, duración, modalidad, cupo y precios MXN ilustrativos.
- Preinscripción de demostración para cuatro ediciones publicadas.
- Calendario de esas cuatro ediciones.
- Página para empresas que distingue lugares abiertos y capacitación cerrada.
- Solicitud de interés individual o empresarial, con campos condicionales y Zod.
- Entrada a Mi inscripción y un expediente ficticio explícito en
  `/mi-inscripcion/demo`.

El expediente permite simular la respuesta de asistencia sin alterar el pago ni
cancelar la inscripción. También permite seleccionar localmente un archivo de
prueba, con validación de MIME/tamaño, mostrando solo el nombre; no lo carga,
lee ni conserva en un servicio. Los tokens reales y el backend de Drive no están
implementados.

### Arquitectura y límites

- `src/components/portal/public-shell.tsx`: estructura del portal y enlaces propios.
- `src/modules/portal/data/demo.ts`: cursos y ediciones separados; fechas y moneda
  formateadas para México, con zona horaria America/Mexico_City.
- `src/modules/portal/components/`: catálogo, formularios, campos y expediente demo.
- `src/modules/portal/schemas/demo-requests.ts`: validación de datos de prueba,
  empresa no afiliada, cantidad de participantes y requisitos de solicitud cerrada.
- `src/components/ui/input.tsx`: input, select y textarea compartibles.

Las pantallas 01, 02, 08 y 10 de Figma se utilizaron como referencia mediante
figma-design-to-code. Se reutilizaron los tokens, Geist y las primitivas del
proyecto, adaptando la composición a escritorio y móvil. Los textos de envío
se identifican como simulación para no prometer registros o correos reales.

Los formularios validan exclusivamente en el navegador, presentan errores por campo,
conservan los datos mientras se corrigen y enfocan el resultado al completar.
No escriben en Supabase ni en localStorage/sessionStorage, no generan folios ni
reservas, no envían correos ni mensajes y no confirman pagos. No se añadió una
consulta por folio ni un acceso real por token. Usar únicamente datos ficticios.

No se añadieron dependencias ni se ejecutaron migraciones. Auth, sesiones,
autorización, políticas y conexiones reales siguen pendientes.

### Validación

- Generación de tipos, ESLint y TypeScript: correctos.
- Build final: correcto, con catálogo, rutas públicas, seis detalles prerenderizados
  y páginas administrativas existentes.
- Schemas: probados casos de persona individual, correo inválido, consentimiento
  de simulación ausente, ubicación de empresa no afiliada, cantidad individual
  inconsistente, requisitos de capacitación cerrada y duración fuera de rango.
- Navegador: búsqueda, filtros, limpieza de resultados vacíos, errores de
  preinscripción, preinscripción válida y solicitud empresarial cerrada válida.
  Se verificaron resultados explícitos de simulación y foco accesible.
- Navegador: respuesta No podré asistir sin cancelar inscripción ni cambiar pago.
- Vistas de catálogo, detalle y expediente revisadas a 390 × 844; catálogo también
  revisado a 1440 × 1000. Sin desbordamiento horizontal observado.
- Se detectó un insight de Next.js por params fuera de la frontera de carga del
  detalle. Se leyó la guía instalada y se añadió `cursos/[slug]/loading.tsx`;
  la navegación final al curso y a la raíz no registró errores ni advertencias.
- HTTP sobre el build: trece rutas públicas con 200, layouts públicos y destinos
  válidos, sin enlaces administrativos. Curso inexistente muestra contenido no
  disponible; inscripción desconocida devuelve 404 sin el expediente demo.
- Regresión administrativa: dashboard con 200 en DEV y 403 por defecto en producción.
- `git diff --check`: correcto.

Se actualizaron README y esta bitácora. No se hicieron commit, push, despliegues
ni ejecución del job Jenkins para esta revisión.

### Siguiente etapa

Conectar el catálogo administrativo y las ediciones con Supabase DEV; después
incorporar persistencia y validaciones de servidor a los flujos públicos. El
seguimiento real deberá utilizar enlaces individuales con tokens seguros,
caducidad y alcance por inscripción, antes de utilizar datos reales.

## 2026-12-11 · Conexión con Supabase verificada

Tras la actualización de SUPABASE_SECRET_KEY por el usuario, se verificó el
endpoint configurado en .env.local mediante el SDK instalado, con consultas
select id y limit 0. Las siete tablas consultadas respondieron HTTP 200:
courses, course_editions, edition_sessions, edition_prices, people,
registration_orders y enrollments. El error previo de API key inválida ya no
se reproduce.

La comprobación no recuperó registros ni hizo escrituras. No se imprimieron
credenciales. Este resultado confirma conectividad y acceso de lectura con la
clave de servidor; no verifica escritura, políticas RLS, todas las columnas ni
reglas de negocio. Antes de insertar datos de prueba debe quedar identificado
el proyecto como DEV. Siguiente paso: catálogo administrativo con persistencia
controlada y validación de servidor.

## 2026-12-11 · Alta, listado y edición de cursos desde administración

### Resultado y autorización de entorno

El usuario confirmó expresamente que el proyecto indicado en .env.local es DEV
y autorizó guardar cursos ficticios. Se comprobó por lectura que la tabla courses
remota dispone de los nueve campos esperados del esquema versionado.

El alta se realiza desde la aplicación, no mediante inserciones SQL manuales:
formulario administrativo → Server Action → validación Zod → servicio →
repositorio → Supabase. Se sustituyó la página de entrada de /admin/cursos por
un listado conectado y se añadieron las rutas /admin/cursos/nuevo y
/admin/cursos/[id]/editar.

Se permite crear, consultar y editar nombre, identificador, categoría, nivel,
descripción, temario y estado activo/inactivo. El listado incorpora búsqueda por
nombre, filtro de estado, paginación, carga, resultado de guardado, ausencia de
datos y errores de conexión. No se añadió eliminación de cursos.

### Organización

- src/modules/courses/types.ts: contratos de datos, repositorio y formulario.
- src/modules/courses/schemas/course.ts: validación y sugerencia de identificador.
- src/modules/courses/services/: reglas del catálogo, revisión de versiones y consultas.
- src/modules/courses/repositories/: adaptación de la tabla courses a Supabase.
- src/modules/courses/server/: contexto local y Server Actions de alta/edición.
- src/modules/courses/components/: listado, formulario y estados de carga/error.
- src/lib/supabase/database.types.ts: tipos de la tabla remota comprobada.
- src/lib/prototype/: política de entorno y comprobación compartida de loopback.
- tests/: pruebas de servicio, validación y contexto local con TypeScript y node:test.

Se añadió únicamente server-only como dependencia de ejecución. Las pruebas usan
TypeScript y el runner de Node ya disponibles, sin cargar credenciales ni acceder
a Supabase. Jenkinsfile incorpora una etapa Unit Tests con npm test.

### Integridad y límite del prototipo

Cada consulta y mutación entra por un contexto exclusivamente servidor que exige
loopback, modo prototipo permitido, ICIC_DATA_ENV=development y una referencia DEV
que coincida con NEXT_PUBLIC_SUPABASE_URL. Las mutaciones exigen además Origin
local coincidente. Se guardaron las dos variables de identificación DEV en el
archivo privado .env.local tras la confirmación del usuario. Se añadió .env.example
sin secretos y una excepción de Git exclusivamente para ese ejemplo.

La clave secreta se utiliza en módulos server-only. Los datos se consultan sin
caché compartida y la compilación no necesita la clave ni accede a la base de
datos. El proxy sigue bloqueando el panel en producción por defecto.

La edición comprueba una huella de la versión abierta y realiza un UPDATE
condicionado a los valores leídos, para rechazar cambios concurrentes. La
restricción única de slug del esquema impide identificadores duplicados.
Los errores de campos conservan lo escrito, indican el problema y enfocan el
campo correspondiente; el guardado muestra un estado pendiente y deshabilita
controles durante el envío.

Se aislaron las lecturas de pathname del shell administrativo con Suspense para
mantener la navegación de esta versión de Next.js en rutas dinámicas. El pie
administrativo ya no afirma que no hay conexiones externas.

### Validación ejecutada

- next typegen, ESLint, TypeScript y las 15 pruebas de npm test: correctos.
- Build correcto con clave de servidor y banderas DEV vacías en el proceso de
  compilación; las páginas de cursos se renderizan dinámicamente en sus fronteras.
- HTTP: listado, alta y curso inválido sin exponer credenciales; producción 403
  por defecto; referencia DEV distinta bloquea datos aunque se habilite la vista
  previa local; Host externo rechazado; portal público disponible.
- Navegador: error de campos obligatorios; creación real; recarga y reapertura;
  edición de nombre, nivel y estado; rechazo de slug duplicado conservando campos;
  rechazo de formulario antiguo en una segunda ventana.
- Navegador: búsqueda, estado inactivo, ausencia de coincidencias y Ver todos.
  Se corrigió la selección residual de filtros al navegar mediante un key
  asociado a los parámetros; su limpieza final fue comprobada.
- Listado revisado a ancho de escritorio y a 390 px; el scroll de tabla queda
  contenido en su región sin desbordar la página. Formulario revisado a 390 px.
  No se observaron errores ni advertencias de consola en la revisión final.
- Lectura independiente de Supabase: un único registro con el slug probado,
  misma identidad, título actualizado, nivel Intermedio y active=false.
- La clave secreta no aparece en los 20 bundles de cliente del build revisado.
- git diff --check: correcto.

Curso retenido como ejemplo:
PRUEBA · AutoCAD básico actualizado
Identificador: prueba-autocad-basico-20261211
Estado final de la prueba: inactivo.

No se aplicaron migraciones, no se desactivó RLS y no se modificaron registros
ajenos a la prueba creada desde el formulario. No se hicieron commit, push,
despliegues ni ejecución del job Jenkins para esta revisión.

### Límites y siguiente hito

El portal público conserva sus fixtures y el dashboard conserva indicadores de
demostración. Un curso activo no publica una edición ni habilita inscripciones.
La autenticación, autorización y auditoría por usuario siguen pendientes; las
comprobaciones locales son temporales y no sustituyen esas funciones.

Siguiente hito: administración de ediciones con instructor, sesiones, cupo y
precios; después conectar la oferta del portal y persistir preinscripciones.

## 2026-12-11 — Registro individual de interés sin curso en catálogo

Se incorporó el módulo `src/modules/interests`, con validación y servicio puros,
repositorio de Supabase exclusivo de servidor, Server Actions y vistas administrativas:

- `/admin/solicitudes`: solicitudes individuales paginadas, filtro de abiertas fuera del catálogo,
  y conteo de personas únicas por tema abierto (hasta 50 temas).
- `/admin/solicitudes/nueva`: persona existente por búsqueda de nombre o nueva con contacto,
  curso opcional, tema libre, preferencias, canal y notas.
- `/admin/solicitudes/[id]`: detalle, hasta 100 eventos y vinculación manual al catálogo.

La captura guarda persona, interés y evento atómicamente con RPC y clave de idempotencia.
Normaliza contacto y exige revisión de coincidencias: elegir persona o confirmar otra persona
que comparte datos. Una consulta repetida de la misma persona añade historial sin otro interés.
Los locks transaccionales serializan capturas, contactos compartidos y vinculaciones.
No se crean cursos automáticamente; el alta explícita desde una solicitud vuelve a su ficha,
preselecciona el curso creado y permite confirmar la vinculación sin perder el tema original.
Las consultas por ese texto original conservan el interés aunque ya esté vinculado.

Se extrajo `src/lib/supabase/server.ts` para compartir la barrera local/DEV entre cursos y solicitudes.
RLS se conserva y las nuevas RPC son exclusivas de `service_role`. No hay cambios de autenticación,
mensajería, consentimientos ni auditoría por usuario: `staff_id` permanece nulo en el prototipo.

Migraciones aplicadas al proyecto DEV confirmado `igxhaubdnfdyfmogadkd` mediante CLI autenticada,
después de revisar el historial inicial y el dry run; sin semillas ni cambios de Vault:

- `20261211000200_individual_interest_flow.sql`.
- `20261211000300_reuse_linked_interest_topic.sql`.

Verificación funcional en navegador:

- Error de campos obligatorios con foco en el primer campo inválido; valores conservados al fallar.
- Alta ficticia «PRUEBA · Persona Tablaroca», con tema «Tablaroca» fuera de catálogo.
- Segunda consulta con el mismo correo normalizado: pidió revisar la identidad; al elegir la persona
  existente añadió un evento y dejó «Tablaroca — 1 persona» y una sola solicitud para ese tema.
- Búsqueda y selección de persona existente; segundo interés «Acabados de yeso».
- Alta explícita «PRUEBA · Acabados de yeso» (inactivo), regreso a la solicitud, vinculación
  y consulta posterior por el texto original reutilizando el mismo interés.
- Recarga de la ficha conservó curso, tema e historial. Consola sin errores ni advertencias observadas.

Ejemplos ficticios retenidos en DEV:

- Persona `a8bc18fc-31e2-488f-b543-ed8011c1f0ae`.
- Tablaroca sin curso: `79d1be36-a62c-4459-98d1-0262cfbdd831`.
- Acabados de yeso vinculado: `b1b15bec-33a6-40ca-bbec-ce85181604b7`.
- Curso inactivo de prueba: `ed11e1bd-f2c3-4fb3-bc1a-7d12ba0decfb`.

`supabase/tests/individual_interest_flow.sql` verificó alta atómica, idempotencia, revisión de contacto,
contacto compartido sin fusión, consulta repetida, vinculación idempotente, conservación de texto,
continuidad posterior a vinculación, conflicto de solicitudes duplicadas y permisos/RLS; sus datos
se revierten en la misma transacción. `npm test` incorpora seis pruebas de servicio adicionales.

El conteo es solo de solicitudes individuales abiertas, sin periodo configurable ni integración
excluyente con preinscripciones/confirmados. Los nombres parecidos y conflictos se revisan manualmente;
no existe todavía una herramienta de fusión. El portal público continúa usando fixtures.
Pendientes: retención/limpieza de claves de captura, solicitudes empresariales, seguimiento completo,
ediciones e inscripciones. No se realizaron commit, push, despliegues ni ejecución de Jenkins.

Validación final de este corte: typegen, TypeScript, lint, 21 pruebas unitarias, build de producción
y `git diff --check` correctos. Las pruebas SQL transaccionales también pasaron tras la segunda
migración. Una lectura independiente confirmó ambas migraciones, Tablaroca sin curso con dos eventos,
el segundo tema vinculado conservando su texto y la denegación de ejecución anónima de la RPC de alta.
La clave secreta del servidor no aparece en los 21 bundles JavaScript de cliente revisados.

## 2026-12-11 — Búsqueda de cursos y consulta de personas interesadas

Se corrigió la falta de resultados visibles junto al buscador de cursos: antes solo se filtraba
el selector de la captura. Ahora se muestran coincidencias, estado activo/inactivo, personas únicas
con solicitudes abiertas y enlace «Ver personas interesadas». También hay estado sin resultados.

La bandeja de solicitudes muestra hasta 50 cursos del catálogo con interesados, además de los temas
fuera del catálogo. Ambos grupos permiten abrir sus solicitudes y consultar datos e historial.
El nombre de la persona abre sus solicitudes. Los filtros por curso, tema normalizado y persona
se conservan en la paginación. El catálogo administrativo incorpora la columna «Interesados» con enlace
a las personas, y la ficha de un interés vinculado muestra el mismo conteo y acceso.

Se aplicó al DEV confirmado la migración `20261211000400_course_interest_visibility.sql`, después
del dry run. Añade RPC de conteos distintos por persona y consulta filtrada, exclusivas de service_role.
Se mantienen RLS y la barrera local. El conteo excluye confirmados, cerrados e intereses empresariales;
no sustituye el ranking de demanda por periodo ni representa alumnos inscritos.

Verificado en navegador con los ejemplos existentes, sin altas nuevas:

- Búsqueda exacta de «PRUEBA · Acabados de yeso»: un curso inactivo y una persona interesada.
- El enlace muestra la solicitud de «PRUEBA · Persona Tablaroca» y permite abrir su historial.
- La persona permite consultar sus dos intereses existentes; el tema Tablaroca filtra su solicitud
  fuera del catálogo. La columna del catálogo abre el mismo filtro por curso.
- Búsqueda sin coincidencias presenta un mensaje explícito. Sin errores ni advertencias de consola observados.

Las pruebas SQL revierten sus datos e incluyen personas únicas frente a solicitudes duplicadas,
exclusión de confirmados/cerrados, filtros por curso/persona/tema y permisos de ambas RPC.
23 pruebas unitarias y TypeScript correctos. No se modificaron los registros creados por el usuario
ni se realizaron commit, push, despliegue o ejecución de Jenkins.
Lint, build final y `git diff --check` correctos.

## 2026-12-11 — Ediciones administrativas e intereses por mes solicitado

Se implementó `src/modules/editions` con validación Zod, servicio independiente del repositorio,
Server Actions, formularios y rutas `/admin/ediciones`, `/nueva` y `/[id]`, además del acceso lateral
y los enlaces desde el catálogo. Las ediciones reutilizan `course_id` y tienen nombre de grupo,
mes, origen institucional/demanda, fechas, modalidad, ubicación, mínimo/cupo, temario, notas y precio
público base/impuesto en MXN. Guardado transaccional, reintento idempotente por UUID y revisión optimista.

Este corte cubre planeación en borrador, cancelación sin inscripciones activas y registro histórico
finalizado con fechas pasadas. Mantiene en consulta otros estados existentes. No publica ediciones,
no inventa instructores, sesiones o aprobadores, ni modifica pagos/asistencia al registrar un cierre.
Instructores, sesiones, recursos, aprobación/publicación y el alta operativa de inscripciones siguen pendientes.

Se aplicó al DEV confirmado `igxhaubdnfdyfmogadkd`, después del dry run, la migración
`20261211000500_editions_and_interest_periods.sql`. Añade mes y edición opcionales a los intereses,
y mes, nombre, notas y revisión a las ediciones. Los intereses anteriores permanecen sin mes; solo las
ediciones preexistentes con fecha de inicio explícita pueden derivar el mes de esa fecha. No se deduce
de títulos, fecha de captura ni nombres que incluyen «enero». RLS y permisos exclusivos service_role permanecen.

La captura permite elegir «Mes solicitado». Persona+curso/tema+mes identifica consultas repetidas;
otro mes crea un interés independiente. La ficha permite corregir periodo o asignar un borrador del mismo
curso/mes y registra un evento. Una FK compuesta protege curso/mes/edición y se rechazan duplicados al
reasignar. Se conserva historial; asignar edición no implica reserva, oferta enviada ni inscripción.
Solicitudes y catálogo filtran por mes; los grupos y la paginación conservan el filtro. Sin periodo se
consulta explícitamente, y Todos los periodos conserva las cifras agregadas sin sumarlas como un solo mes.

El conteo por curso y mes aplica personas únicas con prioridad confirmada > preinscrita > pendiente.
Inscripciones en enero no excluyen intereses de febrero. Las solicitudes atendidas quedan consultables
como histórico. La ficha consulta la clasificación efectiva y evita ofrecer cambios a un interés ya
atendido por inscripción en el mismo curso/periodo.

Validación funcional desde administración:

- Curso único PRUEBA · Revit I (`8c05c2f5-0097-45fe-843f-3a2325d60748`, slug `prueba-revit-i`, inactivo).
- Enero 2026: edición `ae73ea4c-3bc1-4977-9d87-b1bfc7f9bb79`, creada desde la UI con precio gratuito.
- Febrero 2026: edición `f71f7e87-45ea-4c49-883c-b9860ab29124`, creada desde la UI, por demanda, precio 1500 MXN.
- Persona/interés de febrero 01 creados desde la UI: interés `3bd90c95-8146-47d6-9cbb-5bfbc734017b`.
  Curso/mes llegaron preseleccionados desde la edición. Asignación de febrero persistente tras recarga.
- Fixture `supabase/fixtures/revit_periods_dev.sql` completa únicamente esos UUID con personas ficticias
  y correos example.invalid: diez órdenes/inscripciones confirmadas gratuitas de enero y cuatro intereses
  adicionales en febrero. Enero pasa a histórico finalizado; febrero queda en borrador con cinco interesados.
  No ejecuta pagos, asistencia ni comunicaciones. Es un fixture de métricas, no un flujo operativo de inscripción.
  Se ejecutó dos veces con claves estables y conservó un curso, dos ediciones y los conteos 10/5.
- Listado de ediciones: enero finalizado con diez confirmados, febrero con cinco solicitudes vinculadas
  y cero confirmados. La consulta de demanda de enero mostró cero pendientes y diez confirmados;
  febrero mostró cinco solicitudes. No se modificaron cursos ni datos capturados por el usuario.
- Lectura independiente por SDK de la clasificación de una solicitud histórica: pendiente=false.

28 pruebas unitarias pasaron, incluyendo periodos, edición sin duplicar curso, fechas/cupo/precio y
preservación de filtros. Typegen, TypeScript directo y lint sin errores/advertencias. Las pruebas SQL
`edition_period_flow.sql` y `individual_interest_flow.sql` pasaron y revirtieron sus registros:
10/5, misma persona en meses distintos, jerarquía de conteo, idempotencia, revisión obsoleta,
periodo bloqueado cuando hay vinculaciones, asignación incompatible y permisos.

No se realizaron commit, push, despliegue ni ejecución de Jenkins. El portal mantiene fixtures y la
autenticación sigue aplazada. El fixture queda documentado y nunca se ejecuta al arrancar ni desde CI.

Build final correcto (38 páginas). El primer intento quedó esperando al worker de TypeScript; se
interrumpió, se verificó TypeScript directamente y se repitió con el dev server detenido. El nuevo
build terminó completo, sin omitir comprobaciones ni cambiar configuración. Se restauró `npm run dev`
en loopback al finalizar. La clave secreta no aparece en los bundles de cliente revisados y
`git diff --check` pasó.

## 2026-12-15 — Programa inicial de enero 2027: cinco actividades de diez

Se cargaron los datos proporcionados por el usuario en el DEV confirmado `igxhaubdnfdyfmogadkd`:
Análisis de Precios Unitarios (4–8), Tablaroca (14,15,18,19,20), Reforma Fiscal 2027 (charla del 20),
Integración de Expedientes y Propuestas Técnicas (18,20,22,25,26) y Formación de Auditores ISO
14001:2015 (11,12, con el título completo original en catálogo). Cada una conserva un curso permanente
y una edición institucional de enero en borrador. Plan mensual: cinco de diez actividades, 18 sesiones,
70 horas. No se publicaron ofertas ni se alteraron registros de personas/intereses anteriores.

El usuario aclaró: afiliado 1800 MXN y estudiante 1300 MXN finales; público 2300 MXN y, únicamente
si solicita factura, 16% adicional (368), total 2668. Charla gratuita. Cupo máximo desconocido;
mínimo cinco por curso y diez en charla. Se conservan máximos nulos en borradores/cancelaciones.
Las tarifas guardan `tax_mode=invoice_optional` y tasa 16 solo en público, con impuesto fijo cero.
Las otras tarifas no admiten impuestos adicionales. Cotización con centavos y cálculo entero.

Sesiones individuales en `edition_sessions`, interpretadas con America/Mexico_City y persistidas UTC.
Las fechas discontinuas no generan sesiones en días intermedios. Las tarifas se guardan por categoría,
con IDs preservados en actualizaciones. La RPC de programa guarda edición, condiciones, tarifas y sesiones
atómicamente, preserva idempotencia/revisión y rechaza traslapes dentro de la edición o datos incompatibles.
No permite modificar sesiones de una edición con inscripciones, ni precios ya referenciados por ellas.
No implementa aún reserva de aulas/instructor, publicación, solicitud operativa de factura ni pagos.

Se añadieron responsable propuesto (nombre/rol/estado), ubicación pendiente, tipo curso/charla y entrega
de temario. Antonio de Loera y Vega Guerrero se registran como propuestos, sin inventar perfiles de persona
o instructor. Los demás responsables quedan pendientes y todas las ubicaciones por confirmar. Los
temarios permanecen vacíos, con modalidad individual; no se mandaron mensajes, correos o documentos.

Migraciones aplicadas tras sus dry runs:

- `20261215000100_edition_program_sessions_prices.sql`.
- `20261215000200_final_prices_invoice_tax.sql`.

Fuente de datos revisable: `data/planning/january-2027.json`, con UUID estables de cursos, ediciones y sesiones.
`scripts/prepare-january-plan.mjs` sincroniza el JSON con el SQL de carga sin acceso a BD.
`supabase/planning/202701_initial_five_dev.sql` carga el lote en una transacción y reutiliza cursos por
nombre normalizado. Se ejecutó dos veces y conservó cinco ediciones, 18 sesiones y 15 tarifas.
La carga repetida no sobrescribe cambios posteriores de administración. No se ejecuta en arranque o CI.

En administración se muestra avance del plan mensual, mínimo/cupo pendiente y detalle de programa,
sesiones, horas, tarifas y condición de factura. El formulario permite revisar responsables provisionales,
fechas de sesiones, tarifas y entrega individual de temario. Verificado en navegador:

- Plan enero: cinco de diez actividades y cinco ediciones.
- Tablaroca: cinco sesiones a las 16:30–20:30, fechas exactas, 20 horas, mínimo cinco, máximo pendiente.
- Guardar sin alterar datos y recargar conservó IDs/sesiones, horarios y tarifas de Tablaroca.
- Público 2300 sin factura / 2668 con factura; afiliado 1800 y estudiante 1300 finales.
- Charla: una sesión de dos horas, mínimo diez, máximo pendiente, Vega Guerrero propuesto,
  Salón de Usos Múltiples por confirmar y tres tarifas gratuitas.
- Sin errores ni advertencias de consola observados. La pestaña del plan se dejó como resultado.

32 pruebas unitarias pasaron. SQL `edition_program_flow.sql` verificó atomicidad, UTC/local, tarifas,
IVA condicional, rechazo de impuesto fijo adicional, revisión obsoleta, idempotencia, traslapes y permisos;
sus datos se revirtieron. Las suites SQL previas de intereses y periodos también pasaron tras ampliar
el esquema. Lint, TypeScript y build final correctos (38 páginas). RLS y el acceso local DEV se mantienen.
La clave secreta no aparece en los bundles de cliente revisados. No hubo commit, push, despliegue ni Jenkins.

## 2026-12-15 — Catálogo del cliente e interés por edición en Supabase

Se reemplazaron los datos de demostración de inicio, catálogo, detalle y calendario por lecturas
de Supabase DEV. La oferta visible corresponde a las cinco actividades de enero de 2027, con
18 sesiones. Se conservan tarifas finales de afiliado/estudiante, IVA opcional por factura para
público general y charla gratuita. Sedes, facilitadores y cupos pendientes se muestran sin confirmar;
el temario se compartirá individualmente. Las ediciones continúan en borrador y reciben interés,
sin simular una aprobación ni habilitar inscripciones o reservas.

La nueva RPC privada captura una solicitud individual con curso, mes y preferencia de edición
derivados en servidor. La clave por formulario permite reintentos sin duplicados. Nombre y al menos
un contacto son obligatorios; el formulario solicita intención de seguimiento y conserva valores
ante errores, anuncia el resultado y dirige el foco al campo inválido o a la confirmación. Los
identificadores de campos se separan por formulario para admitir varias ediciones en un detalle.
No se registran consentimientos comerciales ni se inventa un aviso institucional.

Las coincidencias de contacto quedan pendientes en `/admin/solicitudes/portal`. Administración
selecciona explícitamente una identidad existente o confirma otra persona con contacto compartido.
El portal devuelve la misma confirmación para ambos casos y nunca expone coincidencias ni IDs de
personas. Resolver una consulta repetida reutiliza el interés abierto del mismo curso y periodo.
La preferencia por una edición no modifica una asignación previa a otra edición del mismo periodo.

El dashboard ahora consulta oferta, sesiones, demanda de enero y pendientes de revisión reales.
Los cambios a cursos/ediciones revalidan también las pantallas del cliente. Se retiró el expediente
ficticio `/mi-inscripcion/demo` (404); las páginas de seguimiento y empresas explican su alcance actual.

Se aplicaron a DEV `igxhaubdnfdyfmogadkd` las migraciones `20261215000300` y `20261215000400`,
con archivo reversible y habilitación explícita de interés. Las ediciones privadas, canceladas,
archivadas o sin habilitar no aceptan capturas. RLS y las restricciones del prototipo local siguen
activas; las RPC y la bandeja solo se consultan mediante servidor con `service_role`. Autenticación
y autorización continúan pendientes y no se expuso el prototipo a Internet.

El usuario confirmó retirar también Excel y FASAR. `202701_portal_launch_dev.sql` archivó los cinco
cursos antiguos y sus solicitudes/ediciones; se conservaron los contactos reales y todo el historial,
incluidas las órdenes e inscripciones ficticias antiguas. Los registros archivados se excluyen de
listados, opciones, búsquedas y métricas operativas. No hubo borrado físico ni recarga de fixtures.

Verificación: 34 pruebas unitarias y las cuatro suites SQL (intereses, periodos, programa y portal)
pasaron; las suites SQL revirtieron sus datos. En navegador, Tablaroca conservó cinco sesiones,
horarios 16:30–20:30, tarifas acordadas, mínimo cinco y máximo pendiente. Se envió una solicitud
ficticia desde el cliente y se observó en administración con enero de 2027 y conteo 1. Un segundo
envío del mismo contacto llegó a la bandeja privada y se resolvió sin duplicar persona/interés.
La validación conservó los datos y enfocó el campo pendiente; el éxito recibió el foco. Sin errores
o advertencias de consola observados. `retire_portal_browser_check.sql` archivó exclusivamente esa
verificación: quedaron cinco cursos y cinco ediciones reales visibles, cero intereses de prueba y
cero contactos pendientes. TypeScript, lint y compilación de producción correctos.

La revisión final del navegador mostró cinco actividades, 18 sesiones y cero intereses de prueba.
Los 20 bundles del cliente revisados no contienen credenciales secretas.
No hubo envíos, cobros, altas de inscripciones, commit, push, despliegue ni ejecución de Jenkins.

## 2026-12-15 — Diseño institucional, layout y calendario funcional

Se aplicó la skill actualizada `.agents/skills/frontend-design/SKILL.md` sobre el proyecto existente.
Se revisaron Git, dependencias, documentación de continuidad, estilos, componentes y el dashboard
Figma `2:348`, incluido su contexto de diseño y sus dos interacciones hover. La referencia conserva
Inter y la paleta institucional; los indicadores ficticios de Figma no se trasladaron a la aplicación.

Se identificó `public/ICIC.jpg`: JPEG oficial de 353 × 143 px, opaco y sin variantes transparentes.
`InstitutionalLogo` centraliza su uso mediante `next/image`, sin cambiar el archivo, sus colores ni
proporciones. El sidebar lo presenta sobre blanco y mantiene la identidad en el header móvil;
el portal público comparte el mismo recurso. Se ajustó la carga del logo a su ubicación visible inicial.

El sistema visual centraliza superficies, estados, texto, foco, espaciado, radios, controles, capas y
movimiento. Se conservaron las primitivas propias con Radix/CVA y los iconos Lucide: no se instaló
shadcn/ui ni una biblioteca de calendario. Inter reemplaza la fuente anterior mediante `next/font`.
La navegación conserva sus módulos, añade breadcrumbs y mantiene un diálogo móvil con foco inicial,
cierre con Escape, retorno al disparador y restauración del scroll. La sección activa sigue identificada.

El dashboard consulta el periodo elegido, ediciones y demanda reales, metas del plan, responsables,
sedes/cupos por confirmar, sesiones y solicitudes del portal. La tabla distingue interesados,
preinscritos y confirmados y adapta su presentación móvil. Los estados vacíos no simulan actividad.
El repositorio evita presentar como completos los resúmenes que excedan sus límites de consulta.

Los calendarios administrativo y público comparten cuadrícula mensual, salto por mes, anterior/siguiente,
Hoy, filtro por capacitación, detalle diario y vista Agenda. El portal conserva exclusivamente sus
enlaces y oferta permitida. El modelo usa America/Mexico_City y convierte los límites del mes a UTC,
incluyendo offsets históricos. La lectura del reloj usa `await io()` conforme a los requisitos de
Partial Prefetching en la documentación instalada de Next.js 16.5. No se desactivó esta configuración.

Se revisaron dashboard y calendario a 375, 768, 1280 y 1440 px: sin desbordamiento horizontal,
logo cargado y navegación adaptada. El menú móvil se probó con teclado y Escape. El calendario mostró
18 sesiones en 15 días; el 20 de enero reunió tres sesiones. El filtro Tablaroca conservó cinco sesiones
y sus horarios 16:30–20:30, el avance a febrero mostró cero sesiones, y el regreso a enero restauró
la consulta. Las flechas movieron selección y foco entre fechas; Agenda mostró las 18 sesiones.
El calendario público no presentó enlaces administrativos. Se corrigió el aviso de carga diferida del logo.

37 pruebas unitarias pasaron, incluidas fechas, años bisiestos, cambios de mes y límites de zona horaria.
`next typegen`, TypeScript, lint y compilación de producción se ejecutaron correctamente durante la validación.
Se comprobaron contrastes base entre 5.91:1 y 14.20:1 para las combinaciones principales.
La implementación y los límites se describen en `docs/DISENO_FRONTEND.md`.

No hubo altas de registros de negocio, cambios de esquema ni implementación de autenticación/autorización.
Se conservaron RLS y las restricciones locales del prototipo. Sin commit, push, despliegue o Jenkins.

Comprobación final: el botón Hoy volvió al 15 de diciembre de 2026 incluso después de mover la selección
al día 16 dentro del mismo mes. El filtro del dashboard mostró febrero sin ediciones ni meta inventada,
y restauró enero con cinco de diez ediciones, 18 sesiones y 70 horas. La consola de las rutas revisadas
quedó sin errores o advertencias. Los 23 bundles de cliente de la compilación final no contienen
credenciales secretas. Se restauró el viewport del navegador y el servidor quedó activo en loopback.


## Rediseño visual independiente — diciembre de 2026

Se aplicó la versión actualizada de frontend-design, sin consultar los prototipos anteriores de
Figma. La composición usa sidebar claro por tareas, header compacto, tipografía Inter, superficies
neutras y rojo institucional contenido. Se reutiliza public/ICIC.jpg mediante InstitutionalLogo.

El dashboard pasó a una tabla operativa de ediciones con métricas compactas, vistas de Programación
y Demanda por curso y columna secundaria de planeación, pendientes y sesiones. Cursos y Ediciones
integran filtros, tablas, acciones y paginación. Solicitudes presenta un resumen dividido entre
catálogo y temas externos y una tabla individual. Los formularios comparten ancho de lectura,
secciones y controles; se conservan sus acciones y validaciones. El calendario real mantiene Mes,
Agenda y filtros con estilos adaptados a las superficies claras. El catálogo público conserva su
shell independiente y comparte identidad. Los módulos aún pendientes se identifican en navegación.

La segunda pasada visual corrigió desbordamiento del selector de periodo en móvil, densidad de
filas, metadatos redundantes y alineación/anchura de filtros. El dashboard se verificó a 320, 375,
768, 1280 y 1440 px sin desbordamiento horizontal de página. Se revisaron también catálogo,
ediciones, solicitudes, calendario/agenda, portal y formulario en los tamaños pertinentes.
Las tablas anchas conservan desplazamiento interno identificado y accesible por teclado.
La validación de curso vacío conservó la categoría capturada, mostró errores y enfocó course-title,
sin persistir un curso. El menú móvil cerró con Escape y restauró foco y scroll.

Enero sigue mostrando cinco ediciones y 18 sesiones reales. El filtro Tablaroca muestra cinco
sesiones y sus horarios. Las vistas de Programación y Demanda funcionan; febrero muestra cero
ediciones y ausencia de meta configurada. Se restauró enero y el viewport habitual al terminar.
La consola de la revisión final no mostró errores ni advertencias.

Validaciones locales completadas: next typegen → npm run lint → tsc --noEmit → npm run build,
todas con salida correcta. npm test: 37 pruebas aprobadas. La compilación generó 33 páginas.
git diff --check terminó con código 0 (avisos de conversión LF/CRLF del repositorio).
El contraste comprobado de texto y estados principales va de 4.79:1 a 14.98:1; el borde de
control alcanza 3.12:1 sobre blanco. Esto no constituye una auditoría completa de accesibilidad.
Los 23 bundles JavaScript de cliente no contienen la clave privilegiada configurada.

No se cambiaron servicios, esquema, tarifas, reglas de negocio, configuración ni controles de
seguridad en este hito visual. Autenticación y autorización siguen aplazadas. No hubo registros
de negocio ni mensajes externos durante las pruebas, migraciones, commit, push, despliegue o
ejecución de Jenkins. El servidor de desarrollo quedó en http://127.0.0.1:3000.
El detalle de componentes y límites se actualizó en docs/DISENO_FRONTEND.md.


## 17 de diciembre de 2026 — Borrado definitivo de cursos sin relaciones

Se agregó /admin/cursos/[id]/eliminar, accesible desde la papelera del listado y
«Revisar y eliminar curso» en la edición. La revisión identifica título, fecha/hora de alta
en Aguascalientes, UUID, slug y estado. Incluye conteos sin excluir archivados: ediciones,
sesiones, tarifas, intereses, ofertas, órdenes, inscripciones, pagos, solicitudes del portal
y auditoría. Cualquier relación bloquea la eliminación. No se borran personas ni hijos.

La confirmación exige ELIMINAR y aceptación expresa. La Server Action comprueba nuevamente
el contexto local/DEV y Origin, valida el comando y llama a la RPC del servidor. La transacción
bloquea el curso con FOR UPDATE, comprueba revisión y relaciones, elimina exactamente ese UUID
sin CASCADE y conserva una constancia mínima en audit_events. Las FK abortan relaciones no
contempladas; los errores no producen una confirmación de éxito. Se invalidan las vistas afectadas.
La función y su revisión solo tienen EXECUTE para service_role; RLS permanece intacto.
No se implementó autenticación/autorización ni se modificó infraestructura.

La migración 20261217000100_safe_course_deletion.sql se revisó con dry-run y se aplicó
únicamente al DEV confirmado igxhaubdnfdyfmogadkd. No elimina datos al aplicarse.

Se identificaron dos cursos con el mismo nombre de Formación de Auditores ISO 14001.
El usuario confirmó expresamente el borrado de 1605a8f9-4434-4c5f-9867-5ed1304e4810,
creado el 17/12/2026 a las 12:11 (Aguascalientes), inactivo y con todos los conteos en cero.
Se eliminó mediante el nuevo formulario del navegador; el listado confirmó el resultado.
Una lectura posterior de Supabase verificó su ausencia y una única constancia de auditoría.
El curso original 1bbfd01f-89a5-4312-9e7a-83cf6c415298 se conserva activo, con su edición,
dos sesiones y tres tarifas. Su eliminación se probó como bloqueada sin intentar borrarlo.

Validación: 39 pruebas unitarias aprobadas. Pruebas SQL con ROLLBACK aprobadas: permisos,
confirmación, revisión obsoleta, relación añadida después de revisar, hijos/ediciones archivadas,
interés archivado, FK adicional, atomicidad, repetición del borrado y conservación de un curso
homónimo y una persona. La primera ejecución del ensayo detectó que PostgreSQL no permite
una FK desde tabla temporal a tabla persistente; se corrigió el fixture transaccional y se repitió
correctamente. Se comprobó que no quedó su tabla de prueba ni personas/cursos temporales.

Revisión visual a 320, 375, 768, 1280 y 1440 px, sin desbordamiento horizontal de página.
Se comprobaron foco, estado disabled, ambas condiciones para habilitar el botón, estado pendiente,
bloqueo por relaciones, navegación y éxito real del flujo. La segunda pasada revisó controles
móviles, el catálogo posterior y sus acciones visibles. Consola sin errores/advertencias.

Pipeline final: next typegen → npm run lint → tsc --noEmit → npm run build, correcto.
Compilación de 34 páginas, incluida la ruta dinámica de eliminación. Sin commit, push,
despliegue o ejecución de Jenkins. El prototipo mantiene su acceso exclusivo por loopback.


## 17 de diciembre de 2026 — Generador de sesiones y ampliación de enero

Se agregó SessionGenerator dentro de ProgramEditor, reutilizando componentes, tokens y el modelo
de calendario existentes. Permite rango inclusivo con días de la semana o selección múltiple de
fechas en el calendario del periodo. Se captura una hora inicial/final común. El generador valida
fechas, orden de horas, periodo y máximo de 100 sesiones; añade sin sustituir identidades,
omite duplicados exactos y aborta el lote si hay traslapes o filas incompletas. Las filas siguen
siendo editables y las fechas de la edición se amplían cuando hace falta. No guarda ni publica
por generar: la persistencia sigue utilizando el formulario, servicio y RPC existentes.

Tras confirmar el usuario enero de 2027, IVA opcional de 16% solo para público con factura,
precios finales para afiliado/estudiante, mínimos 5/10 y campos pendientes, se cargaron:
Valuación Inmobiliaria (18–22, 16–20, presencial); AutoCAD y Civil 3D Nivel 1
(25–29, 09–14, virtual/Zoom); Arranca tu Emprendimiento con IA (20, 16:30–18:30,
presencial, sin costo); BIM Essentials (18–22, 16–20, virtual/Zoom).
Instructor, ubicación/enlace y cupo máximo siguen por confirmar. Los temarios se entregan
individualmente. Todos son borradores habilitados para registrar interés, sin inscripción
confirmada ni aprobación/publicación operativa.

Datos canónicos adicionales en data/planning/january-2027-additional.json; carga atómica con
UUID estables en supabase/planning/202701_additional_four_dev.sql. Se usan las RPC de programación
ya instaladas. Un reintento no modifica otro curso/edición ni vuelve a habilitar una oferta retirada.
No hubo migración de esquema. Solo se cargaron estas cuatro actividades en el DEV autorizado.
Los datos existentes y la edición adicional de Automatización de Tareas Administrativas con IA
capturada por el usuario se conservaron.

Se verificaron en Supabase los horarios locales frente a UTC, modalidades, mínimos, tarifas
incluido Estudiante $4,582.50 para AutoCAD/Civil, IVA por factura y campos pendientes.
La oferta del portal suma nueve actividades, 34 sesiones y 137 horas; el calendario administrativo
incluye además la otra edición del usuario y muestra diez ediciones/39 sesiones.

43 pruebas unitarias aprobadas. Pruebas nuevas: rangos, días hábiles, fechas salteadas, bisiestos,
errores de fechas/horas/periodo, límite de sesiones, conservación de IDs, duplicados, traslapes
y validación del lote adicional. El JSON canónico coincide con el payload SQL.
Pipeline next typegen → lint → tsc --noEmit → build completado correctamente; 34 páginas generadas.
git diff --check correcto.

Navegador: se generaron cinco sesiones continuas con ampliación de fechas, luego el ejemplo
14,15,18,19,20 a las 16:30–20:30; no se guardó ninguna edición de prueba. En una edición real
se verificó que regenerar conserva los IDs y no duplica, y que un horario superpuesto se rechaza.
Revisión visual a 320,375,768,1280 y1440 px sin desbordamiento horizontal de página.
Se revisaron calendario multiselección, controles móviles, foco, feedback y edición individual.
La segunda pasada corrigió textos singulares y verificó el detalle público de AutoCAD/Civil:
cinco sesiones 09–14, Zoom por confirmar y total público con factura $6,107.40.

Durante la primera revisión de un detalle público, Turbopack abortó con un panic interno
de referencia de tarea faltante. Se eliminó exclusivamente .next/dev (caché generada, con ruta
verificada dentro del workspace), se compiló producción y se reinició el servidor en loopback.
El detalle y la revisión final cargaron correctamente, con consola sin errores/advertencias.
No se cambió la versión de Next, configuración, Jenkins, seguridad, RLS, auth o servicios externos.
Sin envíos a personas, commit, push o despliegue.


## 17 de diciembre de 2026 — Coherencia de estado del catálogo y bloqueo de borrado

Se investigó el reporte de Tablaroca que parecía seguir activo tras guardar Inactivo.
La lectura directa de Supabase confirmó active=false para 0edc34b5-ac0b-4ec3-a5f5-3c468819d6a9.
La edición a03c79b3-0f8d-42c1-9fa4-ce754387c479 conserva status=borrador. Son estados distintos.
La revisión encontró una edición, cinco sesiones, tres tarifas, un interés y dos solicitudes
del portal (conteos de todos los estados, incluidos archivados); por eso can_delete=false.

Se corrigió el mensaje que remitía repetidamente a desactivar: ahora reconoce cuando el curso
ya está inactivo y explica que las relaciones bloquean el borrado. Incluye enlaces a las ediciones,
solicitudes y ficha sin sugerir que volver a desactivarlo habilita eliminar.

Las mutaciones de curso comparten revalidateCourseViews: invalidan el layout /admin existente,
incluidas sus páginas dinámicas y selectores, y las vistas públicas relacionadas. Antes la
actualización invalidaba solo una parte de esas rutas. CourseForm se identifica por UUID y
revisión para renovar sus valores controlados cuando cambia la versión recibida del servidor.

La hidratación de ediciones incorpora course_active desde la tabla courses, preservando false
con ?? y usando null para un curso no disponible. El listado, filtro, detalle y formulario
distinguen Catálogo: Inactivo de Estado de edición: Borrador. El detalle permite acceder al
editor correcto del estado del catálogo. No cambia el estado de la edición al desactivar un curso.

Navegador: se consultó la revisión, se abrió la ficha con Inactivo seleccionado y se guardó
manteniendo ese mismo estado. El catálogo mostró Inactivo; se regresó sin recarga manual a la
revisión y a la edición, que conservaron el estado correcto. El borrado permaneció bloqueado,
sin botón de confirmación. Se volvió a la ficha y el selector conservó false.
El portal mostró ocho actividades y ninguna tarjeta de Tablaroca.
Revisión a 375,768,1280 y1440 px sin desbordamiento de página. Segunda pasada visual de la
explicación y sus enlaces. Consola de la comprobación final sin errores/advertencias.

43 pruebas existentes aprobadas, incluida persistencia de active=false y protecciones de borrado.
next typegen → npm run lint → tsc --noEmit → npm run build: correctos. Se generaron 34 páginas.
git diff --check correcto. Servidor restaurado en 127.0.0.1:3000; vista de revisión verificada
después de compilar. No se borró ningún dato, ni se reactivó Tablaroca, ni se aplicaron migraciones.
Se mantienen seguridad local/DEV, RLS y autenticación/autorización aplazadas. Sin despliegue o Jenkins.


## Componentes shadcn/ui en administración — 17 de diciembre de 2026

Se aplicó frontend-design sin consultar Figma. Se incorporaron desde el registro oficial
new-york-v4 Button, Input, Textarea, Native Select, Card, Badge, Table, Checkbox, Sheet,
Tabs y Calendar. La configuración vive en components.json; las primitivas se adaptan a
los tokens ICIC y conservan las APIs existentes. El logo public/ICIC.jpg permanece intacto.
Dependencias fijadas: radix-ui 1.9.0, react-day-picker 10.0.3 y date-fns 4.4.0.
La procedencia y el aviso MIT se documentan en DISENO_FRONTEND y THIRD_PARTY_NOTICES.

AdminShell utiliza Sheet para navegación móvil, con cierre al navegar/cambiar a escritorio,
Escape y restauración del foco. Dashboard, cursos, ediciones y solicitudes utilizan los
componentes de Table. Los formularios conservan sus nombres, opciones nativas, valores
FormData, validaciones, confirmaciones y estados de envío; Checkbox mantiene el valor on.

AdministrativeCalendar adapta Calendar con celdas de sesiones, horario de Aguascalientes,
selección, detalle diario y teclado. Tabs conecta Mes/Agenda. El generador emplea Calendar
en modo multiple, restringido al periodo, y Checkbox para los días de la semana del rango.
La lógica de generación, duplicados, traslapes y guardado explícito no cambia.

Revisión en navegador local: calendario/agenda, filtro por BIM Essentials, mes siguiente,
cruce de mes con flechas, Hoy y salto al mes; selección de 14, 18 y 20 de enero con tres
sesiones de 16:00 a 20:00 añadidas solo al formulario; checkbox de ubicación y su input
nativo con valor on; menú móvil con Escape y retorno al disparador; catálogo y búsqueda
sin coincidencias; comprobación del portal con las primitivas compartidas.
Segunda pasada a 320, 375, 768, 1280 y 1440 px entre formularios, dashboard, catálogo y
calendario. Se corrigió el recorte de columnas del selector en formularios estrechos,
se tradujeron las etiquetas de selección y se verificó el límite de teclado del periodo.
Las tablas anchas se desplazan en su propia región, sin desbordar la página. La consola
no registró nuevos errores después de las correcciones.

Validación final: next typegen, ESLint, tsc --noEmit y next build exitosos en ese orden;
35 páginas generadas. npm test: 45 pruebas aprobadas, 0 fallidas. Prettier y git diff
--check correctos. Validación local; no se ejecutó Jenkins. No hubo migraciones,
escrituras de negocio, eliminaciones, cambios de autenticación ni autorización.


## shadcn/ui en el portal del cliente — 18 de diciembre de 2026

Se aplicó frontend-design sobre las primitivas existentes, sin consultar Figma ni añadir
paquetes. PublicShell conserva cabecera horizontal, logo oficial public/ICIC.jpg,
navegación pública y pie propios. La navegación utiliza Button/asChild y Sheet a la
derecha para móvil; sus enlaces no incluyen administración. Los estilos específicos
se aíslan en src/components/portal/portal.css, importado por el layout público.

El catálogo compone Card/Header/Content/Footer con las fechas, modalidades, tarifas,
búsqueda y categorías existentes. Se distinguen falta de oferta y filtros sin resultados;
Limpiar filtros restablece únicamente el estado local. El registro utiliza Card y Checkbox,
con controles existentes Input, NativeSelect, Textarea y Button. Se mantiene la Server
Action submitPortalInterest, Zod, RPC, request_id, edición, payload y respuesta genérica.
Checkbox envía on y restaura su valor después de una validación fallida. El foco del error
apunta al control visible mediante su ID; el progreso y el éxito conservan su significado.

La cuadrícula antes denominada AdministrativeCalendar pasa a SessionMonthCalendar,
compartida por ambos contextos. El portal utiliza Calendar y Tabs para Mes/Agenda, con
las consultas y enlaces públicos existentes. Se mantienen filtro, Hoy, salto al mes,
detalle por día y America/Mexico_City. RePág/AvPág navegan por los meses del servidor;
los meses fuera de 2000–2099 se rechazan en la selección.

Revisión de navegador: filtro BIM, búsqueda sin coincidencias y limpieza, detalle del
curso y formulario independiente, casilla de contacto, errores persistentes y foco.
Dos envíos deliberadamente inválidos comprobaron: falta de intención de contacto recibe
foco en Checkbox; nombre demasiado corto recibe foco en Nombre completo, con la casilla,
actividad, comentarios y request_id conservados. Ambos se rechazan antes del acceso a
la BD. No se envió una solicitud válida ni se probó un nuevo guardado real en Supabase.

Se verificaron selección del 20 de enero, detalle con enlaces a actividades públicas,
Mes/Agenda, filtro persistente al cambiar de mes, ausencia de sesiones en febrero,
RePág y Hoy. Se comprobó también el calendario administrativo después de la extracción
compartida. Menú móvil: apertura, Escape, devolución del foco y navegación/cierre.
Segunda pasada en 320, 375, 768, 1280 y 1440 px, sin desborde de página. Se ajustaron
el selector de mes apilado a 320 px y comentarios con altura mínima de 96 px. Consola
sin errores ni advertencias en la revisión. Contrastes calculados: texto secundario
5.99:1, selección de navegación 5.65:1, aviso 5.63:1, botón principal 6.39:1, foco 6.60:1
y borde de campo 3.12:1; no constituye una auditoría completa de accesibilidad.

Validación final después de los ajustes: next typegen, npm run lint, tsc --noEmit y
npm run build correctos en ese orden; 35 páginas generadas. npm test: 45 aprobadas,
0 fallidas. Prettier y git diff --check correctos. Los archivos de acciones, esquema,
repositorio público, cliente Supabase y migraciones permanecen sin cambios. No se
implementaron autenticación/autorización ni se ejecutaron despliegues o Jenkins.


## Portal storefront — frontend-client-design — 18 de diciembre de 2026

Se aplicó la nueva skill pública, sin consultar Figma. El usuario confirmó que no había
fotografía institucional y autorizó usar un banco de imágenes. Se verificaron seis fotos
gratuitas de Unsplash y su licencia; los WebP locales, autores y fuentes se documentan en
RECURSOS_PORTAL.md y public/portal/photo-sources.json. La cabecera y el pie conservan el
logo oficial public/ICIC.jpg. Las fotos se identifican como referencias, sin atribuirlas a ICIC.

La dirección usa blanco cálido, tipografía oscura, rojo contenido, cabecera horizontal con
fotografía arquitectónica, buscador protagonista y categorías procedentes de la oferta real.
El catálogo usa Card y Button personalizados, NativeSelect y Sheet para filtros móviles.
Grid verificado: una columna a 360/390 px, dos a 768, tres a 1024 y cuatro a 1440. Las tarjetas
incluyen fotografía 16:10, nombre completo, periodo, modalidad, sesiones/duración y tarifa
mínima con tipo de participante. El cálculo usa priceQuote existente, sin cambiar reglas
comerciales. No se agregaron reseñas, urgencia, pagos, favoritos ni disponibilidad ficticia.

Archivos principales: src/components/portal/public-shell.tsx y portal.css;
src/modules/portal/catalog-query.ts y presentation.ts; componentes course-catalog.tsx,
course-card.tsx, live-views.tsx e interest-form.tsx; páginas públicas de detalle, empresas y
seguimiento. Los tokens y refinamientos se acotan al portal y sus Sheet, sin editar primitivas
compartidas. No se añadieron paquetes, rutas duplicadas ni columnas de imagen en la BD.

Búsqueda por Enter, categorías, modalidad, mes y orden por fecha/nombre actualizan parámetros
públicos permitidos. Detalle y breadcrumb conservan filtros; Atrás restaura consulta y campo.
Los cambios rápidos toman el estado de window.location para evitar perder filtros mientras
useSearchParams termina su transición. El input se conserva sin remontarlo por cada filtro.
El periodo de la fuente es una fecha completa: solo su presentación/comparación de filtro se
normaliza a YYYY-MM. Los datos persistidos se conservan intactos.

La ficha separa título y fotografía, sesiones, condiciones, tarifas y resumen de edición. La
acción de interés aparece antes de los datos secundarios del resumen y dirige al formulario
por ancla con foco. Se mantienen la edición explícita, request_id, Server Action, Zod, RPC y
respuestas del servicio. Las ediciones múltiples tienen enlaces explícitos por grupo. No se
habilita preinscripción ni se muestra una confirmación de inscripción o reserva de cupo.
Empresas y seguimiento conservan los límites funcionales del prototipo. Los posibles accesos
virtuales privados no se imprimen en la nueva ficha.

Revisión inicial y segunda pasada visual en navegador: 360, 390, 768, 1024 y 1440 px, además
de reflujo a 720 px como referencia de layout; no fue una medición formal de zoom 200%.
Se revisaron recortes de fotos, proporciones, nombres extensos, contraste, búsqueda con Enter,
sin coincidencias, limpieza, orden y filtros combinados, filtros de mes con datos reales,
regreso desde ficha y navegación Atrás, Sheet móvil, cierre con Escape y retorno de foco.
Registro inválido con nombre corto: foco en Nombre completo, casilla marcada y request_id
conservados. No se envió una solicitud válida ni se efectuaron escrituras de negocio.
La agenda pública, las páginas de empresas y seguimiento y los enlaces de navegación siguen
funcionando. Se ajustaron jerarquía móvil, CTA de ficha, altura de comentarios, carga de las
imágenes principales y lectura del hero en tableta. Sin nuevos errores o advertencias de consola
tras las correcciones; no se midieron métricas de producción LCP/INP/CLS ni se certificó WCAG.

Contrastes calculados sobre superficies efectivas de tokens: texto principal 15.01:1,
secundario 5.92:1, categoría seleccionada 14.08:1, texto de hero sobre su placa clara 13.34:1,
CTA 6.39:1 y borde de campo 3.12:1. Se respeta reduced motion en las microinteracciones.

Validación final: next typegen, ESLint, tsc --noEmit y next build correctos; 35 páginas
generadas. npm test: 45 aprobadas, cero fallidas. Prettier y git diff --check correctos.
Comparación SHA-256 inicial/final de 14 rutas protegidas: administrador, primitivas UI,
calendario compartido, globals.css, servicios y esquemas del portal, Supabase, cotizador,
paquetes/lockfile y configuración Next sin cambios. Se reutilizó el servidor local por loopback.
No se ejecutaron migraciones, autenticación, Jenkins, despliegues ni cambios de infraestructura.


## Prototipo v2 y skill de mejora de interfaz — 25 de diciembre de 2026

A petición del usuario se retomó Figma como referencia y se rediseñaron sus 14 pantallas. El
prototipo navegable, las capturas y un plugin que lo dibuja en Figma están en `docs/diseno/`.
Usa los tokens actuales de `src/app/globals.css`, cursos de la oferta de enero y personas,
importes y conteos ficticios.

Cambios de criterio frente a las pantallas originales: los interesados se ordenan por a quién toca
contactar; demanda y planeación se unen; el pago muestra comprobante, estado de cuenta y resultado
antes de validar; y se añade el expediente de grupo, con alumnos, saldos y costo en un solo lugar.

La skill `.claude/skills/icic-mejora-interfaz` indica cómo llevarlo al sistema por módulos y qué
datos del prototipo todavía no existen en el servidor: siguiente paso del interesado, captura del
costo, comprobantes, respuesta previa, asistencia por sesión y mensajes.

Comprobado en navegador: 15 vistas a 375 px sin desplazamiento horizontal; validación de pago y
su efecto en el grupo, abono, rechazo, filtros sin coincidencias, mensaje enviado y asistencia.
El plugin se probó con una API simulada (18 marcos); falta ejecutarlo en Figma. No se modificaron
`src/`, dependencias, migraciones ni datos, y no se ejecutó la validación del sistema.


## Expediente de grupo y portal del cliente aplicados — 25 de diciembre de 2026

Se llevó el prototipo v2 al sistema local en dos partes. Solo cambió la presentación: rutas,
acciones, campos, permisos, base de datos y reglas de pago siguen igual.

**Grupo (`/admin/ediciones/[id]`).** Abre con la situación («Faltan 2 inscritos para abrir»), los
alumnos con su pago y saldo, y a un lado las cuentas, lo que falta para operar y las sesiones. Las
órdenes grupales y los alumnos sin tarifa no se suman y la pantalla lo avisa. El estado de pago pasó
de `directory.tsx` a `registrations/payment-state.ts` para compartir la misma regla.

**Portal.** Catálogo a tres columnas con un enlace por tarjeta; ficha con precio y registro a la
derecha; Pedir información, Empresas y Seguimiento con textos más breves. `portal.css` se reescribió
sin reglas repetidas. El portal sigue registrando interés, sin preinscribir ni apartar lugar.

El prototipo del portal se alineó con ese comportamiento y ganó Empresas y Calendario; el plugin
tiene ahora 20 marcos. La skill `frontend-client-design` describe el diseño vigente en su sección 0.

Validación: typegen, ESLint, tsc y build correctos; 52 pruebas aprobadas. En navegador, con datos
ficticios y un servicio simulado, 11 rutas a 375, 768 y 1024 px sin desplazamiento horizontal;
registro inválido con foco en el campo y texto conservado. No se probó con la base DEV.

`npm ci` falla porque a `package-lock.json` le faltan `@emnapi/core`, `@emnapi/runtime` y
`@emnapi/wasi-threads`. Se instaló con `npm install --no-save`; el lockfile no se modificó.

## 2026-12-25 · Rediseño minimalista del panel y del portal

### Motivo

El usuario no veía cambios: las entregas anteriores solo cubrieron el expediente de
grupo y el portal, mientras Inicio, Interesados, Inscripciones y Pagos conservaban su
diseño. Pidió rehacerlo de cero, minimalista y sencillo de usar.

### Resultado

- Un solo tema para panel y portal en `globals.css`, con Instrument Sans. Se retiró
  Inter, así que la compilación ya no descarga fuentes de Google.
- Menú superior en lugar de barra lateral y contenido en una columna centrada.
- Inicio: pendientes, sesiones y grupos del mes. Las solicitudes del portal y las
  horas-hombre quedan en secciones plegables.
- Listas con menos columnas. La afiliación y la tarifa se consultan en la ficha del
  alumno; «Ver sus solicitudes», en el detalle del interés; eliminar curso o edición,
  en su ficha.
- Pagos: estados como pestañas (mismo parámetro `pago`) y cada orden plegable. Los
  enlaces `#o-<orden>` abren la orden al llegar.
- Grupo: el formulario de la edición queda en «Editar datos de la edición».
- Portal: buscador al centro y filtros en un panel lateral en todos los tamaños.

No cambiaron rutas, acciones de servidor, nombres de campos, consultas, permisos,
reglas de pago ni base de datos.

### Validación

ESLint, TypeScript, 52 pruebas y build correctos. Navegador con datos ficticios:
18 rutas a 375 px sin desplazamiento horizontal y revisión visual a 1360 px. No se
enviaron formularios ni se revisó con los datos de DEV.

## 2026-12-25 · Plugin de Figma con el diseño vigente

### Resultado

- Figma tenía cargado `icic-intelligence-v2/`, cuyo `code.js` solo mostraba un aviso y
  se cerraba. Por eso el archivo quedaba vacío.
- Ese `code.js` ahora dibuja 24 pantallas del diseño minimalista, tomadas del sistema
  con datos ficticios, en la página «Diseño minimalista».

### Validación

Ejecución completa con un Figma simulado: 24 pantallas, enlaces entre ellas y revisión
visual. Pendiente ejecutarlo dentro de Figma.

## 2026-12-25 · Tablero institucional y portal tipo tienda

### Motivo

El usuario rechazó la versión minimalista por simple. Pidió un panel con la estructura
de Admindek, colores de la CMIC, horas-hombre en gráfica de puntos, registros e
ingresos por mes, y cursos al estilo de Udemy. Sustituye la dirección minimalista.

### Resultado

- Panel: menú lateral oscuro, tarjetas y tablas con orden, columnas, paginación y
  exportación a CSV en Inscripciones y alumnos del grupo. Acceso rediseñado.
- Inicio: horas-hombre (inscritos confirmados por horas de sesión), personas
  registradas, ingresos validados con FECAP aparte y avance de inscripciones.
- Portal: buscador en la cabecera, portada, temas, tarjetas y ficha con franja oscura.
  Se retiró «Fotografías de referencia · Créditos»; el origen sigue en
  `public/portal/photo-sources.json`.
- Dependencias nuevas: chart.js, react-chartjs-2, @tanstack/react-table, motion,
  react-hook-form, @hookform/resolvers y sonner. No se copió código de Admindek. Quedan
  fuera Tiptap (la descripción se guarda como texto simple) y TypeScript 7.
- Plugin de Figma regenerado con 24 pantallas del diseño nuevo.

Inicio agrega consultas de solo lectura a `people`, `payments` e `icic_directory`. No
cambiaron rutas, acciones de servidor, campos, permisos, reglas de pago ni base de datos.

### Validación

ESLint, TypeScript, 56 pruebas y build correctos. Con datos ficticios, 24 rutas a 375 y
1024 px sin desplazamiento horizontal; búsqueda, categorías, orden de tabla y errores de
acceso probados. No se enviaron formularios, no se revisó con los datos de DEV y el
plugin no se ha ejecutado dentro de Figma.

## 2026-12-28 · Preinscripción desde el portal, primera etapa de pagos

### Decisiones del usuario

- Estudiante y público general ven la misma cuenta; afiliado ve otra. Se asume que el público
  con precio de afiliado conserva la cuenta de público.
- El precio de afiliado a público general se usa para completar grupos con 3 o 4 personas.
- La preinscripción no aparta lugar. Si no hay pago el día que inicia el curso, se retira.
- El saldo FECAP se consulta a mano en la plataforma oficial de ICIC con el nombre de la
  empresa o persona física y su RFC. No depende de la afiliación.
- Contabilidad acepta facturar a afiliados sin sumar IVA. A estudiantes tampoco se les suma
  mientras el usuario no indique otra cosa.
- Los comprobantes irán a un bucket privado de Supabase Storage. Sustituye la regla de usar
  solo Google Drive (RN-32 a RN-34).

### Resultado

- La ficha del curso permite preinscribirse: tarifa, método, factura, total y folio.
- El folio se asigna siempre. Si el contacto coincide con otra persona, la orden se crea
  cuando el personal confirma la identidad, con el mismo folio y el total mostrado.
- Pagos muestra el método elegido, la empresa y el RFC, y permite confirmar la tarifa de
  afiliado o estudiante indicada por el cliente.
- «Pedir información» conserva el registro de interés, sin orden ni folio.

### Pendiente

- Cargar las cuentas en `payment_accounts`. Sin ellas el portal dice que el equipo las
  compartirá.
- Siguientes etapas: seguimiento con enlace privado, carga y revisión de comprobantes;
  constancia fiscal; autorización FECAP; exentos y confirmación sin costo; retiro de
  preinscripciones sin pago; correos.

### Validación

ESLint, TypeScript, 58 pruebas y build correctos. La migración y sus pruebas, junto con las
suites SQL de portal, cobros y borrado, pasaron en un PostgreSQL temporal en memoria. En
navegador, a 375 y 1280 px, con lecturas de DEV y guardado simulado: errores, cambio de total,
datos conservados y folio. No se revisó Pagos en navegador ni se escribió en Supabase.

### Aplicación en DEV

Con autorización del usuario se aplicó `20261228000100_portal_preregistration.sql` en
`igxhaubdnfdyfmogadkd`, tras una simulación que la mostró como único cambio pendiente. La
prueba SQL pasó en DEV y revirtió sus datos: siguen 12 órdenes, 12 inscripciones y 2
solicitudes del portal. `anon` no tiene acceso a las cuentas ni a la función.

Las cuentas bancarias las carga el usuario; no se guardan en el repositorio. Los comprobantes
usarán un bucket privado nuevo. `course-images` es público y queda solo para portadas.

## 2026-12-28 · Seguimiento, comprobantes y carta FECAP, segunda etapa de pagos

### Resultado

- Al preinscribirse, el cliente recibe un enlace privado (`/mi-inscripcion/<token>`). Ahí paga
  ahora o después, sube archivos y ve su avance. El folio solo no da acceso.
- Transferencia: se indica como concepto el participante y el curso, sin acentos y en 40
  caracteres, que es el límite de SPEI. La referencia numérica son los últimos 7 dígitos del folio.
- FECAP: razón social o nombre y RFC, carta descargable (`public/documentos/carta-fecap.docx`,
  machote 2025 entregado por el usuario) y envío de la carta firmada en PDF o foto.
- Factura: el cliente sube su Constancia de Situación Fiscal.
- Pagos muestra los archivos y permite aprobar, por el total o como abono, o rechazar con un
  motivo que ve el cliente. Aprobar usa `icic_record_payment`, con las mismas reglas de cobro.
- Si la carta FECAP se rechaza, el cliente puede pagar por transferencia.

### Detalles técnicos

- El enlace es el id de la solicitud u orden firmado con HMAC y `SUPABASE_SECRET_KEY`. Cambiar
  esa clave invalida los enlaces; se copian de nuevo desde Pagos. Vence 60 días después del
  curso y se anula al insertar su id en `revoked_tracking_links`.
- Bucket privado `comprobantes`, 4 MB, PDF y JPEG. El tipo se decide por el contenido; las fotos
  se reducen a 2000 px y pierden sus metadatos. El personal abre los archivos con enlaces de un minuto.
- El límite de Server Actions subió a 4.3 MB.

### Pendiente

- Aviso de privacidad, plazo de conservación y quién puede ver las constancias fiscales.
- Constancia emitida o factura entregada, exentos, retiro de preinscripciones sin pago y correos.

### Validación

ESLint, TypeScript, 60 pruebas, suites SQL y build correctos. En navegador, con una base
ficticia en memoria: preinscripción, archivo falso rechazado, foto reducida, constancia,
rechazo, segundo envío, aprobación e inscripción, y la carta FECAP a 375 px.

`20261228000200_portal_documents.sql` quedó aplicada en DEV el 28 de diciembre. Ahí pasaron las
pruebas SQL, que revierten sus datos, y se comprobó el bucket con un archivo de prueba ya
borrado: sin acceso público, tipos no permitidos rechazados y enlace temporal correcto.
Falta una preinscripción completa desde el portal con datos ficticios.

## 2026-12-28 · Observaciones del usuario sobre portal, inicio y pagos

- **Inicio:** «Solicitudes del portal» va primero, con los pendientes de todos los meses:
  contactos por confirmar y pagos en revisión. Antes solo contaba los del mes elegido.
- **Ficha del curso:** fechas, horario, modalidad, duración, instructor, lugar y precio con más
  tamaño y peso. En las tarjetas del catálogo resaltan fechas, horario y precio.
- **Actividades sin costo:** solo piden nombre, empresa si aplica, celular y correo. No muestran
  tarifa, pago ni factura; se registran como público general. La empresa se ve en Pagos y en la ficha.
- **Contactos del portal:** las opciones ahora son «Es [nombre], que ya está en el sistema» y
  «Es otra persona», con el dato que coincide y lo que ocurre con cada una.
- **Afiliación:** elegir la tarifa de afiliado en el portal marca «Afiliado» en la ficha del
  alumno. El personal la comprueba al confirmar la tarifa.
- **Pagos:** la referencia indica qué escribir según el método. El historial muestra quién aprobó,
  dato que ya se guardaba; por eso el nombre no se usa como referencia.

`20261228000300_portal_affiliation.sql` quedó aplicada en DEV el 28 de diciembre. También marcó como
afiliada a la única persona ya preinscrita con esa tarifa. La inscripción a
actividades sin costo se resolvió en la entrada siguiente.

Validación: ESLint, TypeScript, 61 pruebas, suites SQL y build. En navegador, con una base ficticia,
a 1280 y 375 px.

## 2026-12-28 · Inscripción automática sin costo y pendientes en el inicio

- **Actividades sin costo:** la persona queda inscrita al registrarse, desde el portal o desde el
  panel. El mínimo no limita el registro. Solo limita el cupo, si la edición lo tiene. Un contacto
  repetido queda inscrito cuando el personal confirma quién es.
- **Inicio:** «Solicitudes del portal» solo muestra lo pendiente: contactos por confirmar y pagos
  en revisión. Lo atendido desaparece de la lista.
- **Portal:** el cliente lee «Inscribirme» e «inscripción». Internamente, los cursos con costo
  siguen como preinscripción hasta validar el pago, y el portal lo aclara antes de enviar.

`20261228000400_free_enrollment.sql` quedó aplicada en DEV el 28 de diciembre, sin cambios en los datos existentes.

Validación: ESLint, TypeScript, 61 pruebas, suites SQL y build. En navegador, con una base ficticia,
a 1280 px.

## 2026-12-28 · Aviso de clientes nuevos por contactar

- El inicio muestra a quien se inscribe a un curso con costo o pide información, con teléfono,
  correo y «Marcar atendido». Se listan 5, primero los más antiguos.
- Salen de la lista al marcarlos, al recibir o registrar un pago, al inscribirse o al cancelarse.
  Confirmar un contacto repetido también lo marca como atendido.
- Lo recibido antes de este aviso se considera atendido.

La migración `20261228000500_portal_new_contacts.sql` quedó aplicada en DEV el 28 de diciembre.

Validación: ESLint, TypeScript, 61 pruebas, suites SQL y build. En navegador, con una base ficticia,
a 1280 px.

## 2026-12-28 · Lista de asistencia en Excel

- La ficha del grupo ofrece «Descargar lista de asistencia» desde que los inscritos llegan al mínimo
  y hay sesiones. No se ofrece en grupos cancelados o reprogramados.
- Lleva logotipo, curso, datos del grupo, una columna por sesión y los inscritos en orden alfabético.
  Los preinscritos no aparecen. Es para el instructor: no incluye contacto ni pagos.
- Es una copia de salida. Lo que el instructor marque en el archivo no regresa al sistema.
- Se agregó `exceljs` 4.4.0, con `unzipper` y `uuid` fijados en versiones corregidas (`overrides`).
  Va en `serverExternalPackages` porque trae módulos opcionales que no se pueden empaquetar.

Validación: ESLint, TypeScript, 63 pruebas, build y descarga con una base ficticia, con y sin sesión.
Falta abrir el archivo en Excel.

## 2026-12-28 · Limpieza de datos de prueba en DEV

- Con autorización se borraron una persona ficticia, sus 2 inscripciones (folios 68 y 69), 2 órdenes,
  2 pagos, 3 intereses, 2 solicitudes del portal y 3 archivos del bucket `comprobantes`.
- Quedan 20 personas, 12 inscripciones, 12 órdenes, 0 pagos y 0 archivos.

## 2026-12-28 · Aceptación de contacto y personas por mes del curso

- Cada solicitud del portal guarda cuándo aceptó el cliente que ICIC lo contacte y la ficha de
  inscripción lo muestra. Solo cubre el seguimiento de ese curso, no promociones. Las solicitudes
  anteriores quedan sin fecha porque no se guardó.
- «Personas registradas» del inicio y su gráfica cuentan personas distintas por el mes del curso que
  les interesa o al que se inscribieron, no por el día en que se capturaron. No se borró a nadie.
- Sin mes elegido, el inicio abre en enero de 2027 y después en el mes en curso.
- Los ingresos siguen contándose por el mes en que se validó el pago.

La migración `20261228000600_portal_contact_acceptance.sql` quedó aplicada en DEV el 28 de diciembre.

Validación: ESLint, TypeScript, 63 pruebas, suites SQL, build y navegador con una base ficticia.

## 2026-12-28 · Mostrar u ocultar un grupo en el portal

- Los grupos nuevos nacen ocultos (`portal_interest_enabled=false`) y el panel no tenía cómo
  mostrarlos: por eso faltaban 2 de 10 cursos en el catálogo.
- La ficha del grupo dice si está visible y permite cambiarlo. El listado marca «Oculto en el portal».
- Para mostrarlo necesita curso activo, mes, tarifas y ser un grupo público y abierto. Los privados
  no se pueden publicar.
- Ocultarlo conserva las inscripciones. Los contactos por confirmar de un grupo oculto no se pueden
  resolver hasta mostrarlo de nuevo.
- No requiere migración.

Validación: ESLint, TypeScript, 64 pruebas, build y navegador con una base ficticia.

## 2026-12-28 · El portal cambia de mes solo

- Decisión: el catálogo y el calendario del cliente muestran solo los grupos del mes en curso. Al
  terminar el mes se ocultan y aparecen los del siguiente, con hora de México. Si el mes no tiene
  grupos, se muestra el siguiente que tenga; por eso en diciembre de 2026 se ve enero de 2027.
- Los grupos nuevos se muestran sin un paso aparte. «Ocultar del portal» queda para excepciones.
- La ficha y el listado distinguen visible, programado para su mes, mes terminado y oculto.
- El calendario del panel abre en el mes en curso a partir de enero de 2027.

La migración `20261228000700_portal_groups_visible_by_default.sql` quedó aplicada en DEV el 28 de diciembre.

Validación: ESLint, TypeScript, 65 pruebas, suites SQL, build y recorrido con una base ficticia y el
reloj en diciembre, 31 de enero, 1 de febrero y 1 de marzo.

## 2026-12-30 · Acceso administrativo y logotipo en alta resolución

- El acceso pasa a una tarjeta blanca con fotografía a la izquierda y formulario a la derecha, según
  la referencia del usuario. El fondo amplía los arcos del emblema de ICIC con sus rojos y grises.
- `public/ICIC.png` (1080 × 437 px, transparente) sustituye a `public/ICIC.jpg` en panel, portal y
  lista de asistencia. Su texto es negro: va siempre sobre superficie clara. En el menú del panel y el
  pie del portal se usa solo el óvalo, `public/ICIC-emblema.png`, sin recuadro blanco.
- La fotografía `public/login/capacitacion.webp` es de Yan Krukov, en Pexels (7698707), entregada
  por el usuario.
- No cambian la autenticación ni las validaciones.

## 2026-12-30 · Pie del portal

- `src/components/portal/portal-footer.tsx`: presentación, Enlaces de interés, Contacto, Sobre
  Nosotros y línea de derechos, con los datos que entregó el usuario.
- «Registrar interés» pasa a «Más información». Se retira del pie la nota sobre validar el pago.

## 2026-12-30 · Imagen mensual del calendario

- El calendario del cliente muestra la imagen del mes consultado, con «Ver en grande» y «Descargar».
  Sin imagen, la página queda como antes.
- En Administración → Calendario se sube, reemplaza o quita la del mes abierto. Acepta JPG, PNG o
  WebP; el servidor la convierte a WebP de hasta 1600 px de ancho.
- Bucket público `calendarios`, ruta `AAAA-MM/<uuid>.webp`, sin tabla: vale la más reciente del mes.
  Sin políticas de escritura; solo sube el servidor tras comprobar al administrador.

La migración `20261230000100_calendar_posters.sql` quedó aplicada en DEV el 30 de diciembre y se subió
la imagen de enero de 2027. Una carga anónima fue rechazada.
- En el portal, desde 1024 px, la imagen va a la izquierda y las sesiones a la derecha; en pantallas
  menores, una debajo de otra. `data-day` del calendario usa la fecha ISO: antes dependía del idioma
  del equipo y causaba un error de hidratación.
- El calendario del portal queda sin filtros, agenda ni detalle fijo. Tocar un curso abre su detalle en
  una ventana; tocar un día, todas sus sesiones. La lupa busca por mes, por curso o por ambos. El
  calendario del panel conserva sus filtros, agenda y detalle. Componente nuevo: `components/ui/dialog.tsx`.
- Seguimiento de la inscripción (`/mi-inscripcion/[token]`) en dos columnas: a la izquierda importe, folio,
  participante, datos bancarios y comprobante; a la derecha foto, fechas, horario, modalidad, lugar e
  instructor. En celular el pago va primero. Los datos del curso se leen aparte (`getTrackedCourse`): si
  fallan, el pago se muestra igual. Sin cambios en la base de datos.
