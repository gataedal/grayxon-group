# Plan de pruebas manuales — Buzón independiente

> La migración SQL ya está aplicada en Supabase. Este plan cubre ahora la validación del portal y de los permisos con sesiones reales; no volver a ejecutar el SQL.

## Preparación
- [x] Migración aplicada y verificada: existen las tres tablas `gx_mailbox_messages`, `gx_mailbox_recipients`, `gx_mailbox_files`.
- [x] Bucket `gx-mailbox-files` confirmado como privado.
- [x] RLS activo en las tres tablas; sin permisos de tabla para `anon`.
- [ ] Confirmar respaldo de base de datos y Storage archivado junto al procedimiento operativo.
- [ ] Preparar cuentas activas de administrador, manager A, manager B y al menos dos creadores asignados a managers distintos.
- [ ] Confirmar que el portal carga `mailbox.js` y `mailbox.css` sin errores de consola.

## Administrador
- [ ] Ve el acceso «Mi bandeja».
- [ ] Puede enviar archivos a un creador específico.
- [ ] Puede seleccionar varios creadores.
- [ ] Puede enviar a un equipo completo.
- [ ] Puede enviar a todos los creadores activos.
- [ ] Ve el historial, destinatarios y estados «Visto» / «Pendiente».
- [ ] No se muestran borradores como envíos completados.

## Manager
- [ ] Ve el acceso «Mi bandeja».
- [ ] Solo aparecen sus creadores activos asignados.
- [ ] Puede enviar a uno o varios de sus creadores.
- [ ] Puede enviar a todos sus creadores asignados.
- [ ] No puede enviar a un creador de otro manager aunque manipule la petición desde el navegador.
- [ ] No puede enviar a todos los creadores de la agencia ni elegir equipos ajenos.

## Creador
- [ ] Ve «Mi bandeja» y el contador de no leídos.
- [ ] Solo ve mensajes dirigidos a su usuario.
- [ ] Puede abrir y descargar archivos.
- [ ] Imágenes, PDF y videos se previsualizan cuando el navegador lo permite.
- [ ] Al abrir el mensaje o un archivo, se marca como leído y baja el contador.
- [ ] No ve formulario, controles de envío ni acciones para responder o iniciar mensajes.
- [ ] No puede leer archivos de otro creador usando rutas o IDs ajenos.

## Archivos y errores
- [ ] Permite adjuntar varios archivos.
- [ ] Rechaza archivos vacíos y archivos mayores de 100 MB.
- [ ] Prueba PDF, imagen, video y un formato descargable genérico.
- [ ] Simular error de subida y confirmar limpieza de objetos temporales.
- [ ] Simular fallo de Storage durante la limpieza y confirmar que el borrador se conserva privado para no dejar objetos huérfanos.
- [ ] Confirmar que los enlaces firmados caducan y no son enlaces públicos permanentes.

## Aislamiento y regresión
- [ ] Confirmar que Grayxon Trabajo, Tareas, Solicitudes, Seguimiento y Reportes siguen funcionando igual.
- [ ] Confirmar que las notificaciones existentes no cambian.
- [ ] Confirmar que los accesos y permisos de otros módulos no cambian.
- [ ] Revisar encabezado en escritorio y móvil: el icono no debe tapar campana, perfil ni menú.
- [ ] Revisar consola y red para errores de permisos, consultas o recursos.

## Criterio de aceptación
No fusionar como funcionalmente validado hasta completar las pruebas de administrador, manager y creador, incluidas las pruebas negativas de aislamiento. Si una prueba falla, corregir en `feature/buzon-independent`, actualizar el respaldo y repetir la batería antes de fusionar.
