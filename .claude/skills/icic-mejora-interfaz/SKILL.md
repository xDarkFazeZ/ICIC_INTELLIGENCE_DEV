---
name: icic-mejora-interfaz
description: Lleva el prototipo v2 de ICIC Intelligence (docs/diseno) al sistema local de Next.js, módulo por módulo, con criterio de CRM y ERP. Úsala cuando se pida mejorar, rediseñar, aplicar el prototipo o el Figma, o "dejar como el diseño" cualquier pantalla del panel o del portal, por ejemplo inicio, interesados, inscripciones, pagos, planeación, grupos, calendario, asistencia, mensajes o catálogo, aunque no se nombre el prototipo. También cuando cambie el diseño y haya que actualizar el prototipo o el plugin de Figma.
---

# Llevar el prototipo v2 al sistema

El prototipo muestra a dónde va la interfaz; el código dice qué es cierto hoy. Esta skill une ambos sin inventar datos ni romper lo que ya funciona.

## Dirección visual vigente: tablero institucional

El usuario rechazó la versión minimalista («se me hace muy simple») y pidió un tablero con la estructura de Admindek, en rojo, blanco y gris de la CMIC. Esta sección manda sobre cualquier medida, color o composición distinta en el resto de esta skill. No vuelvas a la dirección minimalista.

- **Estructura:** menú lateral gris oscuro por grupos (`admin-shell.tsx`), barra superior blanca y contenido sobre lienzo gris claro. El menú se contrae y en teléfono abre como panel.
- **Todo vive en tarjetas blancas:** `.panel` para secciones con encabezado, `.collection-surface` para listas y `.stack` para apilarlas. No anides tarjetas.
- **Color:** tokens en `:root` de `src/app/globals.css`. Rojo `--primary` y `--primary-deep`, menú `--sidebar`, lienzo `--background`. Sin azul, verde ni morado decorativos.
- **Tablas:** `SmartTable` (TanStack) cuando la lista completa ya está en el cliente: ordena, oculta columnas, pagina y exporta CSV. Las listas que pagina el servidor usan `DataTable`.
- **Personas** con `Iniciales`; **estados** con `Estado`, en etiqueta sólida; **confirmaciones** con `Flash` (Sonner).
- **Gráficas** con Chart.js en `dashboard/components/charts.tsx`. Cada una responde una pregunta, trae «Ver datos» y usa datos reales. Rojo para la serie principal y gris para la secundaria.
- **Horas-hombre** = inscritos confirmados × horas de las sesiones. FECAP es cobertura y se muestra aparte de los ingresos.
- **Formularios nuevos** con React Hook Form y Zod en el cliente; la acción del servidor vuelve a validar.

El portal de cursos sigue la estructura de Udemy; está descrito en la sección 0 de `frontend-client-design`.

**El prototipo de `docs/diseno/` es anterior a esta dirección.** Úsalo para saber qué información y qué flujo lleva cada pantalla, no para copiar su apariencia.

## Fuentes, en orden de autoridad

1. **Lo que pida el usuario en la conversación.**
2. **El código y las migraciones vigentes.** La bitácora se detiene el 18 de diciembre de 2026. Lo posterior (abonos, descuento, inscripción al liquidar) solo está en `git log`, `supabase/migrations/` y `src/modules/`.
3. **Reglas RN-01 a RN-37**, en `docs/ICIC_Intelligence_Contexto_Arquitectura_v0.4.0.md`, sección 9.
4. **El prototipo v2**, en `docs/diseno/prototipo/`. Las capturas están en `docs/diseno/capturas/`.
5. **Las skills visuales.** Para el panel, `frontend-design`; para el portal, `frontend-client-design`. Donde contradigan la dirección vigente, gana la vigente. Si no están cargadas, léelas en `.agents/skills/`.

La del portal ya describe el diseño vigente en su sección 0. La del panel pide no consultar Figma, pero se refiere a las 14 pantallas originales. El usuario pidió la versión 2 el 25 de diciembre de 2026, así que esta sí es referencia. No necesitas abrir Figma: el prototipo local tiene el mismo contenido.

## Qué busca este diseño

**Como CRM, cada persona tiene un siguiente paso.** La lista de interesados se ordena por a quién toca contactar, no por etapa. Un tablero de columnas muestra cuántos hay en cada estado, pero no dice a quién llamar. Junto a la persona aparece el grupo que le sirve, para pasar de la llamada a la preinscripción sin cambiar de pantalla.

**Como ERP, el grupo es el expediente central.** Alumnos, saldos, costo, instructor, aula y sesiones se consultan en un solo lugar, porque juntos responden la pregunta que el equipo se hace: ¿abre o no abre? Las demás pantallas llevan a él.

**Se trabaja por excepción.** Inicio enseña lo que está detenido, con su consecuencia («empieza el jueves y todavía no abre»). Un total sin decisión asociada va a reportes.

**El botón avisa qué va a pasar.** Antes de validar un pago se lee «Brenda queda inscrita en Tablaroca». Quien cobra no tiene por qué conocer las reglas del sistema.

**El dinero se lee como estado de cuenta.** Total, pagado antes, este pago y lo que queda por pagar, siempre en ese orden. El importe pertenece a la orden, no a cada participante.

