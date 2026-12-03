# Entrenamientos en vivo: evaluación de simplificación de videollamadas

Fecha: 2026-12-03
Rama de trabajo: `work/live-training-native-controls`
Respaldo previo: `backup/pre-live-training-simplification-2026-12-03`

## Alcance protegido

Este trabajo se limita a la experiencia de videollamada y su integración visual/responsive. No modificar:
- Formulario de creación ni guardado de entrenamientos.
- Programación, publicación, audiencias ni permisos.
- Notificaciones, historial ni flujo administrativo.
- Esquema de asistencia ni reglas de acceso existentes, salvo que una modificación sea imprescindible y se apruebe por separado.

No desplegar cambios a producción ni ejecutar migraciones/Edge Functions durante esta fase de evaluación.

## Estado observado en Grayxon

- El portal principal es una aplicación JavaScript sin framework de interfaz React ni manifiesto `package.json` en la raíz.
- La llamada activa usa LiveKit JS Client SDK UMD (`livekit-client@2.15.6`) y una interfaz propia extensa en `app.js`.
- El backend ya genera tokens LiveKit mediante `generate-livekit-token`, valida usuario, estado, audiencia y permisos, y emite identidades únicas por conexión.
- La gestión administrativa y los registros de asistencia están separados de la capa visual de la llamada. Esto permite evaluar un reemplazo de la interfaz sin rediseñar el módulo administrativo.

## Google Meet: estado actualizado de la investigación

Se identificó una tecnología distinta de Meet Add-ons SDK: **Meet Embed SDK Web**.

- Las notas oficiales de Google Workspace del 11 de agosto de 2023 mencionan la clase `MeetApp`, inserción de Meet en sitios web, consentimiento mostrado por Meet y acceso de participantes anónimos mediante nombre.
- La referencia oficial actual de Meet REST API todavía incluye `SpaceConfig.entryPointAccess`. El valor `CREATOR_APP_ONLY` restringe la entrada a aplicaciones pertenecientes al proyecto de Google Cloud que creó el espacio y menciona expresamente Meet Embed SDK Web y los SDK móviles.
- Esto demuestra que Google todavía reconoce el Embed SDK en su modelo de acceso a reuniones, pero no confirma que el SDK web esté disponible para nuevos proyectos, que se pueda usar en producción o que no tenga costos/restricciones.
- La documentación principal actual de Meet solo presenta Meet REST API y Meet Add-ons SDK. La guía histórica de Embed SDK no se ha podido localizar en la documentación actual y parece devolver 404.
- Una consulta publicada en el foro oficial de Google Workspace Developers el 26 de octubre de 2026 pregunta por acceso, estado, producción, participantes externos y precios; no se encontró una respuesta oficial que resuelva esos puntos.

Referencias:
- https://developers.google.com/workspace/release-notes
- https://developers.google.com/workspace/meet/api/reference/rest/v2/spaces
- https://developers.google.com/workspace/meet/overview
- https://discuss.google.dev/t/meet-embed-sdk-web-current-access-production-availability-and-pricing/408526

Diferencias:
1. Meet Embed SDK Web: la tecnología que potencialmente inserta la experiencia de llamada de Meet dentro de una aplicación externa.
2. Meet REST API: crea/gestiona espacios y consulta datos de conferencias; no inserta la interfaz visual.
3. Meet Add-ons SDK: inserta la aplicación de Grayxon dentro de Meet; no inserta Meet dentro de Grayxon.
4. Meet Media API: no es una alternativa para construir la sala; Google anunció que sus endpoints se apagarán el 15 de enero de 2027.

**Decisión:** no crear un iframe manual de `meet.google.com`, no inventar URLs o nombres de paquetes, ni integrar un script no verificado. Antes de prototipar se requiere documentación vigente o confirmación escrita de Google sobre disponibilidad, acceso, uso en producción, usuarios externos, navegadores, requisitos de Workspace/Cloud, costos y cuotas, además de un script/paquete verificable.

La investigación detallada está en `docs/google-meet-embed-sdk-investigation.md`.

## LiveKit: alternativa técnica existente, condicionada por costos

LiveKit ofrece componentes prefabricados para videoconferencia, incluyendo `VideoConference`, `PreJoin` y `ControlBar`. Su aplicación oficial LiveKit Meet está construida con Next.js y React sobre esos componentes.

