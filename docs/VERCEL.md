# ICIC Intelligence en Vercel con icic-intelligence-dev

El destino Production de Vercel publica la rama principal. La aplicación sigue usando la base de desarrollo. Las escrituras desde localhost y Vercel afectan a los mismos registros, archivos y usuarios. Evita datos personales reales durante las pruebas.

## 1. Preparar la cuenta

- En Supabase abre icic-intelligence-dev → Authentication → Users. Cambia la contraseña del administrador compartida en el chat por una larga y única antes de exponer el sitio. Si la cuenta no tiene un buzón accesible, usa un correo institucional verificado para poder recuperar el acceso.
- Verifica que el usuario tenga su mismo UID en public.staff_profiles, role = admin y active = true. Mantén desactivado el registro libre en Authentication → Sign In / Providers.
- Comprueba el acceso en /login local. La migración del cupo máximo ya se aplicó en esta base. El despliegue no ejecuta migraciones ni importa datos.

## 2. Publicar el código en GitHub

Desde la raíz del proyecto, con Node.js 24 y npm, revisa la rama main y el remoto origin. Si ya se hicieron el commit y el push, salta al paso 3.

~~~powershell
git status --short
git remote -v
git check-ignore .env.local supabase/.temp/project-ref
git add -- .env.example .gitignore README.md docs/VERCEL.md next.config.ts src tests supabase/migrations
git diff --cached --stat
git diff --cached --check
~~~

Comprueba que el resumen incluye los archivos nuevos de login, componentes y migración. Los archivos supabase/.temp deben aparecer como eliminados del índice, nunca añadidos. No subas .env.local. Los cambios en .agents son guías locales y no se necesitan para ejecutar la aplicación.

~~~powershell
git commit -m "Preparar ICIC Intelligence para Vercel con Supabase Auth y datos de desarrollo"
git push origin main
~~~

Si la rama está protegida, usa una rama y un pull request. El repositorio configurado es [xDarkFazeZ/ICIC_INTELLIGENCE_DEV](https://github.com/xDarkFazeZ/ICIC_INTELLIGENCE_DEV).

## 3. Importar

En [Vercel](https://vercel.com/new) importa el repositorio desde GitHub. Selecciona Next.js, raíz del repositorio, Node.js 24.x y rama de producción main. Conserva las opciones predeterminadas de instalación, compilación y salida. No uses exportación estática. El registro, la sesión, las acciones y las consultas requieren el servidor de Next.js.

## 4. Configurar antes de pulsar Deploy

En Environment Variables agrega estas seis entradas en Production. Copia los primeros cuatro valores desde .env.local sin comillas ni espacios. No compartas capturas de las claves.

| Variable | Valor |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | URL HTTPS de icic-intelligence-dev |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Clave pública sb_publishable_… |
| SUPABASE_SECRET_KEY | Clave secreta del servidor. Marcar Sensitive cuando esté disponible |
| ICIC_SUPABASE_DEV_PROJECT_REF | Identificador de 20 caracteres de ese proyecto |
| ICIC_DATA_ENV | development |
| ICIC_VERCEL_DEV | true |

Deja ICIC_LOCAL_PROTOTYPE sin definir. No copies las URL de localhost. No definas NODE_ENV, VERCEL ni las variables VERCEL_* manualmente. Mantén habilitada la exposición automática de variables del sistema en los ajustes de Vercel. Los dominios admitidos son los que Vercel proporciona en VERCEL_URL y VERCEL_BRANCH_URL, además de VERCEL_PROJECT_PRODUCTION_URL en producción. No se admite cualquier alias ni cualquier dominio vercel.app.

Si quieres vistas previas de ramas, configura las mismas seis variables para Preview solo en ramas de confianza. Si no están presentes, la compilación de esas vistas se detendrá por diseño. Protege las vistas previas y evita entregar secretos a código de colaboradores sin revisar. Las vistas previas que usen esta base pueden modificar sus datos.

## 5. Desplegar y revisar

1. Pulsa Deploy y espera el estado Ready. Si modificas variables después, vuelve a desplegar.
2. Copia el dominio principal HTTPS. En Supabase → Authentication → URL Configuration configura Site URL con esa URL. Para futuros enlaces de correo añade únicamente los destinos de redirección que utilices. El login actual usa correo y contraseña sin callback externo.
3. En una ventana privada abre /cursos, una ficha y /calendario. Confirma que ves la oferta de desarrollo.
4. Abre /admin/dashboard sin sesión. Debe llevarte a /login. Inicia sesión, recarga y revisa /admin/cursos y /admin/ediciones. Cierra sesión y comprueba que volver a /admin exige autenticación.
5. Si vas a recibir solicitudes públicas, configura límites de tráfico en Vercel y revisa el tratamiento de los datos de contacto. El dominio de producción queda público con Standard Protection. Para limitar todo el entorno usa protección de todos los despliegues si tu plan lo permite o mantén las pruebas en una vista previa protegida.

## Diagnóstico

- Error de compilación sobre variables. Revisa el alcance Production o Preview y el formato de la referencia. No imprimas claves en los logs.
- Acceso restringido o 403. Comprueba HTTPS, dominio principal, variables de sistema y que no se esté usando un alias diferente.
- Login rechazado. Comprueba la confirmación del correo y el perfil activo en el mismo proyecto. El panel no permite cuentas sin rol admin.
- Un despliegue anterior puede restaurarse desde Deployments. Esa operación no revierte cambios de datos en Supabase.

Documentación oficial de [Git en Vercel](https://vercel.com/docs/deployments/git), [variables del sistema](https://vercel.com/docs/environment-variables/system-environment-variables), [protección de despliegues](https://vercel.com/docs/deployment-protection) y [URL de Supabase](https://supabase.com/docs/guides/auth/redirect-urls).
