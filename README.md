# ICIC Intelligence

Sistema de gestión e inteligencia de capacitación de ICIC–CMIC Aguascalientes.
Monolito modular con Next.js App Router, TypeScript, Tailwind CSS y Supabase.

## Despliegue

[Guía de Vercel con Supabase de desarrollo](docs/VERCEL.md). El panel usa Supabase Auth y requiere un perfil activo con rol admin.

## Estado del prototipo

La primera etapa del frontend administrativo incluye:

- Layout compartido, menú lateral, encabezado, navegación móvil y enlaces accesibles.
- Dashboard con oferta, sesiones, demanda mensual y revisión de contactos desde Supabase.
- Páginas de entrada para clientes, solicitudes, seguimiento, demanda, planeación,
  calendario, catálogo de cursos, inscripciones, pagos, asistencia, comunicaciones y reportes.
- Componentes shadcn/ui adaptados a ICIC: botones, campos, Native Select, tablas,
  tarjetas, badges, Checkbox, Tabs, Sheet y Calendar; se conservan las secciones de formulario y encabezados propios.

La interfaz usa una dirección visual propia: sidebar claro agrupado por tareas, tablas operativas,
métricas compactas y formularios por secciones. La identidad institucional utiliza el logotipo oficial
`public/ICIC.png`, tipografía Inter y tokens compartidos. Los módulos pendientes se identifican en la navegación.
El dashboard consulta el plan mensual y sus pendientes; ambos calendarios incorporan cuadrícula mensual,
filtros, navegación, agenda y detalle diario. Implementación y límites: [diseño frontend](docs/DISENO_FRONTEND.md).
El administrador utiliza Calendar de shadcn/ui para la consulta mensual y la selección de días
en el generador de sesiones, Tabs para Mes/Agenda y Sheet para la navegación móvil.
La configuración está en `components.json`; las primitivas viven en `src/components/ui`.

El programa base de enero de 2027 incluye nueve actividades (lote inicial de cinco y ampliación de cuatro),
con 34 sesiones y 137 horas. El portal muestra únicamente la oferta habilitada de cursos activos.
Los registros adicionales capturados desde administración se conservan por separado.
El catálogo administrativo permite crear, listar y editar cursos en Supabase DEV.
Solicitudes permite capturar intereses individuales, consultar el historial y vincular temas al catálogo.
Ediciones permite planear grupos del mismo curso y registrar su histórico, separados por mes.
En «Sesiones y horarios → Generar sesiones con horario común» se puede elegir un rango y días de la semana,
o marcar días específicos en un calendario. El generador conserva las sesiones existentes, omite duplicados
exactos, rechaza traslapes y amplía las fechas de la edición cuando hace falta. Después de revisar las filas,
pulsa «Guardar cambios» o «Crear edición» para persistirlas; generar no guarda ni publica por sí solo.
Los demás módulos administrativos conservan sus páginas de entrada. Drive y Resend
continúan desactivados en estos flujos. El acceso al panel requiere Supabase Auth y un perfil administrativo activo.

## Catálogo administrativo conectado

