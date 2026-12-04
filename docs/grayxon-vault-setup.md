# Grayxon Vault — instalación y puesta en marcha

## Estado

Esta implementación está aislada en `feature/grayxon-vault`. No se ha aplicado la migración, no se ha desplegado la Edge Function y no se ha fusionado a `main`.

La rama `backup/pre-grayxon-vault-2026-12-04` conserva el commit de producción previo a estos cambios. **Es una copia del código Git; no es una copia de seguridad de PostgreSQL ni de Storage.** Antes de aplicar la migración en producción, debe existir una copia de seguridad de base de datos y de los objetos de Storage que se pueda restaurar.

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

## Configuración necesaria antes del despliegue

1. Generar una clave AES de 32 bytes codificada en Base64 en un equipo seguro. Por ejemplo:

   ```bash
   openssl rand -base64 32
   ```

2. En Supabase Dashboard del proyecto **Grayxon Academy** (`vxyakhelhuikutepdjyn`), abrir Edge Functions → Secrets y crear:
   - `GRAYXON_VAULT_ENCRYPTION_KEY`: el valor Base64 recién generado.

   No pegar esta clave en GitHub, en el código del portal, en chats ni en archivos versionados. Conservar una copia segura fuera del repositorio; si se pierde, no será posible descifrar los accesos guardados.

3. Verificar que las variables integradas de Supabase estén disponibles para Edge Functions: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS` y `SUPABASE_SECRET_KEYS`. El código admite como alternativa las variables heredadas `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.

4. Realizar y verificar una copia restaurable de PostgreSQL y Storage. La rama Git de respaldo no sustituye esa copia.

5. Aplicar `supabase/migrations/20261204150000_grayxon_vault.sql` en producción.

6. Desplegar `supabase/functions/grayxon-vault/index.ts` con `verify_jwt = true`.

7. Publicar el frontend solo después de validar la función y las políticas.

## Primera apertura

Al abrir Grayxon Vault desde el menú administrativo, el propietario crea un PIN de 6 a 12 dígitos. La inicialización solo se permite una vez. Después de crear el PIN, la aplicación entra al Vault y permite agregar, consultar, editar, copiar y eliminar accesos.

Categorías disponibles: Grayxon, Managers, Plataformas, Finanzas y Otros.

## Pruebas previas a publicar

- Cuenta propietaria: el acceso aparece en el menú administrativo.
- Otra cuenta con rol admin, si se crea en el futuro: no ve el acceso y la Edge Function responde 403.
- Manager y creador: no ven el acceso y la Edge Function responde 403.
- Sin sesión válida: la Edge Function responde 401.
- PIN incorrecto: no devuelve datos descifrados; tras cinco intentos bloquea temporalmente.
- PIN correcto: lista y descifra únicamente los registros del propietario.
- Revisar en Data API que `anon` y `authenticated` no puedan consultar directamente ninguna de las dos tablas.
- Verificar que cerrar el modal borra el PIN de memoria y volver a abrir solicita el PIN.

## Reversión

Antes de publicar, conservar el backup Git y los respaldos verificables de PostgreSQL/Storage. Para revertir el frontend, restaurar `portal.html` y retirar `grayxon-vault.js`. Para revertir la base de datos, usar un procedimiento revisado que preserve cualquier credencial creada desde la apertura; no ejecutar `DROP TABLE` como reversión automática.
