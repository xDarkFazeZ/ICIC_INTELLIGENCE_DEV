# ICIC Intelligence — Arquitectura y contexto de continuidad

> Preinscripción y comprobantes, 28 de diciembre de 2026. El usuario decidió guardar los comprobantes en un bucket privado de Supabase Storage. Esta decisión sustituye el uso exclusivo de Google Drive en las secciones 4.3 y RN-32 a RN-34; implementada con el bucket `comprobantes`. Véase la [bitácora](BITACORA.md).

> Actualización de portadas, 18 de diciembre de 2026. El bucket público existente `course-images` se destina únicamente a fotografías autorizadas. El servidor local valida y recodifica WebP de 800 × 450 px. El curso permanente comparte `image_path` e `image_alt` entre ediciones. La migración requiere autorización antes de aplicarse en DEV. Google Drive continúa reservado a comprobantes privados. Véase [gestión de portadas](PORTADAS_CURSOS.md).

**Versión de contexto:** 0.4.0 · 9 de diciembre de 2026  
**Proyecto:** Sistema de Gestión e Inteligencia de Capacitación, ICIC–CMIC Delegación Aguascalientes.  
**Estado:** Planeación e infraestructura inicial completadas; Jenkins build #4 exitoso. Siguiente hito: prototipo funcional local; autenticación/autorización aplazadas. Supabase concluido según el usuario; falta evidencia independiente del estado remoto de las tablas.

> **Instrucción para retomar en otro chat:** Lee todo el archivo antes de proponer cambios; empieza por «Resumen ejecutivo de continuidad» y la sección 6. No reinicies el proyecto ni reinstales herramientas ya operativas. Mantén las decisiones aceptadas, distingue hechos verificados, declaraciones del usuario y propuestas; revisa el código actual antes de editar. Juan quiere un prototipo funcional primero, sin implementar todavía login, sesiones ni roles. No interpretes esto como permiso para exponer el panel o desactivar RLS. Si hay archivos de código más recientes, tienen prioridad como evidencia de implementación. No ejecutar migraciones duplicadas ni modificar producción. Explica los cambios y valida con Git y Jenkins. Actualiza la bitácora al cerrar cada hito.

## 0. Resumen ejecutivo de continuidad