## Cómo trabajar

Haz un módulo por vez. Un cambio que toca todo el panel es difícil de revisar y de revertir.

1. **Ubica la pantalla** en [references/pantallas.md](references/pantallas.md): ruta, archivos, qué puede hacerse hoy y qué falta en el servidor. Lee solo la fila y la sección que necesites.
2. **Mira la captura y el código actual.** Escribe en tres líneas qué cambia para quien la usa. Si solo cambia la apariencia, revisa si vale la pena.
3. **Comprueba los datos.** Compara cada dato y botón del prototipo con los tipos y acciones del módulo, y clasifícalo:
   - *Existe*: constrúyelo.
   - *Se puede calcular* con lo que ya se consulta: constrúyelo en el servidor.
   - *No existe*: déjalo fuera de la pantalla y anótalo. No pongas un botón deshabilitado, una cifra fija ni un «próximamente».
4. **Pregunta antes de ampliar el alcance.** Un campo, una migración o una acción nueva no es parte de una mejora visual. Propón el cambio mínimo y espera la respuesta.
5. **Construye** con los componentes existentes: `src/components/ui/`, `BarraCupo` y `Estado` en `src/components/icic/`. El CSS del prototipo es una maqueta; traduce la composición a clases y tokens del proyecto en vez de copiarlo.
6. **Conserva los contratos:** rutas, nombres de campos en `FormData`, acciones de servidor, parámetros de la URL, control de revisión y foco en el primer error.
7. **Verifica** como se indica abajo y registra el cambio en `docs/BITACORA.md`.

Lee la guía de Next.js que corresponda en `node_modules/next/dist/docs/` antes de escribir código, como pide `AGENTS.md`. Si `node_modules` no existe, pide permiso para instalar. Si `npm ci` falla porque el lockfile está desfasado, `npm install --no-save` respeta sus versiones sin modificarlo.

### Orden sugerido

Si el usuario pide «mejora el sistema» sin decir qué, propón este orden y empieza por el primero:

Ya aplicados el 25 de diciembre de 2026: expediente de grupo y portal del cliente. Úsalos como ejemplo de cómo se traduce el prototipo.

1. Pagos: cola a la izquierda y estado de cuenta a la derecha.
2. Inicio: pendientes con consecuencia, enlazados al grupo y a pagos.
3. Interesados: agrupados por antigüedad mientras no exista la fecha del siguiente paso.
4. Planeación: primera versión real de una ruta que hoy es informativa.
5. Asistencia y mensajes, cuando exista su flujo en el servidor.

El estado de pago y el saldo salen de `src/modules/registrations/payment-state.ts`. Reutilízalo en vez de volver a calcularlos.

## Decisiones que conviene no deshacer

- **«Grupo» en la interfaz, `edition` en el código.** El personal dice grupo. No renombres rutas ni tablas.
- **El cupo puede no tener máximo.** `capacity` admite `null`. En ese caso la barra muestra inscritos contra el mínimo y nunca «de null» ni «lleno».
- **Liquidar inscribe.** `icic_settle` confirma la inscripción al cubrir el saldo, si hay lugar. No agregues un segundo paso para confirmar. Un abono deja a la persona preinscrita.
- **Pago, inscripción, respuesta y asistencia son datos distintos** y se muestran por separado, con su nombre.
- **FECAP es cobertura, no efectivo.** En las cuentas del grupo va en su propio renglón.
- **WhatsApp termina en «lo envié»**, declarado por la persona. El sistema no sabe si se entregó.
- **Un botón rojo relleno por vista.** Ámbar solo para lo que espera al equipo.

## Verificar

Ejecuta, en este orden: `npx next typegen`, `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`.

Después, con el sistema abierto en `http://127.0.0.1:3000`:

- Compara a 1360 px con las pantallas ya aplicadas del panel. Debe sentirse el mismo sistema.
- Revisa a 375 px: sin desplazamiento horizontal y con la acción principal alcanzable.
- Completa la tarea principal solo con teclado.
- Provoca un error y confirma que no se pierde lo escrito.
- Prueba con una lista vacía, un nombre largo, un grupo sin cupo máximo y un importe de seis cifras.

Usa datos ficticios. No envíes mensajes ni escribas en Supabase para probar una pantalla sin que el usuario lo autorice. Si falta `.env.local`, dilo: sin esas variables no se pueden revisar las pantallas con datos reales. Puedes servir el build con variables inventadas y un `fetch` simulado, cargado con `NODE_OPTIONS=--import` desde fuera del repositorio.

Al terminar informa qué cambió para el usuario del panel, qué comprobaste y qué dato del prototipo quedó fuera por no existir en el servidor.

## Si cambia el diseño

Edita `docs/diseno/prototipo/` y regenera el plugin desde la raíz:

```powershell
node docs/diseno/figma-plugin/generar.mjs
```

El plugin crea una página nueva en Figma y no modifica las existentes. Los pasos para ejecutarlo están en `docs/diseno/README.md`. Cuando los tokens de `src/app/globals.css` cambien, actualiza también `estilos.css` y la tabla `TOKENS` de `plantilla.js`.
