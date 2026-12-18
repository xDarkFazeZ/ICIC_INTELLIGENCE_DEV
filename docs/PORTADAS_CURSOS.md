# Portadas del catálogo ICIC

## Estado y activación

El 18 de diciembre de 2026 se comprobó en DEV que el bucket público existente `course-images` admite WebP, PNG y JPEG hasta 1 MiB. Faltan las columnas de portada. La migración local [20261218000100_course_images.sql](../supabase/migrations/20261218000100_course_images.sql) queda pendiente de autorización remota. No crea buckets ni modifica RLS, permisos o comprobantes. Revisar las políticas efectivas de storage.objects antes de activar y comprobar que no existan permisos de escritura anónima.

La aplicación admite cursos sin migrar. Se puede probar la vista previa, pero el guardado con foto requiere el esquema nuevo. El catálogo y las altas sin imagen siguen disponibles.

## Uso

En Administración → Cursos → Nuevo o Editar, seleccionar una fotografía con derechos de publicación, revisar el recorte central, escribir el texto alternativo y guardar. Se puede reemplazar, quitar o deshacer antes de guardar. La imagen se comparte entre todas las ediciones. Una URL pública puede consultarse aunque el curso esté inactivo. No usar documentación privada, comprobantes ni datos personales. Conservar las licencias y créditos de cada foto. Google Drive mantiene su uso exclusivo para comprobantes privados.

## Implementación

- El navegador acepta JPEG, PNG y WebP hasta 5 MiB, genera una vista previa local de 800 × 450 y envía un WebP mediante Server Action. No se amplía el límite global de Next.js.
- El servidor exige DEV confirmado, loopback y origen local de escritura. Sharp comprueba formato, tamaño, dimensiones y página única del WebP recibido, y recodifica sin metadatos privados. Objetivo de 50 a 150 KiB, con máximo de 150 KiB. Los archivos más ligeros se conservan sin relleno.
- El servidor genera la ruta relativa `<uuid del curso>/<uuid v4>.webp`. En alta reserva el UUID antes del INSERT. La tabla public.courses guarda solo image_path e image_alt, ambos nulos o ambos válidos. No hay campos en las ediciones. La clave privilegiada nunca sale del servidor.
- Cada versión utiliza un objeto nuevo sin sobrescritura. La actualización comprueba la revisión y los valores anteriores, incluida la portada. Tras confirmar el cambio se intenta retirar el objeto sustituido. También hay limpieza al quitar la portada o borrar definitivamente el curso. Storage y PostgreSQL no comparten transacción. Ante una respuesta ambigua o una limpieza fallida, revisar el aviso del servidor y contrastar la ruta con courses antes de eliminar objetos huérfanos. No hay reintentos automáticos.
- El portal usa next/image con el host del proyecto y rutas del bucket permitidas, tamaños responsivos y carga diferida salvo imágenes prioritarias. Ante ausencia, ruta inválida o fallo de lectura se usa coursePhoto por categoría y slug con [archivos locales](RECURSOS_PORTAL.md).
- Tras autorizar la migración, probar en DEV con un curso ficticio la persistencia, sustitución, cambio de descripción, retiro, conflicto de dos ediciones simultáneas y limpieza. Mantener el administrador local hasta incorporar permisos reales.