- Proyecto: ICIC Intelligence, sistema integral de gestión e inteligencia de capacitación de CMIC/ICIC Aguascalientes. Juan desarrolla en Windows con VS Code y PowerShell, desde distintos equipos.
- Repositorio: [xDarkFazeZ/ICIC_INTELLIGENCE_DEV](https://github.com/xDarkFazeZ/ICIC_INTELLIGENCE_DEV/tree/main), rama `main`. Nombre de la tarea Jenkins: `develop` (no equivale a una rama Git). Última revisión del repositorio: público; se recomendó cambiar a privado, sin confirmación de ese cambio. `package.json` con `private: true` no vuelve privado el repositorio.
- Supabase Cloud de desarrollo: el usuario informó que terminó la configuración; SDK y CLI figuran en `package.json`. No se dispone de salida de migraciones remotas ni consulta de tablas. No pedirle repetir todo; verificar solo lo necesario al conectar el primer módulo.
- Jenkins LTS 2.580.3 local en Windows, `http://localhost:8080`; pipeline de CI probado con éxito (build #4). Sin Docker obligatorio ni servidor OCI por ahora. CD, Vitest y Playwright pendientes.
- Decisión expresa más reciente: aplazar autenticación y autorización para obtener un prototipo funcional. Datos ficticios, DEV, acceso local, RLS intacto, credenciales privilegiadas solo servidor; prohibido desplegar un panel administrativo abierto.
- Próximo trabajo: estructura del panel (layout, sidebar, navbar, navegación, componentes), conexión controlada con Supabase y primer catálogo de cursos. El diseño de 14 pantallas en Figma, las 37 reglas de negocio y la migración inicial se conservan en este documento. No se ha confirmado código funcional de estos módulos todavía.
- Forma de acompañamiento: instrucciones por pasos con comandos PowerShell, explicar qué hace cada cambio, comprobar resultados y evitar dar por ejecutado lo que solo se propone.

## 1. Visión y objetivo

Crear una plataforma web para captar demanda de capacitación, planear la oferta mensual y gestionar el ciclo completo de clientes, cursos, inscripciones, pagos, asistencia y comunicaciones. La meta inicial es ofrecer 10 cursos mensuales: 5 de iniciativa institucional y 5 seleccionados por demanda real. La distribución es configurable y la decisión final de programar corresponde al personal autorizado.

Problemas que resuelve: solicitudes dispersas en WhatsApp, teléfono y atención presencial; falta de seguimiento de prospectos; cursos programados sin medir demanda; duplicidad de registros; comprobantes difíciles de relacionar con participantes; pagos que no coinciden con listas finales; ausencia de indicadores y confirmación de asistencia. El sistema centralizará toda la gestión y sustituirá las hojas de cálculo como herramienta operativa.

## 2. Decisiones acordadas y límites del MVP

| Tema | Decisión |
|---|---|
| Arquitectura | Monolito modular, un repositorio y una base de datos por entorno; no microservicios ni backend Express separado. |
| Portal público | `cursos.cmicags.mx` (subdominio propuesto, aún no configurado). Catálogo, interés, preinscripción, seguimiento individual y asistencia. Sin botón de acceso administrativo. |
| Panel interno | `gestionicic.cmicags.mx` (propuesto). En el prototipo solo local; autenticación y autorización obligatorias antes de exponerlo, independientes de la URL. |
| Desarrollo | Next.js ejecutándose localmente, Supabase **Cloud** remoto de desarrollo, sin Docker obligatorio. Esta decisión reemplaza el README v0.3 que priorizaba Supabase local. |
| Integración continua | Jenkins local Windows, GitHub y `Jenkinsfile` versionado; build #4 exitoso. CD pendiente. |
| Prioridad | Prototipo funcional con datos ficticios primero; login, sesiones y roles después, antes de cualquier exposición del panel. |
| Datos | PostgreSQL de Supabase como fuente oficial. Nada de Excel o Google Sheets, ni como intermediario ni para operación o reportes. |
| Migraciones | SQL versionado en Git; cliente Supabase; sin Prisma en el MVP. |
| Comprobantes | Google Drive institucional privado. Conservar IDs y metadatos en PostgreSQL, no binarios ni Supabase Storage para comprobantes. |
| Correo | Resend para avisos transaccionales automáticos (pendiente de configurar dominio, credenciales y cuotas). |
| WhatsApp | Click to Chat, manual asistido: generar texto, copiarlo o abrir conversación con el número del expediente y texto precargado. El personal pulsa Enviar. No Twilio, ni Meta Cloud API, ni automatización no oficial de WhatsApp Web. |
| Cliente | Sin cuenta obligatoria en el MVP; acceso a «Mi inscripción» mediante enlace individual seguro. |
| Hosting futuro | OCI o Vercel; decisión pendiente según presupuesto institucional. |
| Diseño | Figma editable, 14 pantallas conceptuales; Tailwind + shadcn/ui; sin navegación interactiva implementada en Figma. |

## 3. Stack y arquitectura lógica

- Next.js App Router + TypeScript, React, Tailwind CSS y shadcn/ui.
- Supabase PostgreSQL, Auth, Realtime (cuando proceda), Cron; `@supabase/supabase-js`, `@supabase/ssr`, `zod`.
- Google Drive API para almacenamiento documental, Resend para correo, Click to Chat como enlace generado del lado de la aplicación.
- Git/GitHub (repositorio existente; privado recomendado), VS Code, npm, Node.js 24.11.0 y Jenkins 2.580.3 local. Versiones observadas: npm 11.6.1, Next.js 16.5.1, ESLint `^9.39.5`. No asumir que las demás dependencias siguen iguales sin revisar el repositorio.
- Zona horaria de operación: `America/Mexico_City`; moneda MXN. Persistir instantes con `timestamptz`; mostrar horarios locales.

```mermaid
flowchart TD
    P[Portal público: cursos.cmicags.mx] --> N[Next.js / presentación y API]
    A[Panel interno: gestionicic.cmicags.mx] --> N
    N --> S[Servicios de aplicación y autorización]
    S --> M[Módulos y reglas de dominio]
    M --> DB[(Supabase Cloud / PostgreSQL)]
    S --> AU[Supabase Auth]
    M --> DR[Adaptador Google Drive API]
    DR --> F[Comprobantes privados]
    M --> Q[Cola de comunicaciones y auditoría]
    DB --> RT[Realtime: cambios autorizados]
    RT --> A
    CR[Supabase Cron] --> Q
    Q --> R[Resend / correo automático]
    Q --> W[Preparar WhatsApp / wa.me]
    W --> U[Personal revisa y envía manualmente]
```

### Capas y estructura recomendada (objetivo final, aún no confirmada como implementada)

```text
icic-intelligence/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── cursos/
│   │   │   ├── solicitudes/
│   │   │   └── mi-inscripcion/[token]/
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   └── (protected)/
│   │   │       ├── dashboard/
│   │   │       ├── clientes/
│   │   │       ├── demanda/
│   │   │       ├── planeacion/
│   │   │       ├── calendario/
│   │   │       ├── inscripciones/
│   │   │       ├── pagos/
│   │   │       └── comunicaciones/
│   │   └── api/
│   ├── modules/
│   │   ├── auth/
│   │   ├── clients/
│   │   ├── courses/
│   │   ├── demand/
│   │   ├── planning/
│   │   ├── enrollments/
│   │   ├── payments/
│   │   ├── attendance/
│   │   └── communications/
│   ├── components/ui/
│   ├── lib/supabase/{client,server,admin}.ts
│   └── types/
├── supabase/migrations/20261209000100_initial_schema.sql
├── docs/
├── tests/
├── .env.example
└── package.json
```

La carpeta `(protected)` representa la arquitectura final: no implica protección real y puede incorporarse al implementar autenticación. Para el prototipo se puede usar un layout de administración local con controles del lado servidor. Los grupos entre paréntesis de App Router no forman parte de la URL. En desarrollo se usa `localhost:3000/cursos` y `localhost:3000/admin/dashboard`; en producción, resolver subdominios permitidos, DNS y TLS. Dentro de cada módulo separar componentes, schemas Zod, servicios, repositorios, tipos y actions según necesidad. No colocar lógica de negocio compleja directamente en `page.tsx`. Adaptadores de Drive, correo y WhatsApp aislados mediante interfaces; evitar abstracciones innecesarias.

## 4. Flujos principales

### 4.1 Captación, oferta y demanda

```mermaid
flowchart TD
    A[Solicitud web o registro manual] --> B[Identificar persona y curso / tema]
    B --> C{Existe edición adecuada}
    C -->|Sí y acepta| D[Preinscripción]
    C -->|No, llena o rechazada| E[Interés activo y preferencias]
    E --> F[Ranking de demanda pendiente]
    F --> G[Planeador mensual: 5 institucionales + 5 demanda]
    G --> H[Validar viabilidad, instructor, sesiones, cupo y precio]
    H --> I[Aprobación humana]
    I --> J[Publicar edición]
    J --> K[Contactar interesados]
    K --> C
```

Una persona puede ser participante, cliente, representante o instructor. Distinguir individual, empresa afiliada y no afiliada; una empresa puede solicitar cupos en cursos abiertos o capacitación cerrada. Las solicitudes cerradas se gestionan aparte. Evitar duplicados: normalizar teléfono/correo, mantener historial de consultas y no fusionar automáticamente personas distintas que compartan datos. El catálogo permanente no se duplica al crear una nueva edición.

Demanda: contar personas únicas por curso/periodo, con grupos excluyentes (confirmados > preinscritos > solo interesados). Distinguir solicitudes, empresas, lugares potenciales y demanda aún no atendida. No sumar dos veces cupos empresariales ya vinculados a participantes. Mantener histórico sin recomendar automáticamente un curso solo porque ya tuvo muchas inscripciones. Ranking y ventana de análisis configurables; validar costos, horarios, recursos y preferencias.

### 4.2 Preinscripción, pago y confirmación

```mermaid
flowchart TD
    A[Cliente envía preinscripción] --> B[Validar datos, edición, cupo y duplicados]
    B --> C[Transacción: orden, inscripción, folio y comunicación pendiente]
    C --> D[Bandeja administrativa de preinscripciones]
    C --> E[Correo: folio, instrucciones y enlace seguro]
    E --> F[Cliente o personal aporta comprobante / autorización]
    F --> G[Guardar archivo privado en Drive y referencia en PostgreSQL]
    G --> H[Administración revisa]
    H -->|Pendiente o rechazado| I[Observaciones y corrección]
    H -->|Validado, importe cubierto o autorización y cupo| J[Inscripción confirmada]
    J --> K[Lista oficial + correo y WhatsApp preparado]
    K --> L[Cliente confirma o declina asistencia]
    L --> M[Panel actualiza participantes]
    M --> N[Registrar asistencia efectiva por sesión]
```

**Estados independientes:** pago `pendiente`, `por_validar`, `validado`, `rechazado`; inscripción `preinscrita`, `lista_espera`, `confirmada`, `cancelada`; asistencia previa `no_habilitada`, `por_confirmar`, `confirmada`, `no_asistira`. Asistencia por sesión `presente`, `ausente`, `justificado`. Una negativa de asistencia no cancela automáticamente ni genera devolución. El pago no confirma automáticamente si faltan cupos o requisitos. Registrar respuesta por portal o manualmente con canal, fecha y responsable.

**Órdenes grupales (propuesta del modelo v0.3):** una orden agrupa varios inscritos de la misma edición y un pagador. Cada participante conserva folio y precio congelado. Un pago empresarial cubre la orden sin multiplicar ingresos por participante. FECAP se registra como cobertura autorizada, no como ingreso de efectivo. La asignación de pagos parciales sigue pendiente.

### 4.3 Documentos privados y comunicaciones

Google Drive: carpeta institucional → año → mes → curso/edición → folio y nombre del participante (o carpeta de orden grupal si aplica). Puede vincularse un archivo existente o cargarse desde el portal por el backend. Validar MIME/tamaño, autorización y permisos; registrar referencia solo tras carga exitosa; preservar versiones/evidencias; reconciliar errores y archivos huérfanos. La carpeta real y el método de autenticación aún no están confirmados. Una carpeta compartida ordinaria no equivale a una unidad compartida de Workspace; evaluar OAuth institucional o cuenta de servicio con unidad compartida. No publicar enlaces privados ni habilitar acceso para cualquiera con el enlace.

Correo: procesar eventos de preinscripción, comprobante recibido, revisión, confirmación, recordatorios y seguimiento; cola, deduplicación, reintentos y auditoría. Las fallas de correo no revierten inscripciones válidas. Recordatorios configurables (24/48 h como propuesta).

WhatsApp: tomar teléfono internacional normalizado del registro, validar consentimiento y preparar plantilla. Generar `https://wa.me/<numero_sin_signo_ni_espacios>?text=<mensaje_codificado>`; usar codificación URL del texto, permitir copiar; el operador verifica destinatario y envía manualmente. Estados: `preparado`, `envio_declarado`, `cancelado`; no inferir envío, entrega o lectura por abrir el enlace. Evitar incluir datos sensibles o tokens en logs.

## 5. Seguridad y consistencia — requisitos de implementación

Estos requisitos siguen vigentes como objetivo final; el acceso temporal del prototipo se limita a la sección 6.5. No considerar la autorización implementada.

- Roles iniciales del esquema: `admin`, `capacitacion`, `asistente`, `contabilidad`, `gerencia`; matriz de permisos final pendiente de aprobación. `staff_profiles.id` referencia `auth.users.id`. Verificar usuario activo, rol y autorización en cada operación, incluso si hay middleware/proxy o layout protegido.
- Las 27 tablas del SQL inicial tienen RLS habilitado y permisos directos revocados para `anon` y `authenticated`. No quitar RLS para resolver errores. Diseñar políticas de mínimo privilegio o servicios/RPC controlados. El cliente privilegiado se limita al servidor y exige autorización explícita; nunca confiar en estado, precio, importe o permisos enviados por navegador.
- Enlaces de seguimiento: token aleatorio, hash en DB, caducidad, revocación, control de alcance por inscripción; no usar folio como credencial. No almacenar token claro en logs ni URLs persistidas de comunicaciones. Limitar intentos y proteger formularios públicos contra abuso.
- Confirmación de inscripción transaccional: bloquear edición y orden, recalcular cobertura y cupos, actualizar inscripción, auditoría y evento de comunicación atómicamente; todos los caminos de confirmación comparten la operación. Probar concurrencia. Validar conflictos de instructor/aula antes de publicar.
- Usar HTTPS, secretos solo servidor, datos ficticios en DEV, auditoría sin datos innecesarios, respaldo y restauración probados antes de producción.

## 6. Entornos y punto actual

**Supabase Cloud es el entorno principal de desarrollo.** Docker y Supabase local son opcionales. Desde casa y CMIC se trabajará con el mismo repositorio y base remota DEV; separar producción en otro proyecto y staging si se necesita. No usar datos reales en DEV.

### 6.1 Estado comprobado y declarado

| Elemento | Estado y evidencia |
|---|---|
| Next.js | Proyecto existente `ICIC-INTELLIGENCE`; build de Jenkins exitoso. |
| GitHub | Repositorio `https://github.com/xDarkFazeZ/ICIC_INTELLIGENCE_DEV.git`, rama `main`, clonación confirmada. |
| Supabase Cloud | Usuario declaró configuración concluida. SDK y CLI presentes en el repositorio. No se ha consultado la base remota para verificar migraciones o 27 tablas. |
| Jenkins | LTS 2.580.3, local Windows, tarea `develop`. Captura del build #4 con todas las etapas verdes y mensaje `ICIC Intelligence: Build exitoso`. |
| Git y npm | Git 2.51.2.windows.1, Node v24.11.0, npm 11.6.1 observados en consola. |
| ESLint | `^9.39.5` confirmado en el `package.json` remoto tras corregir las advertencias. |
| Frontend administrativo y módulos | Pendientes; no hay evidencia de implementación funcional todavía. |
| Auth, roles, Drive, Resend y CD | Pendientes. |

Ruta de trabajo observada: `C:\Users\CMIC 7\Desktop\SISTEMAS\ICIC-INTELLIGENCE`. Jenkins usa una copia independiente: `C:\Users\CMIC 7\.jenkins\workspace\develop`. No editar el workspace de Jenkins como si fuera el repositorio de desarrollo.

### 6.2 Verificación mínima de Supabase (solo cuando haga falta)

No volver a inicializar ni aplicar a ciegas la migración. El usuario ya declaró concluido Supabase. Comprobar el proyecto DEV vinculado y el historial de migraciones mediante `npx supabase migration list` (consultar `--help` según versión si es necesario). En SQL Editor del proyecto DEV, si hace falta confirmar las tablas:

```sql
select table_name from information_schema.tables
where table_schema='public' and table_type='BASE TABLE'
order by table_name;
select count(*) as total_tablas from information_schema.tables
where table_schema='public' and table_type='BASE TABLE';
```

Esperado: 27 tablas del modelo original, si no se añadieron otras. Si existe discrepancia, revisar historial y migración versionada; no borrar tablas ni volver a ejecutar el SQL original automáticamente. `supabase db push --dry-run` lista migraciones pendientes, no prueba completamente el SQL. No ejecutar `db reset` ni `supabase start` como parte del flujo Cloud.

### Variables de entorno (ejemplo, no credenciales)

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# Solo servidor; usar el tipo de clave apropiado para el proyecto:
SUPABASE_SECRET_KEY=
PUBLIC_APP_URL=http://localhost:3000
ADMIN_APP_URL=http://localhost:3000/admin
EMAIL_ENABLED=false
RESEND_API_KEY=
EMAIL_FROM=
DRIVE_ENABLED=false
GOOGLE_DRIVE_ROOT_FOLDER_ID=
```

Configurar valores reales únicamente en `.env.local` privado (o credenciales de Jenkins para CI cuando sea necesario). La clave publicable no otorga privilegios administrativos; la secreta sí puede omitir RLS. No poner la secreta con prefijo `NEXT_PUBLIC_`. El `.gitignore` remoto observado excluye `.env*`, incluido `.env.example`; si se decide versionar el ejemplo, añadir excepción `!.env.example` y comprobar que no contenga secretos. No se ha hecho este cambio. Mantener Drive y Resend desactivados hasta que se prueben y autoricen.

### 6.3 Jenkins local: estado, configuración y pipeline

El usuario eligió Jenkins local para aprender CI/CD mientras desarrolla. No requiere servidor adicional ni Docker. Se propuso ejecutarlo mediante WAR con Java 21 (Java 8 original era incompatible); la instalación de Jenkins funciona, pero la versión efectiva de Java y la ubicación del WAR no se verificaron después. Ejemplo de arranque **si se instaló según la ruta propuesta**:

```powershell
cd C:\Jenkins
java -jar jenkins.war --httpPort=8080 --httpListenAddress=127.0.0.1
```

Si se usó otro método de instalación, mantener el que ya funciona. La configuración del job `develop` recupera `Jenkinsfile` desde GitHub, rama `*/main`, mediante Pipeline script from SCM. La ruta es sensible al nombre en el repositorio: `Jenkinsfile` con mayúscula inicial (confirmado en GitHub). El repositorio era público, por lo que no requería credenciales. Si se cambia a privado, configurar credencial de lectura de GitHub en Jenkins, nunca en código. El usuario inició builds manualmente; se recomendó Poll SCM `H/5 * * * *`, pero no está confirmado que lo haya habilitado. GitHub no puede enviar un webhook directamente a localhost.

**Jenkinsfile confirmado en GitHub antes del build #4:** [ver archivo](https://github.com/xDarkFazeZ/ICIC_INTELLIGENCE_DEV/blob/main/Jenkinsfile). No sustituirlo si hay cambios posteriores sin revisarlos.

```groovy
pipeline {
    agent any
    options {
        timestamps()
        disableConcurrentBuilds()
    }
    environment {
        NEXT_TELEMETRY_DISABLED = '1'
    }
    stages {
        stage('Verify Environment') {
            steps {
                bat 'node -v'
                bat 'npm -v'
            }
        }
        stage('Install Dependencies') {
            steps { bat 'npm ci' }
        }
        stage('Generate Next.js Types') {
            steps { bat 'npx next typegen' }
        }
        stage('Lint') {
            steps { bat 'npm run lint' }
        }
        stage('Type Check') {
            steps { bat 'npx tsc --noEmit' }
        }
        stage('Build') {
            steps { bat 'npm run build' }
        }
    }
    post {
        success { echo 'ICIC Intelligence: Build exitoso' }
        failure { echo 'ICIC Intelligence: Error en el pipeline' }
    }
}
```

**Historial de solución de problemas:**

- Build #1: checkout, Node/npm, `npm ci` y lint exitosos. TypeScript falló con `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'`. Se añadió `npx next typegen` antes de lint/typecheck para generar tipos de Next.js desde un checkout limpio. No hizo falta reemplazar `LayoutProps`.
- ESLint 10 tenía advertencias de peer dependencies de `eslint-plugin-import`, `eslint-plugin-jsx-a11y` y `eslint-plugin-react`. Se cambió a ESLint 9 con `npm install -D eslint@9` y se actualizaron `package.json` y `package-lock.json`.
- Git rechazó el push por cambios remotos (`fetch first`); el rebase se bloqueó por `jenkinsfile` modificado sin stage. Se propuso copia de respaldo, `git stash`, `git pull --rebase origin main`, recuperar cambios y subirlos, sin `push --force`. No se observó la salida de cada comando, pero se confirmó posteriormente el archivo remoto actualizado y ESLint 9. No repetir la recuperación salvo necesidad; revisar `git status` y `git stash list` antes de tocar posibles stashes antiguos.
- Build #3 tardó más de 11 minutos en `npm ci` y la vista no mostraba la nueva etapa. Se sugirió revisar actividad de npm y relanzar si no había actividad. Build #4 pasó todas las etapas. La captura muestra 11 min de instalación; otros indicadores de tiempo son inconsistentes, por lo que no se confirma la duración total. Optimizar npm después, no es un bloqueo actual. Timeouts y `npm ci --loglevel=verbose` fueron sugerencias, no cambios confirmados.
- Build #4: checkout, verificación, dependencias, generación de tipos, lint, TypeScript, build y post actions en verde. Esto demuestra CI operativa y compilación, **no** demuestra pruebas funcionales, conexión a Supabase, seguridad o despliegue.

### 6.4 Flujo cotidiano de trabajo

```mermaid
flowchart LR
    V[VS Code / Next.js local] --> G[Commit y push a GitHub]
    G --> J[Jenkins local / build manual o Poll SCM]
    J --> I[npm ci / typegen / lint / tsc / build]
    I --> R{Resultado}
    R -->|SUCCESS| S[Continuar desarrollo]
    R -->|FAILURE| V
    V --> D[(Supabase Cloud DEV)]
```

Jenkins no es necesario para editar, ejecutar Next.js ni hacer commits o push. Solo debe estar activo para ejecutar builds o detectar cambios automáticamente. Si se apaga, los cambios siguen en GitHub y podrá procesar la última versión al volver a iniciar. No cerrar mientras haya un build que se quiera terminar. Jenkins no tiene acceso automático al `.env.local`; si las compilaciones futuras necesitan variables, usar Jenkins Credentials y valores DEV mínimos, no secretos de producción. No ejecutar migraciones ni despliegues desde este pipeline por ahora. El job actual no impide hacer push a `main`. Una futura estrategia de ramas `develop` y `feature/*`, PR y protección de ramas está propuesta, no implementada.

### 6.5 Prototipo funcional sin login: decisión y límites

**Decisión del usuario (2026-12-09):** aplazar autenticación/autorización para demostrar los módulos y flujos. No se eliminan las tablas de roles, RLS, restricciones ni las reglas de negocio de seguridad final. No publicar el prototipo administrativo en internet, ni en red local abierta, ni en producción. Trabajar con datos ficticios en proyecto DEV aislado.

- En Windows, para ejecutar el prototipo únicamente en loopback, usar `npm run dev -- --hostname 127.0.0.1` (si el script sigue siendo `next dev`). No exponerlo mediante túneles, proxies públicos o puertos abiertos. La restricción local es una barrera temporal, no autenticación.
- RLS inicial deniega acceso directo a `anon` y `authenticated`; conservarlo. Para primeras pantallas, usar fixtures de prueba cuando sea conveniente. Para persistencia, servicios o acciones exclusivamente servidor, con validación Zod y acceso de mínimo privilegio posible; si se usa cliente privilegiado de Supabase de forma temporal, solo DEV/local, con guardia servidor que falle cerrado fuera del modo prototipo. Nunca enviar su clave al navegador ni usarla como solución permanente de autorización. No desactivar RLS.
- Diseño recomendado: separar repositorios, servicios, validaciones y UI; centralizar el contexto de actor para sustituirlo por sesiones reales después. Algunos campos `staff_id`/`recorded_by` tienen FK a `staff_profiles`, que depende de `auth.users`. Cuando se llegue a esas operaciones, usar un actor DEV creado legítimamente para pruebas o simular el flujo hasta resolverlo; no inventar UUID que incumpla FK ni alterar restricciones para saltarlas. No se ha creado ese actor todavía.
- Antes de usar información institucional real o exponer cualquier módulo, implementar autenticación, autorización de cada operación, RLS/políticas revisadas, protección de formularios públicos, auditoría y revisión de seguridad. Drive y correo reales permanecerán desactivados; usar adaptadores ficticios si se necesita demostrar el flujo. No enviar mensajes a clientes reales durante pruebas.

### 6.6 Roadmap vigente (orden propuesto aceptado como prioridad general)

| Fase | Entregable | Estado |
|---|---|---|
| 0. Infraestructura y planeación | Requerimientos, 37 RN, Figma, ER/SQL, Next.js, Supabase Cloud, GitHub, Jenkins | Base inicial completada; verificar BD remota al conectar |
| 1. Fundamentos del frontend | Layout administrativo, sidebar, navbar, navegación, UI reutilizable, conexión DEV controlada | Siguiente |
| 2. Catálogos | CRUD de cursos, instructores, empresas, participantes y espacios | Pendiente |
| 3. Demanda y planeación | CRM, registro de interés, ranking sin duplicidad, programación mensual | Pendiente |
| 4. Portal público | Catálogo, detalles, interés, preinscripción | Pendiente; demo local |
| 5. Inscripciones | Pagos, comprobantes de prueba, confirmaciones, asistencia | Pendiente |
| 6. Comunicaciones | Adaptadores de Drive/Resend y WhatsApp asistido; integrar servicios reales solo con seguridad y autorización | Pendiente |
| 7. Dashboard | Indicadores de demanda, ingresos, ocupación y seguimiento | Pendiente |
| 8. Seguridad | Auth, sesiones, roles, permisos, políticas y auditoría | Aplazada; obligatoria antes de exposición |
| 9. Validación y despliegue | Vitest, Playwright, pruebas integrales y seguridad, CD | Pendiente; añadir pruebas durante desarrollo cuando convenga |

### 6.7 Punto exacto para continuar en el siguiente chat

1. Revisar `src/`, `package.json`, `tsconfig.json` y `next.config.ts` del repositorio actual. No crear un proyecto Next.js nuevo. Confirmar `git status` y versión de los archivos antes de modificar.
2. Usar las pantallas de Figma (en especial 03 Dashboard) como referencia; definir layout administrativo con sidebar, header, área de contenido y rutas. No confundir las cifras ficticias del mockup con datos reales.
3. Confirmar si shadcn/ui y Lucide están instalados; añadir solo lo que falte. Elegir componentes de navegación, tablas, formularios y estados vacíos/errores. No implementar login todavía.
4. Crear primera ruta administrativa local y luego un corte vertical de catálogo de cursos: listar, crear y editar registros DEV de prueba con validaciones, persistencia y feedback. Revisar el esquema real de `courses` antes de escribir consultas. Mantener el límite local de la sección 6.5.
5. Ejecutar `npm run lint`, `npx next typegen`, `npx tsc --noEmit`, `npm run build`; registrar commit y push, comprobar Jenkins. Si un cambio necesita variables de entorno, configurarlas de manera segura para CI.
6. Documentar archivos tocados, comportamiento demostrado, pendientes y nuevo hito. No adelantar los demás módulos hasta contar con una base de interfaz y persistencia comprobada.

## 7. Figma y artefactos existentes

Archivo editable: [ICIC Intelligence — Prototipos de interfaces](https://www.figma.com/design/2O11V11AQOCiUPs8HV3zeM). Estilo Inter, rojo institucional `#B52632`, navegación `#192838`, fondo `#F3F5F8`, azul `#325F91`, verde `#16734F`. Datos ficticios. No son interfaces programadas; falta revisión visual detallada y prototipado de navegación.

| Pantalla | Node ID |
|---|---|
| 01 Catálogo público | 2-199 |
| 02 Detalle e inscripción | 2-290 |
| 03 Dashboard | 2-348 |
| 04 Oferta y demanda | 2-450 |
| 05 Planeación mensual | 2-573 |
| 06 CRM | 2-674 |
| 07 Pagos e inscripciones | 2-755 |
| 08 Solicitud de interés | 2-857 |
| 09 Preinscripciones | 8-260 |
| 10 Mi inscripción | 8-364 |
| 11 Revisión Drive | 8-404 |
| 12 Participantes y asistencia | 8-496 |
| 13 WhatsApp asistido | 8-611 |
| 14 Centro de comunicaciones | 8-700 |

Referencias de archivos originales (si están disponibles): `Documento_Tecnico_Sistema_ICIC_v0.2.docx`, `ICIC_Base_Desarrollo_v0.3.zip`, `docs/modelo-er.md`, `supabase/migrations/20261209000100_initial_schema.sql`. El archivo presente incluye las reglas originales, modelo y SQL para que se pueda recuperar contexto incluso si no se adjuntan los otros archivos.

## 8. Decisiones pendientes de validar

Permisos exactos y aprobación institucional; criterios de afiliación, tarifas, IVA y FECAP; reserva y expiración de cupos; pagos parciales, cancelaciones, reembolsos y reprogramación; agregación de demanda y vigencia de intereses; privacidad y retención de datos, vigencia de tokens; límites y autenticación de Drive; verificación de dominio y cuotas Resend; horarios de recordatorio; hosting y backups de producción. No presentar estos puntos como implementados o aprobados.

## 9. Catálogo de reglas de negocio (RN-01 a RN-37)

Transcripción del documento técnico v0.2. Las decisiones posteriores de Supabase Cloud no alteran estas reglas.

### RN-01 — Clasificación de clientes

Distinguir persona individual, empresa afiliada y empresa no afiliada. Individual: nombre, celular, correo, profesión y condición laboral (independiente o empleado); empresa si aplica. Afiliada: nombre de empresa como dato empresarial inicial. No afiliada: nombre, ubicación, contacto y teléfono. Para inscripciones empresariales se recabarán además los datos necesarios de los participantes y del contacto responsable.

### RN-02 — Solicitudes empresariales

Registrar tema, nivel, cantidad de participantes, duración, instalaciones, documentación requerida y horario preferido. Diferenciar solicitudes de lugares en cursos abiertos y capacitación cerrada; esta última se gestiona como solicitud específica y no se publica automáticamente.

### RN-03 — Verificación de oferta disponible

Al registrar una solicitud, consultar ediciones activas. Si existe una que el cliente acepta, iniciar preinscripción. Si no existe, no le conviene o está llena, conservar su interés para futuras ediciones; registrar preferencias y motivo cuando se conozca.

### RN-04 — Entidades independientes

El curso pertenece al catálogo permanente; la edición es una programación con fechas y condiciones; el interés es una manifestación de demanda. Una edición nueva no implica duplicar el curso. Una preinscripción siempre referencia una edición concreta.

### RN-05 — Registro multicanal y deduplicación

Capturar solicitudes desde portal, WhatsApp, teléfono o presencialmente. Registrar canal y fecha; identificar coincidencias por datos de contacto normalizados y curso. Una consulta repetida actualiza el historial y no incrementa artificialmente las personas únicas interesadas. Los casos dudosos se revisan antes de fusionar.

### RN-06 — Seguimiento del prospecto

Mantener estados de interés registrado, en espera de oferta, oferta enviada, inscripción pendiente, confirmado y cerrado sin concretar. Registrar contactos, cambios de estado y responsable; no eliminar un interés por falta de respuesta. Conservar historial de cursos anteriores.

### RN-07 — Métricas de demanda

Distinguir solicitudes, personas únicas, empresas y lugares potenciales. Contar interesados, preinscritos y confirmados como grupos excluyentes por curso y periodo; separar demanda histórica de demanda aún no atendida. Las solicitudes cerradas se analizan aparte.

### RN-08 — Meta mensual de oferta y demanda

La meta inicial es diez cursos por mes: cinco de iniciativa institucional y cinco seleccionados por demanda registrada. La distribución y total serán configurables por personal autorizado según capacidad, viabilidad y prioridades. Cada edición conservará su origen de planeación.

### RN-09 — Selección de cursos por demanda

El sistema ordenará los candidatos según lugares potenciales y personas interesadas en un periodo definido. El personal revisará preferencias, capacidad, disponibilidad del instructor, costos y demanda vigente. La selección final será humana; la recomendación no publica ni confirma un curso por sí sola.

### RN-10 — Programación de ediciones

Cada edición debe tener curso, instructor, fechas, horario, modalidad, ubicación o acceso virtual, temario, precios aplicables, cupo máximo y mínimo requerido. Validar fechas, cupos y disponibilidad de recursos antes de publicar. Evitar conflictos de instructor o aula cuando corresponda.

### RN-11 — Aprobación y publicación

La planeación empieza como borrador. Solo ediciones autorizadas y con información completa se muestran como disponibles para inscripción en el portal. Los cursos sin edición abierta pueden mostrarse con opción de registrar interés. Los permisos exactos de aprobación se validarán con gerencia.

### RN-12 — Viabilidad, cancelación y reprogramación

Estimar ingresos y costos antes de apertura; diferenciar demanda de pagos confirmados. Si no se alcanza el mínimo o existe un impedimento operativo, el personal autorizado podrá cancelar o reprogramar, informar a los inscritos y conservar los registros. Las condiciones de reembolso o traslado se definirán institucionalmente.

### RN-13 — Preinscripción desde el portal

Al seleccionar una edición publicada, validar datos, cupo y duplicados. Crear preinscripción con folio único en PostgreSQL y mostrarla en Inscripciones → Preinscripciones. No confirma un lugar definitivo.

### RN-14 — Métodos de pago

Permitir transferencia, efectivo y FECAP cuando corresponda. Registrar importe, método y evidencia o autorización. Vincular comprobantes privados de Google Drive. Elegibilidad, tarifas e impuestos se validarán con el área responsable.

### RN-15 — Validación y confirmación

Capacitación o contabilidad, según permisos, revisará los pagos o autorizaciones. Solo tras validar los requisitos y verificar el cupo se confirmará la inscripción y se agregará a la lista oficial. Registrar quién validó, cuándo y el resultado; permitir correcciones auditadas.

### RN-16 — Control de cupos

No confirmar participantes por encima del cupo máximo. Si no hay lugares, ofrecer lista de espera. Las preinscripciones pendientes deberán distinguirse de los lugares confirmados; definir si reservan temporalmente cupo y por cuánto tiempo. La confirmación deberá ser transaccional para evitar sobreventa.

### RN-17 — Notificaciones y consentimiento

Enviar correos automáticos de registro, programación, pagos y recordatorios. Generar mensajes de WhatsApp para envío manual al número registrado, respetando consentimiento y preferencias. Registrar intentos y evitar duplicidades; una falla no revierte una inscripción válida.

### RN-18 — Acceso, privacidad y trazabilidad

El portal público no tendrá acceso administrativo visible. El panel requerirá autenticación, roles y validación del servidor. Proteger los datos y comprobantes privados en Drive, limitar el acceso y auditar cambios.

### RN-19 — Folio único

Generar un folio único por inscripción y mostrarlo al cliente y al personal. Asociar el folio al expediente, edición y participante.

### RN-20 — Preinscripción pendiente

La preinscripción es una solicitud, no una confirmación. Se mostrará en la bandeja administrativa, con método de pago y estado.

### RN-21 — Demanda sin duplicados

Contabilizar una vez a cada persona por curso y periodo; distinguir solo interesados, preinscritos y confirmados. Excluir demanda atendida del ranking pendiente, sin perder el historial.

### RN-22 — Consulta segura de inscripción

Enviar por correo un enlace individual con token aleatorio, revocable y de vigencia definida. Permitir consultar el estado, aportar evidencia y responder sobre asistencia; no exponer datos mediante el folio solo.

### RN-23 — Auditoría de pagos

Conservar quién revisó, cuándo, importe, resultado y observaciones. Un rechazo requerirá motivo y permitirá aportar evidencia corregida.

### RN-24 — Confirmación por validación

Confirmar la inscripción solo con pago completo o autorización aplicable y cupo disponible; efectuar el cambio de forma transaccional y notificar al participante.

### RN-25 — Estados independientes

Mantener estado del pago (pendiente, por validar, validado, rechazado), inscripción (preinscrita, confirmada, cancelada, lista de espera) y asistencia (no habilitada, por confirmar, confirmada, no asistirá).

### RN-26 — Confirmación del cliente

Una vez confirmada la inscripción, habilitar Sí asistiré / No podré asistir desde Mi inscripción. La respuesta actualiza el listado administrativo sin cancelar automáticamente el pago.

### RN-27 — Confirmación manual

Permitir que personal autorizado registre una respuesta recibida por WhatsApp o teléfono, con fecha, canal y responsable.

### RN-28 — Historial de comunicaciones

Registrar notificaciones de correo, intentos, fallas y reintentos. Para WhatsApp distinguir mensaje preparado de envío declarado por el usuario; no afirmar entrega o lectura.

### RN-29 — Sin hojas de cálculo

Toda gestión, listas oficiales y reportes se consultarán en la aplicación. No utilizar Excel ni Google Sheets como repositorio, intermediario o requisito operativo.

### RN-30 — Asistencia efectiva

Registrar asistencia real durante cada sesión o curso, separada de la respuesta previa del cliente.

### RN-31 — Cupo e integridad

Validar cupo al confirmar; mantener lista de espera y definir vigencia de preinscripciones. No confirmar por encima del máximo.

### RN-32 — Comprobantes en Drive

Guardar archivos exclusivamente en carpeta institucional de Drive. El backend podrá cargar directamente mediante API autorizada; admitir también vinculación manual de archivos existentes.

### RN-33 — Referencias de archivos

Conservar ID de Drive, carpeta, nombre, tamaño, fecha y relación con el pago. Admitir múltiples evidencias sin sustituir el historial. No guardar binarios en PostgreSQL o Supabase Storage.

### RN-34 — Privacidad de comprobantes

Usar permisos institucionales restringidos; no compartir con cualquiera que tenga el enlace. Validar tipo, tamaño, autorización y acceso a cada archivo. No mostrar enlaces privados al cliente.

### RN-35 — Correo automático

Enviar por Resend los avisos de preinscripción, instrucciones, revisión de pago, confirmación y recordatorios. Configurar dominio, límites y preferencias; registrar resultados.

### RN-36 — WhatsApp semiautomático

Generar mensaje personalizado a partir del folio, curso, estado y teléfono registrado normalizado a formato internacional. Permitir copiar texto o abrir WhatsApp Click to Chat con destinatario y mensaje precargados. El personal revisa y pulsa Enviar; no se integra Twilio ni Meta Cloud API en el MVP.

### RN-37 — Errores y reintentos

Registrar fallas de carga y correo. No marcar comprobante recibido antes de guardar el archivo y su referencia. Permitir reintento idempotente y reconciliar archivos huérfanos; no duplicar registros ni avisos.

## 10. Modelo entidad-relación v0.3

Base: Documento técnico v0.2, RN-01 a RN-37. Diseño nuevo sujeto a validación institucional. No contiene información de participantes reales.

### 1. Catálogo, clientes y demanda
```mermaid
erDiagram
    PEOPLE ||--o{ COMPANY_CONTACTS : representa
    COMPANIES ||--o{ COMPANY_CONTACTS : tiene
    PEOPLE ||--o{ CONTACT_CONSENTS : otorga
    PEOPLE ||--o{ INTERESTS : registra
    COMPANIES o|--o{ INTERESTS : solicita
    COURSES o|--o{ INTERESTS : refiere
    INTERESTS ||--o{ INTEREST_EVENTS : conserva
    INTERESTS ||--o{ INTEREST_OFFERS : recibe
    COURSE_EDITIONS ||--o{ INTEREST_OFFERS : ofrece
```
Una persona puede ser cliente, participante, representante o instructor. No se declara único el teléfono/correo porque varias personas pueden compartirlos. Deduplicación asistida y normalización en servicios; no fusionar automáticamente. Un interés empresarial distingue cupos abiertos y capacitación cerrada. Los temas fuera de catálogo pueden carecer de course_id.

### 2. Planeación y oferta
```mermaid
erDiagram
    COURSES ||--o{ COURSE_EDITIONS : programa
    MONTHLY_PLANS o|--o{ COURSE_EDITIONS : contiene
    PEOPLE ||--o| INSTRUCTORS : perfil
    INSTRUCTORS o|--o{ COURSE_EDITIONS : imparte
    COMPANIES o|--o{ COURSE_EDITIONS : solicita
    COURSE_EDITIONS ||--o{ EDITION_SESSIONS : agenda
    ROOMS o|--o{ EDITION_SESSIONS : ocupa
    COURSE_EDITIONS ||--o{ EDITION_PRICES : define
```
Plan: meta configurable 5 institucionales + 5 por demanda. Las ediciones pueden existir en borrador sin datos completos. Para publicar se deben validar instructor, sesiones, fechas, temario, precios, modalidad, ubicación y cupos. Los conflictos horarios requieren validación transaccional en servicio/RPC; no están implementados todavía. Las sesiones usan timestamptz; interfaz America/Mexico_City.

### 3. Inscripciones y pagos
```mermaid
erDiagram
    COURSE_EDITIONS ||--o{ REGISTRATION_ORDERS : recibe
    PEOPLE ||--o{ REGISTRATION_ORDERS : contacto
    COMPANIES o|--o{ REGISTRATION_ORDERS : paga
    REGISTRATION_ORDERS ||--o{ ENROLLMENTS : agrupa
    PEOPLE ||--o{ ENROLLMENTS : participa
    COURSE_EDITIONS ||--o{ ENROLLMENTS : incluye
    INTERESTS o|--o{ ENROLLMENTS : origina
    EDITION_PRICES o|--o{ ENROLLMENTS : cotiza
    REGISTRATION_ORDERS ||--o{ PAYMENTS : financia
    PAYMENTS ||--o{ PAYMENT_RECEIPTS : documenta
    PAYMENTS ||--o{ PAYMENT_REVIEWS : revisa
    PAYMENTS ||--o{ UPLOAD_JOBS : procesa
    ENROLLMENTS ||--o{ TRACKING_TOKENS : protege
```
Decisión propuesta: una orden representa al pagador y agrupa personas de la misma edición; cada inscripción tiene folio propio y precio congelado (importe total MXN, impuestos incluidos cuando correspondan). Los pagos se contabilizan una sola vez por orden. Si la empresa paga parcialmente y desea confirmar solo algunos lugares, se necesita definir reglas de asignación; no se confirma automáticamente en este esquema inicial. FECAP se considera cobertura autorizada, no ingreso de efectivo; reportes separarán esos conceptos. La evidencia en Drive es privada; solo ID y metadatos en PostgreSQL. El enlace del cliente guarda hash del token, nunca el token en claro. El contacto de la orden no adquiere acceso indiscriminado a datos de otros participantes.

### 4. Asistencia, comunicación y auditoría
```mermaid
erDiagram
    ENROLLMENTS ||--o{ ATTENDANCE_RESPONSES : responde
    ENROLLMENTS ||--o{ SESSION_ATTENDANCE : registra
    EDITION_SESSIONS ||--o{ SESSION_ATTENDANCE : mide
    PEOPLE ||--o{ COMMUNICATIONS : recibe
    ENROLLMENTS o|--o{ COMMUNICATIONS : motiva
    INTERESTS o|--o{ COMMUNICATIONS : motiva
    COMMUNICATIONS ||--o{ COMMUNICATION_ATTEMPTS : reintenta
    STAFF_PROFILES o|--o{ AUDIT_EVENTS : ejecuta
    STAFF_PROFILES ||--o{ PAYMENT_REVIEWS : valida
```
Staff_profiles depende de auth.users de Supabase. No se crean cuentas de cliente por defecto. WhatsApp: preparado o envío declarado; no entrega/leído. Resend: cola de correos con deduplicación y reintentos. No guardar tokens de seguimiento en logs ni mensajes persistidos en claro; construir enlaces al enviar con un flujo seguro de emisión/revocación. Asistencia previa no equivale a presencia por sesión.

### 5. Estados y demanda
- Edición: borrador → aprobada → publicada → en curso → finalizada; cancelada/reprogramada por gestión autorizada.
- Inscripción: preinscrita, lista de espera, confirmada, cancelada.
- Pago: pendiente, por validar, validado, rechazado.
- Confirmación previa: no habilitada, por confirmar, confirmada, no asistirá.
- Demanda: por curso y periodo, contar personas distintas con prioridad confirmada > preinscrita > solo interesada. Excluir canceladas de demanda activa; no eliminar historial. No sumar lugares empresariales ya vinculados a personas inscritas: lugares pendientes = solicitados menos lugares ya atendidos/vinculados, según estado y vigencia. Solicitudes cerradas empresariales aparte. Un mismo cliente puede participar en ediciones distintas, pero se cuenta una vez para demanda única del periodo. Definir ventana, criterios de vigencia, tratamiento de lista de espera y agregación de lugares anónimos antes de programar la consulta final.

### 6. Reglas y cobertura del SQL
| Reglas v0.2 | Entidades principales | Implementación pendiente |
|---|---|---|
| RN-01–06 | people, companies, interests, interest_events, interest_offers | validación condicional de formularios, deduplicación, transiciones CRM |
| RN-07–12 | interests, monthly_plans, course_editions, edition_sessions, edition_prices | ranking, viabilidad, aprobación, conflictos horarios y publicación |
| RN-13–16, 19–25, 31 | registration_orders, enrollments, payments, payment_reviews, tracking_tokens | confirmación transaccional, cupos, validación de pago, emisión de token, reserva |
| RN-17–18, 28, 35–37 | staff_profiles, contact_consents, communications, communication_attempts, audit_events, upload_jobs | permisos, cola de correo, envío asistido, reintentos y auditoría automática |
| RN-26–27, 30 | attendance_responses, session_attendance | transición atómica de respuesta, registro manual y de asistencia |
| RN-29, 32–34 | payment_receipts, upload_jobs | API Drive privada, reportes internos, reconciliación |

La migración crea tablas, FK, checks, índices y RLS con acceso cerrado. No es un sistema funcional ni implementa todos los invariantes entre tablas. No publicar hasta completar RPC/servicios, políticas RLS y pruebas de concurrencia, autorización y privacidad. Para confirmar inscripciones, bloquear la fila de edición (SELECT FOR UPDATE) y orden, validar estado, pagos/autorización y capacidad, actualizar los registros y crear eventos de notificación en la misma transacción; todos los caminos de confirmación deben usar la misma operación. La aprobación y corrección del pago deben registrar revisión y actor en transacción. Nunca confiar en estados, importes o permisos enviados por el navegador.

## 11. Apéndice: migración SQL inicial exacta (v0.3)

Archivo original `20261209000100_initial_schema.sql`. Se conserva íntegro como referencia recuperable. No ejecutar automáticamente ni por segunda vez si ya fue aplicado. Versionar los cambios posteriores en nuevas migraciones.

```sql
-- ICIC Intelligence | v0.2 -> modelo inicial v0.3
-- Desarrollo solamente. No contiene datos reales ni credenciales.
-- Acceso cerrado por defecto: implementar servicios y autorización antes de publicar.
begin;

create table public.staff_profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  full_name text not null,
  role text not null check (role in ('admin','capacitacion','asistente','contabilidad','gerencia')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  affiliation text not null check (affiliation in ('afiliada','no_afiliada')),
  location text,
  created_at timestamptz not null default now()
);
create table public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  profession text,
  employment text check (employment in ('independiente','empleado','otro')),
  created_at timestamptz not null default now()
);
-- A contact may represent several companies; shared email/phone are not unique identifiers.
create index people_email_idx on public.people (lower(email));
create index people_phone_idx on public.people (phone_e164);
create table public.company_contacts (
  company_id uuid not null references public.companies(id),
  person_id uuid not null references public.people(id),
  is_primary boolean not null default false,
  primary key (company_id,person_id)
);
create table public.contact_consents (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  channel text not null check(channel in ('email','whatsapp')),
  granted boolean not null,
  source text not null,
  notice_version text not null,
  occurred_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text,
  level text,
  description text,
  syllabus text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.instructors (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null unique references public.people(id),
  specialty text,
  active boolean not null default true
);
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  capacity integer check(capacity > 0),
  active boolean not null default true
);
create table public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  month date not null unique check(extract(day from month)=1),
  institutional_target integer not null default 5 check(institutional_target >= 0),
  demand_target integer not null default 5 check(demand_target >= 0),
  status text not null default 'borrador' check(status in ('borrador','aprobado','publicado','cerrado')),
  created_by uuid references public.staff_profiles(id),
  approved_by uuid references public.staff_profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.course_editions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  plan_id uuid references public.monthly_plans(id),
  instructor_id uuid references public.instructors(id),
  origin text not null check(origin in ('institucional','demanda','empresarial')),
  company_id uuid references public.companies(id),
  visibility text not null default 'publica' check(visibility in ('publica','privada')),
  status text not null default 'borrador' check(status in ('borrador','aprobada','publicada','en_curso','finalizada','cancelada','reprogramada')),
  start_date date,
  end_date date,
  modality text check(modality in ('presencial','virtual','hibrida')),
  location text,
  syllabus text,
  min_participants integer not null default 1 check(min_participants > 0),
  capacity integer not null check(capacity >= min_participants),
  estimated_cost numeric(12,2) check(estimated_cost >= 0),
  published_at timestamptz,
  approved_by uuid references public.staff_profiles(id),
  previous_edition_id uuid references public.course_editions(id),
  created_at timestamptz not null default now(),
  check(end_date is null or start_date is null or end_date >= start_date),
  check(origin <> 'empresarial' or (company_id is not null and visibility='privada'))
);
create index editions_course_idx on public.course_editions(course_id,status);
create table public.edition_sessions (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  room_id uuid references public.rooms(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check(ends_at > starts_at),
  unique(id,edition_id)
);
create table public.edition_prices (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  price_type text not null check(price_type in ('afiliado','publico','estudiante','empresarial','otro')),
  base_amount numeric(12,2) not null check(base_amount >= 0),
  tax_amount numeric(12,2) not null default 0 check(tax_amount >= 0),
  currency char(3) not null default 'MXN' check(currency='MXN'),
  unique(edition_id,price_type),
  unique(id,edition_id)
);
-- One interest can have a known person or a company/contact; topic may be outside catalog.
create table public.interests (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  company_id uuid references public.companies(id),
  course_id uuid references public.courses(id),
  requested_topic text,
  type text not null check(type in ('individual','lugares_empresa','cerrado_empresa')),
  requested_seats integer not null default 1 check(requested_seats > 0),
  preferred_schedule text,
  preferred_level text,
  requested_hours numeric(6,2) check(requested_hours > 0),
  preferred_location text,
  required_documents text,
  status text not null default 'registrado' check(status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente','confirmado','cerrado_sin_concretar')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial','otro')),
  created_at timestamptz not null default now(),
  check(course_id is not null or nullif(btrim(requested_topic),'') is not null),
  check((type='individual' and requested_seats=1) or (type<>'individual' and company_id is not null))
);
create index interests_course_idx on public.interests(course_id,status,created_at);
create table public.interest_events (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests(id),
  staff_id uuid references public.staff_profiles(id),
  event_type text not null,
  channel text,
  notes text,
  occurred_at timestamptz not null default now()
);
create table public.interest_offers (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests(id),
  edition_id uuid not null references public.course_editions(id),
  status text not null default 'enviada' check(status in ('enviada','aceptada','rechazada','sin_respuesta')),
  notes text,
  offered_at timestamptz not null default now(),
  unique(interest_id,edition_id)
);
-- Order groups a single payer and several participants for one edition.
create table public.registration_orders (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  contact_id uuid not null references public.people(id),
  company_id uuid references public.companies(id),
  requested_method text check(requested_method in ('transferencia','efectivo','fecap')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial','otro')),
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  unique(id,edition_id)
);
create sequence public.enrollment_folio_seq;
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique default ('ICIC-' || to_char(now() at time zone 'America/Mexico_City','YYYY') || '-' || lpad(nextval('public.enrollment_folio_seq')::text,8,'0')),
  order_id uuid not null,
  edition_id uuid not null,
  person_id uuid not null references public.people(id),
  interest_id uuid references public.interests(id),
  edition_price_id uuid,
  quoted_total numeric(12,2) not null check(quoted_total >= 0),
  status text not null default 'preinscrita' check(status in ('preinscrita','confirmada','cancelada','lista_espera')),
  attendance_response text not null default 'no_habilitada' check(attendance_response in ('no_habilitada','por_confirmar','confirmada','no_asistira')),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(order_id,edition_id) references public.registration_orders(id,edition_id),
  foreign key(edition_price_id,edition_id) references public.edition_prices(id,edition_id),
  unique(id,edition_id),
  check(status='confirmada' or attendance_response='no_habilitada')
);
create unique index enrollments_active_person_edition on public.enrollments(edition_id,person_id) where status <> 'cancelada';
create index enrollments_edition_status on public.enrollments(edition_id,status);
-- Payments belong to an order, not each member, so one company payment is not counted multiple times.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.registration_orders(id),
  method text not null check(method in ('transferencia','efectivo','fecap')),
  reported_amount numeric(12,2) not null check(reported_amount >= 0),
  validated_amount numeric(12,2) not null default 0 check(validated_amount >= 0 and validated_amount <= reported_amount),
  status text not null default 'pendiente' check(status in ('pendiente','por_validar','validado','rechazado')),
  external_reference text,
  validated_by uuid references public.staff_profiles(id),
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  check(status='validado' or validated_amount=0),
  check(status<>'validado' or (validated_by is not null and validated_at is not null))
);
create index payments_order_idx on public.payments(order_id,status);
create table public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  drive_file_id text not null unique,
  drive_folder_id text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check(size_bytes > 0),
  uploaded_at timestamptz not null default now()
);
create table public.payment_reviews (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  reviewer_id uuid not null references public.staff_profiles(id),
  result text not null check(result in ('pendiente','validado','rechazado')),
  amount numeric(12,2) check(amount >= 0),
  notes text,
  reviewed_at timestamptz not null default now(),
  check(result<>'rechazado' or nullif(btrim(notes),'') is not null)
);
create table public.tracking_tokens (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check(expires_at > created_at)
);
create table public.attendance_responses (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id),
  response text not null check(response in ('confirmada','no_asistira')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial')),
  staff_id uuid references public.staff_profiles(id),
  responded_at timestamptz not null default now(),
  check(source='portal' or staff_id is not null)
);
create table public.session_attendance (
  enrollment_id uuid not null,
  session_id uuid not null,
  edition_id uuid not null,
  status text not null check(status in ('presente','ausente','justificado')),
  recorded_by uuid not null references public.staff_profiles(id),
  recorded_at timestamptz not null default now(),
  primary key(enrollment_id,session_id),
  foreign key(enrollment_id,edition_id) references public.enrollments(id,edition_id),
  foreign key(session_id,edition_id) references public.edition_sessions(id,edition_id)
);
create table public.communications (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  enrollment_id uuid references public.enrollments(id),
  interest_id uuid references public.interests(id),
  channel text not null check(channel in ('email','whatsapp')),
  event_type text not null,
  template_key text not null,
  status text not null check(status in ('pendiente','procesando','enviado','error','preparado','envio_declarado','cancelado')),
  destination text not null,
  dedup_key text not null unique,
  scheduled_at timestamptz not null default now(),
  provider_id text,
  staff_id uuid references public.staff_profiles(id),
  created_at timestamptz not null default now(),
  check((channel='email' and status in ('pendiente','procesando','enviado','error','cancelado')) or (channel='whatsapp' and status in ('preparado','envio_declarado','cancelado'))),
  check(status<>'envio_declarado' or staff_id is not null)
);
create table public.communication_attempts (
  id uuid primary key default gen_random_uuid(),
  communication_id uuid not null references public.communications(id),
  outcome text not null,
  error_code text,
  attempted_at timestamptz not null default now()
);
create index communications_queue_idx on public.communications(channel,status,scheduled_at);
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references public.staff_profiles(id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  details jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);
create table public.upload_jobs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  idempotency_key uuid not null unique,
  status text not null default 'pendiente' check(status in ('pendiente','procesando','completado','error')),
  drive_file_id text,
  error_code text,
  created_at timestamptz not null default now()
);
-- Initial deny-by-default: only trusted server services may access these tables.
-- No direct public/anonymous/authenticated client access until reviewed RLS policies exist.
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname='public' and tablename in (
    'staff_profiles','companies','people','company_contacts','contact_consents','courses','instructors','rooms',
    'monthly_plans','course_editions','edition_sessions','edition_prices','interests','interest_events','interest_offers',
    'registration_orders','enrollments','payments','payment_receipts','payment_reviews','tracking_tokens',
    'attendance_responses','session_attendance','communications','communication_attempts','audit_events','upload_jobs') loop
    execute format('alter table public.%I enable row level security',r.tablename);
    execute format('revoke all on table public.%I from anon, authenticated',r.tablename);
    execute format('grant select, insert, update, delete on table public.%I to service_role',r.tablename);
  end loop;
end $$;
revoke all on sequence public.enrollment_folio_seq from anon, authenticated;
grant usage, select on sequence public.enrollment_folio_seq to service_role;
commit;

```

## 12. Bitácora de continuidad

- 2026-12-09 (v0.3.1): diseño v0.2, Figma 14 pantallas, modelo v0.3; elección de Supabase Cloud y proyecto Next.js existente.
- 2026-12-09 (v0.4.0): Juan informó que terminó Supabase. Se verificó repositorio GitHub, se instaló Jenkins local y se configuró CI. Primer build falló por `LayoutProps`; se añadió typegen, se ajustó ESLint a 9 y se resolvió la publicación de los cambios (estado remoto verificado). Build #4 exitoso según captura. Instalación npm lenta, optimización pendiente.
- 2026-12-09 (v0.4.0): decisión de aplazar login, sesiones, roles y permisos para construir primero un prototipo funcional local. Se reordenó el roadmap; se mantienen seguridad básica, RLS, datos ficticios y prohibición de exponer el panel sin autenticación. Próximo hito: layout administrativo y primer catálogo funcional. El documento actualizado conserva las RN y el SQL original sin cambios.
- En próximas sesiones añadir fecha, cambios realizados, migraciones aplicadas, archivos tocados, pruebas ejecutadas, errores pendientes y siguiente paso. No anotar secretos.
