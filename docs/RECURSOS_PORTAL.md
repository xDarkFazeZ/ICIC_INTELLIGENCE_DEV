# Recursos fotográficos del portal

El usuario autorizó buscar imágenes de banco el 18 de diciembre de 2026 al confirmar que no hay fotografías institucionales disponibles. Estas imágenes ilustran los temas del catálogo; no representan instalaciones, instructores ni actividades de ICIC. El logotipo institucional se conserva desde public/ICIC.jpg.

Se verificó cada página de origen como imagen gratuita bajo la [licencia Unsplash](https://unsplash.com/license), que permite descarga y uso comercial. Se excluyeron las imágenes Unsplash+. Las fotografías se guardan en WebP y se sirven con next/image desde public/portal; no se consultan bancos de imágenes durante la navegación.

| Archivo local | Autor | Origen | Tamaño |
| --- | --- | --- | --- |
| /portal/hero.webp | Adam Birkett | [Foto original](https://unsplash.com/photos/concrete-building-wxYumuhIDU8) | 92 KB |
| /portal/planos.webp | Lucas Kepner | [Foto original](https://unsplash.com/photos/architectural-blueprints-with-drafting-tools-Yn8D5B8C-eY) | 100 KB |
| /portal/proyectos.webp | Pedro Miranda | [Foto original](https://unsplash.com/photos/people-reviewing-architectural-blueprints-on-desk-3QzMBrvCeyQ) | 138 KB |
| /portal/oficios.webp | Minh Đức | [Foto original](https://unsplash.com/photos/woodworking-tools-and-blueprints-organized-on-a-dark-workshop-wall-HpWW5FDwq5M) | 63 KB |
| /portal/construccion.webp | Steffen Lemmerzahl | [Foto original](https://unsplash.com/photos/a-construction-site-with-cranes-and-a-building-under-construction-jmWFNK7ZvbY) | 236 KB |
| /portal/capacitacion.webp | Headway | [Foto original](https://unsplash.com/photos/crowd-of-people-sitting-on-chairs-inside-room-F2KRf_QfCqw) | 68 KB |

La cabecera utiliza la fachada con un tratamiento localizado para contraste; las tarjetas usan una proporción 16:10 y recorte object-fit, sin carteles con texto incrustado. El primer recurso del catálogo y las imágenes principales de detalle cargan de forma anticipada; las demás tarjetas usan carga diferida. La cabecera utiliza preload.

La relación por categoría/slug vive en src/modules/portal/presentation.ts. Las URLs y licencias verificadas se registran también en public/portal/photo-sources.json. El pie público incluye créditos y una aclaración del carácter ilustrativo de las fotografías. Reemplazar estos recursos por fotografía institucional cuando esté disponible no requiere modificar la base de datos.