El alta se realiza desde [administración](http://127.0.0.1:3000/admin/cursos):

- /admin/cursos: listado con búsqueda, filtro de estado y paginación.
- /admin/cursos/nuevo: creación de un curso del catálogo.
- /admin/cursos/[id]/editar: edición y activación/desactivación.
- /admin/cursos/[id]/eliminar: revisión de relaciones y confirmación de borrado definitivo.

El icono de papelera del listado y «Revisar y eliminar curso» en la edición llevan
a la misma revisión. Muestra nombre, fecha de alta, UUID y conteos de relaciones,
incluidos los registros archivados. El borrado solo se habilita si todos están en
cero y exige escribir `ELIMINAR` y aceptar la consecuencia permanente.
El servidor repite la comprobación, bloquea revisiones obsoletas y elimina el curso
en una transacción sin cascadas, conservando una constancia técnica en auditoría.
Los cursos con ediciones, interesados, registros de auditoría u otras relaciones
se conservan; pueden desactivarse para retirarlos del portal.
Desactivar un curso no elimina sus relaciones ni habilita el borrado. El estado del catálogo
(Activo/Inactivo) es independiente del estado de cada edición (Borrador, Finalizada, etc.).
Después de guardar, las vistas administrativas relacionadas y el portal se invalidan juntos
para evitar que las páginas visitadas o precargadas mantengan estados anteriores.
La migración correspondiente es `20261217000100_safe_course_deletion.sql`.

El navegador llama a Server Actions de Next.js. El servidor valida los datos con
Zod y utiliza un servicio y un repositorio para acceder a Supabase. La clave
secreta permanece exclusivamente en módulos de servidor. Cada operación comprueba
el entorno, el dominio y los permisos en el servidor.

En .env.local deben existir las variables del [ejemplo](.env.example), con la
URL y las claves del proyecto DEV. Además:

```dotenv
ICIC_DATA_ENV=development
ICIC_SUPABASE_DEV_PROJECT_REF=TU_PROJECT_REF_DEV
```

La referencia debe coincidir con el hostname de NEXT_PUBLIC_SUPABASE_URL. Sin
configuración DEV confirmada, el módulo falla cerrado. Las mutaciones también
requieren un origen coincidente. En Vercel se exige HTTPS.

Se conserva la unicidad del identificador (slug) y la edición rechaza formularios
desactualizados para evitar sobrescribir cambios de otra ventana. No se eliminan
cursos; pueden marcarse inactivos. No se ejecutan migraciones ni se crean datos
automáticamente al arrancar.

El portal consulta ediciones habilitadas para recibir interés, junto con sus sesiones y tarifas.
Un curso activo no abre inscripciones ni vuelve visible automáticamente una edición.

## Solicitudes individuales conectadas

Empieza desde [Registrar interés](http://127.0.0.1:3000/admin/solicitudes/nueva).
Si alguien pregunta por Tablaroca y no existe el curso:

1. Busca y selecciona a la persona existente o captura nombre y al menos teléfono o correo.
2. Deja «No existe en el catálogo / tema nuevo», escribe «Tablaroca» y guarda.
3. Consulta su ficha y la bandeja `/admin/solicitudes`: se conserva el tema sin `course_id`.
4. Después de revisar el tema, crea un curso desde la ficha. El formulario vuelve a la solicitud
   con el nuevo curso seleccionado; confirma «Vincular curso». Se conserva el texto y el historial.

La captura no crea automáticamente cursos, ediciones ni inscripciones. Persona, interés y evento
se guardan en una transacción RPC; una clave por formulario evita duplicar una captura al reintentar.
El teléfono mexicano de 10 dígitos se normaliza con +52 y el correo con minúsculas. Las coincidencias
de contacto exigen elegir explícitamente a una persona o confirmar que otra persona comparte el contacto;
no hay fusión automática ni restricción única sobre los contactos.

Una nueva consulta de la misma persona sobre el mismo curso o tema abierto añade historial al interés
existente. El tema original también identifica consultas después de vincular el curso. Si hay varios
destinos posibles o un interés duplicado al vincular, se requiere revisión manual.

La bandeja muestra solicitudes individuales paginadas (20), un filtro de temas abiertos sin curso y
hasta 50 grupos con personas únicas. La agrupación normaliza mayúsculas, acentos y espacios; nombres
diferentes se revisan manualmente. Se consideran abiertos `registrado`, `espera_oferta`, `oferta_enviada`
e `inscripcion_pendiente`, excluyendo inscripciones preinscritas/confirmadas del mismo curso y mes.
La selección de oferta y el ranking configurable de planeación siguen pendientes.
La ficha muestra los 100 eventos más recientes. La selección de cursos permite buscar y muestra hasta
25 coincidencias; la búsqueda de personas por nombre muestra hasta 20.

La búsqueda de cursos muestra resultados visibles con estado y número de interesados, además de
filtrar el selector. «Ver personas interesadas» abre las solicitudes abiertas de ese curso.
En `/admin/cursos` la columna **Interesados** permite consultar a las mismas personas. La bandeja
`/admin/solicitudes` también muestra hasta 50 cursos del catálogo con personas interesadas y permite
abrir los temas fuera del catálogo. El nombre de cada persona abre sus solicitudes y «Ver datos e
historial» abre su ficha. Los filtros por curso, tema y persona se conservan al paginar.

Migraciones versionadas, aplicadas únicamente al DEV confirmado `igxhaubdnfdyfmogadkd`:

- `20261211000200_individual_interest_flow.sql`: captura transaccional, vinculación e indicadores.
- `20261211000300_reuse_linked_interest_topic.sql`: continuidad al consultar un tema ya vinculado.
- `20261211000400_course_interest_visibility.sql`: conteo de personas únicas por curso y filtros
  consistentes de solicitudes por curso, tema normalizado, persona y estado abierto.
- `20261211000500_editions_and_interest_periods.sql`: ediciones administrativas, precio público,
  periodo solicitado, asignación a edición y clasificación mensual de demanda.

Las funciones solo son ejecutables por `service_role`; RLS permanece habilitado y cada lectura/escritura
valida el entorno en el servidor. Los eventos históricos pueden tener `staff_id` nulo.
La tabla de claves de captura contiene datos del formulario: su política de retención y limpieza se debe
definir antes de usar datos reales. No se envían mensajes ni se registran consentimientos implícitos.

Prueba transaccional (solo DEV, con sesión de Supabase CLI; revierte sus datos):

```powershell
$env:SUPABASE_TELEMETRY_DISABLED = '1'
npx supabase db query --remote=igxhaubdnfdyfmogadkd --file supabase/tests/individual_interest_flow.sql --yes
```

Este corte permite solicitudes individuales desde administración y desde el catálogo del cliente.
Las solicitudes empresariales, el seguimiento comercial completo y las inscripciones persistentes quedan pendientes.

## Ediciones y demanda por periodo

- `/admin/ediciones`: listado paginado con filtros por curso, mes y estado.
- `/admin/ediciones/nueva`: elegir un curso existente y capturar grupo, mes, origen institucional o
  por demanda, fechas, modalidad, ubicación, mínimo de participantes, precio público base e impuesto en MXN.
- `/admin/ediciones/[id]`: consulta y edición, solicitudes vinculadas y conteos de preinscritos/confirmados
  reales de esa edición. Incluye accesos a la demanda del curso en el mes y a otra edición del mismo curso.
- `/admin/ediciones/[id]/eliminar`: revisión y confirmación de borrado permanente solo para borradores
  sin relaciones de negocio. La operación también quita sus sesiones y tarifas; conserva una constancia
  técnica y bloquea ediciones con solicitudes, órdenes, inscripciones, pagos, asistencia o historial.

El formulario permite borradores de planeación, cancelación sin inscripciones activas y registro histórico
finalizado con fechas pasadas. No publica oferta: aprobación, confirmación de instructores/espacios, conflictos de recursos
y publicación quedan para otro corte. Se conservan en consulta los estados del esquema que ese flujo requiera.
El precio vacío significa por definir y cero significa gratuito; no se presupone una tasa de impuesto.
No se modifican pagos, asistencia ni inscripciones al marcar una edición histórica como finalizada.

Cada interés tiene un `period_month` opcional independiente de su fecha de captura y una `edition_id`
opcional. Los registros anteriores conservan mes nulo; no se deduce a partir de nombres ni fechas de alta.
Al capturar, «Mes solicitado» permite enero, febrero u otro mes. La ficha permite corregir su periodo y
asignarlo a un borrador del mismo curso/mes; registra el cambio en el historial y rechaza duplicados.
Si alguien desea otro mes además del original, se registra otra consulta para ese nuevo periodo.

Las consultas repetidas de la misma persona, curso/tema y mes reutilizan el interés. Otro mes permite
un interés independiente. Las vistas de solicitudes y los enlaces de sus grupos conservan el mes en los
filtros y la paginación, con opciones Todos los periodos y Sin periodo. El catálogo también filtra interesados
por mes. Una edición con solicitudes/inscripciones no puede cambiar de periodo desde el formulario.

Por curso y mes se cuentan personas únicas con prioridad confirmada > preinscrita > interesada pendiente.
Una inscripción confirmada en enero no excluye un interés de febrero. Las solicitudes atendidas permanecen
en el histórico y dejan de sumar a pendientes. En Todos los periodos se muestran personas únicas de cada
categoría agregada; una persona puede pertenecer a categorías distintas en meses distintos, por lo que
no deben sumarse esas cifras como si representaran un solo mes. Sin periodo se consulta por separado.
La asignación a una edición expresa interés, sin reserva de cupo, oferta enviada ni inscripción automática.

Ejemplo histórico de DEV, ahora archivado: un curso **PRUEBA · Revit I** (`prueba-revit-i`), edición de enero 2026 finalizada
con diez confirmados ficticios y febrero 2026 en borrador con cinco interesados. Enero es gratuito, con
órdenes/inscripciones ficticias cargadas como fixture para verificar lectura de métricas, sin pagos reales.
El curso y ambas ediciones se crearon desde administración. El primer interés de febrero y su asignación
también se capturaron desde la UI. `supabase/fixtures/revit_periods_dev.sql` completa el ejemplo con datos
de prueba y claves estables, vinculado exclusivamente a esos UUID del DEV confirmado. No es un flujo
operativo de confirmación de inscripciones y no se ejecuta automáticamente al arrancar o en Jenkins.

Pruebas de integración reversibles:

```powershell
$env:SUPABASE_TELEMETRY_DISABLED = '1'
npx supabase db query --remote=igxhaubdnfdyfmogadkd --file supabase/tests/edition_period_flow.sql --yes
```

Verifican el caso 10/5, reutilización por mes, histórico, jerarquía sin doble conteo, asignación,
reintentos, conflictos de revisión, fechas y permisos. La suite anterior de intereses también se mantiene.
RLS permanece habilitado, las RPC son exclusivas de `service_role` y cada operación usa el contexto DEV autorizado.

La migración `20261217000200_safe_edition_deletion.sql` agrega la revisión y el borrado transaccional
de ediciones. Se aplicó y registró en el historial del proyecto `igxhaubdnfdyfmogadkd` el 17 de
diciembre de 2026; no se ejecuta automáticamente en otros entornos. `supabase/tests/edition_deletion.sql`
comprueba permisos, revisión obsoleta, relaciones archivadas, protección frente a FK adicionales,
borrado atómico y conservación de sesiones, tarifas e historial; la prueba SQL aún no se ha ejecutado.

## Programa inicial de enero de 2027

El [plan de enero](http://127.0.0.1:3000/admin/ediciones?periodo=2027-01) contiene cinco actividades
en el primer lote, todas en borrador, con 18 sesiones y 70 horas. El curso se conserva en el catálogo
y cada grupo tiene su edición. Las fechas discontinuas se guardan como sesiones individuales en
`edition_sessions`; las horas se interpretan en America/Mexico_City y se almacenan como timestamptz.

| Actividad | Fechas de enero 2027 | Horario | Mínimo |
|---|---|---|---:|
| Análisis de Precios Unitarios | 4, 5, 6, 7 y 8 | 16:00–20:00 | 5 |
| Tablaroca | 14, 15, 18, 19 y 20 | 16:30–20:30 | 5 |
| Reforma Fiscal 2027 (charla gratuita) | 20 | 16:30–18:30 | 10 |
| Integración de Expedientes y Propuestas Técnicas | 18, 20, 22, 25 y 26 | 16:00–20:00 | 5 |
| Formación de Auditores ISO 14001:2015 (título completo en catálogo) | 11 y 12 | 16:00–20:00 | 5 |

Antonio de Loera y Vega Guerrero se capturaron como responsables
propuestos; los demás quedan pendientes. Las aulas/salón permanecen por confirmar y los temarios
vacíos se marcan para entrega individual. No se crearon perfiles de instructor a partir de nombres
provisionales, ni se enviaron mensajes o temarios. Alcanzar el mínimo no publica automáticamente.

Regla de tarifas indicada por el usuario, configurada en estos cuatro cursos:

- Afiliado: 1800 MXN finales; estudiante: 1300 MXN finales.
- Público general: 2300 MXN; con solicitud de factura se añaden 368 MXN (16%), total 2668 MXN.
- La charla tiene las tres tarifas en cero. El cálculo de cotización usa centavos y redondeo entero.
- El IVA condicional solo se permite en público; las tarifas finales no admiten impuesto fijo adicional.

El detalle y formulario muestran programa, fechas/horas, responsable propuesto, lugar pendiente, mínimos,
tarifas por tipo y la condición de factura. La asignación real de participantes, solicitud de factura,
pagos y emisión de documentos corresponden al posterior flujo operativo de inscripciones.

Migraciones aplicadas únicamente a DEV:

- `20261215000100_edition_program_sessions_prices.sql`: programa transaccional, tarifas, sesiones,
  datos provisionales, entrega de temario y sesiones en borradores.
- `20261215000200_final_prices_invoice_tax.sql`: impide impuestos fijos adicionales a tarifas finales.

Fuente revisable: `data/planning/january-2027.json`. `node scripts/prepare-january-plan.mjs` sincroniza
su payload con `supabase/planning/202701_initial_five_dev.sql`, sin conectar con la BD. La carga usa
claves estables y una sola transacción; reutiliza cursos por nombre normalizado y rechaza duplicados
dudosos. Repetirla conserva las ediciones y los cambios posteriores del formulario; no actualiza sus
datos iniciales sobre una edición ya creada. Para cambios posteriores se utiliza administración.
No se ejecuta al arrancar ni en Jenkins y no asigna automáticamente intereses previos a enero.

`supabase/tests/edition_program_flow.sql` verifica sesiones, zona horaria, tarifas, IVA condicional,
reintento, conflicto de revisión, rechazo de traslapes y permisos, revirtiendo sus registros.

## Portal del cliente

El portal del cliente tiene layout, encabezado, navegación y pie de página propios,
separados de `/admin`. No muestra enlaces al panel administrativo.

La dirección pública vigente sigue `frontend-client-design`: cabecera fotográfica con búsqueda,
categorías reales y grid de 1/2/3/4 columnas. Búsqueda, categoría, modalidad, mes y orden se
conservan en la URL y al volver del detalle. Las fichas separan fotografía, sesiones, tarifas,
resumen de edición y formulario de interés. Las tarifas mínimas identifican el tipo de participante;
el cálculo sigue usando el cotizador existente. Las fotografías de banco autorizadas son
recursos locales de referencia, con [fuentes y licencias](docs/RECURSOS_PORTAL.md).

- `/` y `/cursos`: catálogo desde Supabase, con búsqueda, categorías y estado sin resultados.
- `/cursos/[slug]`: sesiones, tarifas, condiciones provisionales y formulario de interés por edición.
- `/calendario`: calendario mensual y agenda de sesiones; enero de 2027 reúne las cinco actividades reales y sus 18 sesiones.
- `/empresas`: orientación al catálogo; la captura empresarial completa sigue pendiente.
- `/solicitudes`: formulario individual con selección de actividad, validación de servidor y guardado real.
- `/mi-inscripcion`: explicación del seguimiento con el equipo; sin expedientes ficticios.
- `/mi-inscripcion/demo`: retirada (404).

Las pantallas se encuentran en `src/app/(public)/`. El grupo `(public)` organiza
el código y no forma parte de las URLs. Los componentes y el acceso a datos están en
`src/modules/portal/` y `src/components/portal/`. Solo las primitivas de interfaz
en `src/components/ui/` y la vista de sesiones de `src/modules/calendar/` se comparten con administración.
El portal utiliza Card para la oferta y el registro, Checkbox para la intención de contacto,
Calendar y Tabs para Mes/Agenda y Sheet para el menú público móvil. Conserva su cabecera,
navegación y pie propios; sus ajustes visuales están aislados en `src/components/portal/portal.css`.
La incorporación de estos componentes mantiene la Server Action, la validación Zod, la clave
por formulario y los contratos del registro de interés.

La ficha del curso ofrece además la preinscripción con folio, tarifa, método y factura
(`icic_capture_portal_registration`). No reserva lugar ni registra pagos. Lo que sigue describe
el registro de interés de «Pedir información».

El formulario usa una Server Action con Zod y una RPC transaccional privada. El servidor deriva
curso y mes de la edición elegida; no acepta identidad, importes, origen ni periodo del navegador.
Una clave por formulario permite reintentar sin duplicar la captura. La respuesta del cliente
no expone coincidencias ni identificadores de personas. Un contacto nuevo crea persona, interés
y evento, con preferencia por esa edición. No crea inscripciones, reservas, cobros ni envíos.

Las coincidencias de contacto quedan en `/admin/solicitudes/portal`, enlazada desde Solicitudes
y el dashboard. El personal verifica la identidad y elige a una persona existente o confirma
un perfil separado para un contacto compartido. Solo después se incorpora al conteo de interesados.
Una consulta repetida de la misma persona para el mismo curso y mes reutiliza su interés abierto.

Solo se muestran ediciones públicas, con curso activo, sin archivar y con `portal_interest_enabled=true`.
Ese valor se cambia en la ficha del grupo, con «Mostrar en el portal» u «Ocultar del portal». El catálogo muestra solo el mes en curso o, si no tiene grupos, el siguiente que tenga.
Los estados admitidos son borrador, aprobada y publicada. Mostrar un borrador como **planeado**
para recibir interés no constituye aprobación ni publicación operativa. Las sedes, responsables
pendientes se muestran como tales; los temarios se compartirán individualmente.

Migraciones DEV aplicadas: `20261215000300_portal_interest_and_archiving.sql` y
`20261215000400_portal_public_visibility.sql`. Se mantienen RLS, claves exclusivamente en servidor,
dominios autorizados y comprobación de origen en las escrituras.

`supabase/planning/202701_portal_launch_dev.sql` habilitó exclusivamente las cinco ediciones reales
y archivó los cursos PRUEBA, Excel y FASAR confirmados como pruebas, sus solicitudes y los perfiles
ficticios identificados. Los contactos reales asociados se conservaron. El archivo es reversible
mediante `archived_at`; no se borraron órdenes, inscripciones ni historial. No volver a cargar los
fixtures históricos en este DEV operativo. Los datos utilizados en la prueba del navegador también
quedaron archivados, con cero intereses de prueba visibles.

`supabase/tests/portal_interest_flow.sql` verifica captura, reenvío, identidad, resolución, archivo,
visibilidad privada y permisos en una transacción con rollback. `npm test` incluye validaciones del portal.

La ruta de ejemplo no implementa el acceso seguro de una inscripción real. El
flujo con tokens individuales, caducidad, hash y validaciones de servidor queda
pendiente para la integración con el backend.

## Ejecutar en Windows

Con las dependencias instaladas:

```powershell
npm run dev
```

Abrir [el portal del cliente](http://127.0.0.1:3000/cursos) o [el dashboard administrativo](http://127.0.0.1:3000/admin/dashboard).
La raíz `/` muestra el catálogo público y `/admin` redirige al dashboard. El comando escucha en
`127.0.0.1` de manera predeterminada.

Para una instalación limpia usar `npm ci`; el lockfile está versionado.
No es necesario reinicializar Supabase ni ejecutar migraciones para recorrer el frontend.

## Validación y CI

```powershell
npx next typegen
npm run lint
npx tsc --noEmit
npm test
npm run build
```

El Jenkinsfile incorpora estas verificaciones y una etapa Unit Tests. Jenkins trabaja desde su propio
checkout y solo validará estos cambios cuando estén publicados y se ejecute el job.
Este hito no añade migraciones ni despliegues al pipeline.

Para revisar el build de producción **solo en este equipo**:

```powershell
$env:ICIC_LOCAL_PROTOTYPE = "true"
npm start
# Al terminar el servidor con Ctrl+C:
Remove-Item Env:ICIC_LOCAL_PROTOTYPE
```

La opción anterior solo permite la vista previa local. Para Vercel sigue [la guía de despliegue](docs/VERCEL.md).

## Estructura

```text
src/
  app/
    (public)/             Portal del cliente, con layout independiente
    admin/                Panel administrativo y sus rutas
  components/
    portal/               Encabezado y navegación del cliente
    admin/                Shell y vistas de administración
    ui/                   Primitivas compartidas
  lib/
    admin/navigation.ts   Definición central de módulos administrativos
    utils.ts              Composición de clases Tailwind
  modules/
    courses/              Validación, servicio, repositorio y UI del catálogo DEV
    interests/            Captura individual, historial, conteo y vinculación DEV
    editions/             Ediciones, precio público, periodos y métricas por edición
    portal/               Catálogo, registro individual, validación y revisión privada
    dashboard/            Resumen mensual conectado a Supabase
  proxy.ts                Validación del dominio y renovación de sesión
```

La lógica de negocio y el acceso a datos se incorporarán dentro de sus módulos,
sin concentrarlos en `page.tsx`. La navegación conserva rutas explícitas para
permitir que cada módulo evolucione de manera independiente.

Referencia: [contexto de arquitectura v0.4.0](docs/ICIC_Intelligence_Contexto_Arquitectura_v0.4.0.md).
Avances y validación: [bitácora](docs/BITACORA.md).

El siguiente corte funcional será confirmar responsables y espacios, validar recursos y aprobar la oferta para
habilitar el flujo operativo de preinscripciones sobre la oferta que hoy recibe interés.
