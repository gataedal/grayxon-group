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

## Google Meet: resultado de la comprobación documental

La documentación oficial actual presenta dos vías principales:
1. Meet REST API: crear/administrar espacios de reunión y consultar información de conferencias.
2. Meet Add-ons SDK: insertar la aplicación de Grayxon dentro de la interfaz de Google Meet.

Ninguna de esas dos vías equivale a insertar la interfaz nativa completa de una llamada de Google Meet dentro de Grayxon. Por tanto, no se debe implementar un iframe de Meet ni basar el producto en un supuesto SDK de llamada embebida sin una confirmación oficial de soporte y pruebas reales en escritorio y móvil.

Referencias oficiales:
- https://developers.google.com/workspace/meet/overview
- https://developers.google.com/workspace/meet/add-ons/guides/overview

## LiveKit: alternativa más alineada con el objetivo

LiveKit ofrece componentes prefabricados para videoconferencia, incluyendo `VideoConference`, `PreJoin` y `ControlBar`. Su aplicación oficial LiveKit Meet está construida con Next.js y React sobre esos componentes.

Referencias:
- https://docs.livekit.io/reference/components/react/concepts/building-blocks/
- https://docs.livekit.io/reference/components/react/component/videoconference/
- https://github.com/livekit-examples/meet

Limitación arquitectónica: los componentes prefabricados oficiales documentados son componentes React; no son un reemplazo directo de la UI actual en JavaScript vanilla. La aplicación Grayxon no tiene un proyecto React/build en la raíz. Para evitar una reescritura del portal, la opción más aislada sería una pequeña aplicación de sala separada (basada en LiveKit Meet/Components), servida bajo un subdominio o ruta dedicada e integrada visualmente en el portal. Esto requiere definir y probar el alojamiento antes de tocar la experiencia productiva.

## Arquitectura propuesta para la siguiente fase

1. Mantener Grayxon como sistema de administración, programación, publicación y audiencias.
2. Mantener `generate-livekit-token` como autoridad de autenticación y permisos; nunca incluir secretos LiveKit ni tokens de larga duración en URLs.
3. Sustituir únicamente el interior de la sala por una interfaz oficial/preconstruida de LiveKit, con controles estándar para cámara, micrófono, compartir pantalla, participantes y salida.
4. Mantener la capa de integración con Grayxon para registrar entrada/salida y sincronizar el estado de asistencia, sin recrear controles de llamada.
5. Asegurar comunicación segura entre el portal y la sala aislada (orígenes permitidos, validación estricta de mensajes y transferencia segura de credenciales).
6. Validar en navegador de escritorio y móvil: permisos de cámara/micrófono, audio, compartir pantalla, reconexión, salida, anfitrión, invitado, dos dispositivos con una cuenta y retorno al portal.
7. Solo después de completar pruebas y revisar el diff, abrir PR para revisión. No fusionar ni desplegar automáticamente.

## Decisión de esta fase

No se cambia todavía el proveedor ni se reemplaza código de producción. Google Meet no queda validado como una experiencia de llamada embebida nativa en Grayxon. La ruta técnica más prometedora es conservar LiveKit como transporte y reemplazar la interfaz personalizada por la UI oficial de LiveKit en una sala aislada. Antes de implementar esa sala hace falta confirmar dónde se alojará y cómo se integrará de forma segura con el token existente.
