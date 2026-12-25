# Del prototipo al código

Estado revisado el 25 de diciembre de 2026. Confírmalo antes de construir: el código pudo avanzar.

| Prototipo | Reemplaza en Figma | Ruta | Código | Hoy |
| --- | --- | --- | --- | --- |
| `inicio` | 03 | `/admin/dashboard` | `src/modules/dashboard/` | Funciona |
| `interesados` | 06 | `/admin/solicitudes` | `src/modules/interests/` | Funciona, con otra composición |
| `registrar` | 08 | `/admin/solicitudes/nueva` | `src/modules/interests/components/forms.tsx` | Funciona |
| `inscripciones` | 09 | `/admin/inscripciones` | `src/modules/registrations/directory.tsx` | Funciona |
| `pagos` | 07 y 11 | `/admin/pagos` | `src/modules/billing.tsx`, `src/modules/registrations/` | Funciona, sin comprobantes |
| `edicion` | Nueva | `/admin/ediciones/[id]` | `src/modules/editions/` | Aplicado; sin costo estimado |
| `planeacion` | 04 y 05 | `/admin/planeacion` | `module-overview.tsx` | Página informativa |
| `calendario` | Nueva | `/admin/calendario` | `src/modules/calendar/` | Funciona |
| `asistencia` | 12 | `/admin/asistencia` | `module-overview.tsx` | Página informativa |
| `mensajes` | 13 y 14 | `/admin/comunicaciones` | `module-overview.tsx` | Página informativa |
| `portal` | 01 | `/cursos` | `src/modules/portal/` | Aplicado |
| `curso` | 02 | `/cursos/[slug]` | `src/modules/portal/` | Aplicado; registra interés, no preinscribe |
| `solicitud` | 08 | `/solicitudes` | `src/modules/portal/` | Aplicado |
| `empresas` | Nueva | `/empresas` | `src/app/(public)/empresas/` | Aplicado; informativa |
| `agenda` | Nueva | `/calendario` | `src/modules/calendar/` | Funciona; conserva la cuadrícula mensual |
| `mi-inscripcion` | 10 | `/mi-inscripcion` | `src/modules/portal/` | Página informativa |

El menú omite las secciones que no funcionan (`operationalModules` en `src/lib/admin/navigation.ts`). Agrega una solo cuando su flujo esté completo.

## Qué falta en el servidor

| Dato o acción del prototipo | Situación | Mientras tanto |
| --- | --- | --- |
| Siguiente paso y fecha de un interesado | No hay campo | Agrupar por antigüedad de `created_at`, sin hablar de atrasados |
| «Registrar contacto» | Existe la tabla `interest_events`, falta la acción | Mostrar el historial, sin botón |
| Costo estimado del grupo | `course_editions.estimated_cost` existe en la base; el formulario no lo captura | Mostrar liquidado, abonos y por cobrar; omitir el resultado contra costo |
| Comprobante y su vista previa | Tablas `payment_receipts` y `upload_jobs`; Drive está desactivado | Registrar pago con referencia, como hoy; sin visor ni «Rechazar» |
| Respuesta previa del alumno | Tabla `attendance_responses`, sin flujo | Omitir la columna |
| Asistencia por sesión | Tabla `session_attendance`, sin flujo | No enlazar «Tomar asistencia» |
| Mensajes preparados | Tabla `communications`, sin flujo | Omitir del menú y de los pendientes |
| Meta 5 + 5 | Tabla `monthly_plans` | Leerla de ahí; si el mes no tiene plan, no mostrar meta |
| Preinscripción desde el portal | El portal solo registra interés | El botón dice «Registrar mi interés», como hoy, sin prometer lugar |
| Enlace seguro de seguimiento | Tabla `tracking_tokens`, sin emisión | Conservar la página informativa |

## Notas por pantalla

**Inicio.** Ordena por consecuencia: primero lo que afecta un grupo que empieza pronto. Omite los pendientes en cero. Que un grupo no abra se calcula con `start_date`, `min_participants` y los confirmados.

**Interesados.** Lista a la izquierda y persona a la derecha. En 375 px la persona abre en un panel y al cerrarlo el foco vuelve a su renglón. El grupo sugerido coincide en curso y no ha empezado. Las solicitudes de empresa para un grupo cerrado no se mezclan con el conteo de personas.

**Registrar interés.** Nombre, celular y curso van primero porque es lo que se obtiene en una llamada. La coincidencia de contacto ofrece «Usar este contacto» y «Es otra persona»; nunca fusiona por su cuenta.

**Inscripciones.** Conserva el directorio actual y sus filtros en la URL. Mejora posible: la pestaña «Con saldo», calculada con `quoted_total` y `paid`. Las órdenes grupales muestran el saldo de la orden, no el de la persona.

**Pagos.** Tres columnas solo cuando haya comprobantes; hoy bastan dos. Lee el resultado del RPC para decir si quedó como abono o liquidado. Conserva los mensajes de grupo lleno, referencia repetida y saldo cambiado.

**Expediente de grupo.** Primero la frase que decide («Faltan 2 inscritos para abrir»), luego la barra, luego quién debe. Ordena a los alumnos con saldo antes que a los inscritos. Ya se construyó así en `group-status.tsx` y `group-roster.tsx`. Las órdenes grupales quedan fuera de la suma y se avisa, porque su pago pertenece a la orden y puede incluir otros grupos. Con FECAP, usa un renglón aparte.

**Planeación.** Los intereses se cuentan por persona única y por mes. Personas y lugares son columnas distintas. Un curso con grupo abierto ese mes sale de «Lo que piden y no tiene grupo».

**Calendario.** Une días consecutivos del mismo grupo y corta en fines de semana y cancelaciones. En teléfono es una agenda. Todas las barras comparten tono; el borde punteado indica que falta algo.

**Asistencia.** Se diseña primero en 390 px, con botones de 44 px. La respuesta previa se lee, pero no marca la asistencia.

**Mensajes.** Al volver de WhatsApp pregunta «¿Lo enviaste?». Sin consentimiento registrado no se ofrece el envío.

**Portal.** Buscador y primeros cursos en la misma pantalla. No muestra cursos que ya empezaron. Las fotos son de referencia y sus derechos están en `docs/RECURSOS_PORTAL.md`.
