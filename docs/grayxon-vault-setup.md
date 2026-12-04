# Grayxon Vault — instalación y puesta en marcha

## Estado de producción

Grayxon Vault quedó integrado en `main` mediante el PR #249 (merge commit `56cf2f7d783709ff9d47d26dd1883e34273277a4`).

- Migración aplicada: `grayxon_vault` (versión `20261204193845`).
- Edge Function `grayxon-vault`: activa, versión 1, con `verify_jwt = true`.
- Tablas `gx_vault_config` y `gx_vault_items`: creadas con RLS habilitado.
- Las tablas están vacías al momento de la verificación.
- El secreto `GRAYXON_VAULT_ENCRYPTION_KEY` fue configurado por el propietario; su valor no se consulta ni se guarda en Git.
- La rama `backup/pre-grayxon-vault-2026-12-04` conserva el commit de producción previo. **Es una copia del código Git, no una copia de seguridad de PostgreSQL ni de Storage.** No se obtuvo una exportación restaurable completa de esos recursos.

La migración es aditiva: crea exclusivamente los objetos nuevos de Grayxon Vault y no modifica tablas existentes ni objetos de Storage.

## Identidad autorizada

El módulo comprueba el UID propietario `ca2264d6-e7fc-41bc-b757-cbcd9a237dc2`, que corresponde al único perfil con rol `admin` encontrado en `public.profiles` al preparar esta implementación. La comprobación se repite en la Edge Function; el rol `admin` por sí solo no autoriza el acceso.

## Protección

- La tabla de configuración del PIN no concede acceso a `anon` ni `authenticated`; solo a `service_role`.
- La tabla de elementos guarda exclusivamente ciphertext e IV AES-256-GCM.
- RLS está habilitado y las políticas fijan el UID propietario literal.
- Los permisos directos de Data API para `anon` y `authenticated` están revocados; el cliente usa la Edge Function.
- El PIN se deriva con PBKDF2-HMAC-SHA-256 (210.000 iteraciones) y salt aleatorio. No se guarda en texto plano.
- Cinco PIN incorrectos activan un bloqueo de 15 minutos; el contador se incrementa atómicamente en PostgreSQL para resistir intentos concurrentes.
- El PIN permanece solo en memoria del navegador mientras el Vault está abierto; cerrar la ventana lo elimina de memoria.
- La clave AES nunca se incluye en el repositorio ni en el cliente.

## Configuración del secreto

1. Generar una clave AES de 32 bytes codificada en Base64 en un equipo seguro. Por ejemplo:

   ```bash
   openssl rand -base64 32
   ```

2. En Supabase Dashboard del proyecto **Grayxon Academy** (`vxyakhelhuikutepdjyn`), abrir Edge Functions → Secrets y crear:
   - `GRAYXON_VAULT_ENCRYPTION_KEY`: el valor Base64 recién generado.

   No pegar esta clave en GitHub, en el código del portal, en chats ni en archivos versionados. Conservar una copia segura fuera del repositorio; si se pierde, no será posible descifrar los accesos guardados.

3. Verificar que las variables integradas de Supabase estén disponibles para Edge Functions: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS` y `SUPABASE_SECRET_KEYS`. El código admite como alternativa las variables heredadas `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.

El secreto fue configurado por el propietario antes del despliegue. Su valor nunca debe pegarse en el repositorio, en chats ni en archivos versionados. Si se pierde, no será posible descifrar los accesos guardados.

La migración y la Edge Function ya están desplegadas en producción. El frontend quedó integrado en `main`; la publicación efectiva del portal depende del mecanismo de hosting conectado al repositorio y debe confirmarse desde el portal.

## Primera apertura

Al abrir Grayxon Vault desde el menú administrativo, el propietario crea un PIN de 6 a 12 dígitos. La inicialización solo se permite una vez. Después de crear el PIN, la aplicación entra al Vault y permite agregar, consultar, editar, copiar y eliminar accesos.

Categorías disponibles: Grayxon, Managers, Plataformas, Finanzas y Otros.

## Verificación funcional pendiente

- Cuenta propietaria: el acceso debe aparecer en el menú administrativo al cargar la versión actualizada del portal.
- Otra cuenta con rol admin, si se crea en el futuro: no ve el acceso y la Edge Function responde 403.
- Manager y creador: no ven el acceso y la Edge Function responde 403.
- Sin sesión válida: la Edge Function responde 401.
- PIN incorrecto: no devuelve datos descifrados; tras cinco intentos bloquea temporalmente.
- PIN correcto: lista y descifra únicamente los registros del propietario.
- Revisar en Data API que `anon` y `authenticated` no puedan consultar directamente ninguna de las dos tablas.
- Verificar que cerrar el modal borra el PIN de memoria y volver a abrir solicita el PIN.

## Reversión

La rama de backup Git conserva el código anterior. Para revertir el frontend, restaurar únicamente la inclusión del módulo en `portal.html`. Para revertir la función, deshabilitar o retirar únicamente `grayxon-vault`. Si ya existen credenciales, no eliminar las tablas ni la clave maestra: cualquier reversión de base de datos debe preservar los ciphertext y el secreto de cifrado. No ejecutar `DROP TABLE` como reversión automática.