Referencias:
- https://docs.livekit.io/reference/components/react/concepts/building-blocks/
- https://docs.livekit.io/reference/components/react/component/videoconference/
- https://github.com/livekit-examples/meet

Limitación arquitectónica: los componentes prefabricados oficiales documentados son componentes React; no son un reemplazo directo de la UI actual en JavaScript vanilla. La aplicación Grayxon no tiene un proyecto React/build en la raíz. Para evitar una reescritura del portal, la opción más aislada sería una pequeña aplicación de sala separada (basada en LiveKit Meet/Components), servida bajo un subdominio o ruta dedicada e integrada visualmente en el portal. Esto requiere definir y probar el alojamiento antes de tocar la experiencia productiva. Esta vía no resuelve el requisito actual de cero gasto recurrente mientras se dependa de LiveKit Cloud.

## Arquitectura protegida

1. Mantener Grayxon como sistema de administración, programación, publicación y audiencias.
2. Mantener las validaciones de autenticación, audiencia y permisos del backend.
3. Sustituir, si se valida un proveedor, únicamente el interior de la sala por la interfaz nativa/prefabricada del proveedor.
4. Mantener la capa de integración con Grayxon para registrar entrada/salida y sincronizar asistencia.
5. No reconstruir controles de cámara/micrófono/participantes si el proveedor ofrece interfaz nativa completa.
6. Probar escritorio y móvil antes de abrir PR. No fusionar ni desplegar automáticamente.

## Decisión de esta fase

No se cambia todavía el proveedor ni se reemplaza código de producción. La opción Google Meet Embed SDK queda **en investigación**: hay evidencia oficial de que Google reconoce el SDK, pero no suficiente evidencia de acceso y soporte para implementar. No modificar `main`, producción, Supabase, formularios, programación, audiencias, permisos, notificaciones ni historial durante esta fase.

## Ajustes implementados en la rama de trabajo (sin desplegar)

Fecha: 2026-12-03

Se realizaron cambios acotados únicamente en la capa de controles de la videollamada de `app.js`:

- Los botones de micrófono y cámara consultan el estado actual de `localParticipant` de LiveKit antes de alternarlo, en lugar de depender exclusivamente de booleanos locales que pueden quedar desincronizados.
- La interfaz actualiza los estados de micrófono y cámara al recibir publicaciones/despublicaciones locales de pistas.
- Las dos entradas para compartir pantalla (menú principal y menú de opciones) ahora usan una única función de alternancia.
- El botón de compartir pantalla se bloquea mientras la operación está en curso para evitar dobles solicitudes.
- El estado y la etiqueta de compartir pantalla se actualizan a partir de las publicaciones reales de LiveKit, incluyendo cuando el usuario detiene la captura desde el control del navegador.
- Al terminar de compartir pantalla ya no se apaga y enciende automáticamente la cámara. Esa operación podía causar pantallas negras, solicitudes de permisos y estados inconsistentes. La rutina ahora conserva la pista de cámara que siga publicada y limpia la miniatura de pantalla compartida.

No se cambió el proveedor, la función de generación de tokens, la configuración de Supabase, las reglas de acceso, ni los flujos administrativos.

## Validación pendiente antes de cualquier integración

Los cambios están en la rama `work/live-training-native-controls`; **no están fusionados en `main` ni desplegados en producción**. No se ha afirmado que estén validados en navegador.

Lista de pruebas manuales requeridas en una revisión aislada antes de considerar un despliegue:

1. Escritorio Chromium: activar/desactivar micrófono y cámara varias veces; el icono, etiqueta y estado deben coincidir con LiveKit.
2. Escritorio Chromium: iniciar compartir pantalla, cancelar el selector, detener desde el navegador y detener desde Grayxon; no debe quedar una miniatura negra ni un estado “compartiendo” obsoleto.
3. Durante y después de compartir pantalla: comprobar que la cámara no se apaga ni solicita permisos otra vez.
4. Móvil compatible: verificar cámara/micrófono y comprobar que compartir pantalla solo se ofrece cuando el navegador/sistema lo soporta.
5. Dos participantes: confirmar que audio, vídeo, pantalla compartida, chat, lista de participantes y moderación siguen funcionando.
6. Salir y volver a entrar: verificar que no quedan pistas, miniaturas ni botones bloqueados.

Si una prueba falla, corregir solo la integración de llamada; no ampliar el alcance a programación, publicaciones, permisos, notificaciones, asistencia ni historial.
