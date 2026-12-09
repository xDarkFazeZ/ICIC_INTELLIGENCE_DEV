# ICIC Intelligence

Sistema de gestión e inteligencia de capacitación de ICIC–CMIC Aguascalientes.
Monolito modular con Next.js App Router, TypeScript, Tailwind CSS y Supabase.

## Estado del prototipo

La primera etapa del frontend administrativo incluye:

- Layout compartido, menú lateral, encabezado, navegación móvil y enlaces accesibles.
- Dashboard de demostración basado en la pantalla 03 del prototipo de Figma.
- Páginas de entrada para clientes, solicitudes, seguimiento, demanda, planeación,
  calendario, catálogo de cursos, inscripciones, pagos, asistencia, comunicaciones y reportes.
- Componentes reutilizables de botón (Radix Slot y variantes), tarjeta, badge y encabezado.

Los indicadores son fixtures de enero de 2027; no representan información institucional.
Las páginas de los módulos muestran su alcance y estado de preparación. Todavía no
permiten capturar ni persistir registros. Supabase, Drive y Resend no se consultan desde
estas pantallas. No se implementaron login, sesiones ni permisos.

## Portal del cliente

El portal del cliente tiene layout, encabezado, navegación y pie de página propios,
separados de `/admin`. No muestra enlaces al panel administrativo.

- `/` y `/cursos`: catálogo con búsqueda, categorías, disponibilidad y estado sin resultados.
- `/cursos/[slug]`: detalle de cada curso, su edición abierta y preinscripción de demostración.
- `/calendario`: agenda de las cuatro ediciones públicas ficticias.
- `/empresas`: lugares en cursos abiertos y capacitación empresarial cerrada.
- `/solicitudes`: formulario individual o empresarial, con validación Zod y campos condicionales.
- `/mi-inscripcion`: entrada explicativa del futuro acceso mediante enlace individual.
- `/mi-inscripcion/demo`: expediente ficticio con estados de pago, inscripción y respuesta
  previa independientes. Permite simular la respuesta y seleccionar un archivo de prueba;
  no carga archivos a Drive.

Las pantallas se encuentran en `src/app/(public)/`. El grupo `(public)` organiza
el código y no forma parte de las URLs. Los componentes y fixtures están en
`src/modules/portal/` y `src/components/portal/`. Solo las primitivas de interfaz
en `src/components/ui/` se comparten con administración.

Los formularios validan en el navegador y presentan un resultado explícito de
simulación. No escriben en Supabase, no reservan cupos, no generan folios, no envían
avisos y no persisten datos en almacenamiento del navegador. Utilizar solo datos
ficticios. Una recarga reinicia las simulaciones.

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
npm run build
```

Son las verificaciones del Jenkinsfile existente. Jenkins trabaja desde su propio
checkout y solo validará estos cambios cuando estén publicados y se ejecute el job.
Este hito no añade migraciones ni despliegues al pipeline.

Para revisar el build de producción **solo en este equipo**:

```powershell
$env:ICIC_LOCAL_PROTOTYPE = "true"
npm start
# Al terminar el servidor con Ctrl+C:
Remove-Item Env:ICIC_LOCAL_PROTOTYPE
```

El panel se bloquea en producción por defecto. La variable anterior habilita su
vista previa y el proxy exige un hostname loopback. Los scripts de desarrollo y
producción escuchan en loopback. Estos controles son una barrera temporal del prototipo,
no autenticación. No publicarlo mediante túneles, proxies ni interfaces de red abiertas.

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
    portal/               Catálogo, formularios, schemas y fixtures públicos
    dashboard/            Presentación y fixtures administrativos
  proxy.ts                Barrera temporal del panel local
```

La lógica de negocio y el acceso a datos se incorporarán dentro de sus módulos,
sin concentrarlos en `page.tsx`. La navegación conserva rutas explícitas para
permitir que cada módulo evolucione de manera independiente.

Referencia: [contexto de arquitectura v0.4.0](docs/ICIC_Intelligence_Contexto_Arquitectura_v0.4.0.md).
Avances y validación: [bitácora](docs/BITACORA.md).

El siguiente corte funcional será el catálogo de cursos con validaciones y persistencia
DEV, después de verificar el esquema remoto existente. La autenticación y autorización
se mantienen aplazadas hasta su etapa correspondiente, antes de exponer el panel.
