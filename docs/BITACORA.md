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
