# Investigación: Google Meet Embed SDK Web para Grayxon

Fecha: 2026-12-03
Rama: `work/live-training-native-controls`

## Objetivo

Determinar si Grayxon puede insertar la experiencia nativa de Google Meet dentro del portal, sin abrir otra pestaña, sin reconstruir los controles de llamada y sin contratar un servicio adicional por minutos.

## Hallazgo confirmado en documentación oficial

1. Las notas oficiales de Google Workspace del 11 de agosto de 2023 mencionan expresamente **Meet Embed SDK Web** y describen que:
   - Cualquier dominio podía insertar Meet sin allowlist.
   - Ya no era necesario proporcionar `accessToken`; Meet mostraba su propio diálogo de consentimiento.
   - Los usuarios anónimos podían entrar indicando un nombre.
   - Las notas mencionan la clase `MeetApp`.

   Fuente: https://developers.google.com/workspace/release-notes

2. La referencia oficial actual de Google Meet REST API mantiene el campo `SpaceConfig.entryPointAccess`. Sus valores incluyen:
   - `ALL`: se permiten todos los puntos de entrada.
   - `CREATOR_APP_ONLY`: solo pueden entrar puntos de entrada pertenecientes al proyecto de Google Cloud que creó el espacio. La descripción menciona expresamente Meet Embed SDK Web y los SDK móviles.

   Fuente: https://developers.google.com/workspace/meet/api/reference/rest/v2/spaces

Esto confirma que Google todavía reconoce el Embed SDK en su modelo de acceso a espacios. **No confirma por sí solo que el SDK web esté disponible para nuevos proyectos ni que pueda usarse en producción.**

## Bloqueo de documentación y disponibilidad

- La documentación principal actual de Google presenta Meet Add-ons SDK y Meet REST API; no ofrece una guía vigente del Embed SDK Web.
- El enlace histórico de inicio/documentación del Embed SDK parece devolver 404.
- Una consulta publicada en el foro oficial de Google Workspace Developers el 26 de octubre de 2026 pregunta si el SDK sigue disponible, cómo se obtiene acceso, si permite uso comercial/producción y qué costos o límites tiene. La consulta encontrada no contiene una respuesta oficial que resuelva esas preguntas.

Fuente de la consulta: https://discuss.google.dev/t/meet-embed-sdk-web-current-access-production-availability-and-pricing/408526

## Diferencias que no deben confundirse

- **Meet Embed SDK Web:** la tecnología que potencialmente inserta la propia experiencia de llamada Meet dentro de una aplicación externa.
- **Meet REST API:** crea y administra espacios y permite consultar datos de conferencias; no muestra la interfaz de videollamada.
- **Meet Add-ons SDK:** inserta aplicaciones de terceros dentro de Meet; no inserta Meet dentro de Grayxon.
- **Meet Media API:** no es una alternativa para construir la sala; Google anunció que sus endpoints se apagarán el 15 de enero de 2027.

## Decisión técnica actual

**No implementar todavía.** No crear un iframe manual a `meet.google.com`, no inventar URLs o nombres de paquetes del SDK, ni integrar un script no verificado.

Antes de desarrollar un prototipo se necesita una de estas evidencias:
1. Documentación vigente o confirmación escrita de Google que indique cómo habilitar y cargar Meet Embed SDK Web para un proyecto nuevo.
2. Confirmación de que está permitido para uso de producción con participantes externos.
3. Condiciones de precio, cuotas, límites y requisitos de Google Workspace / Google Cloud.
4. Una muestra oficial o un paquete/script verificable que permita construir una prueba aislada.

## Alcance protegido de Grayxon

La investigación y cualquier prototipo futuro deben permanecer aislados en esta rama. No modificar:
- Formulario de creación y edición de entrenamientos.
- Programación, publicación, audiencias y permisos.
- Notificaciones.
- Historial, asistencia ni reglas de acceso.
- Otras secciones del portal.

No modificar `main`, no desplegar Edge Functions ni migraciones, no cambiar configuración de Supabase ni producción.

## Próximo paso seguro

Solicitar confirmación a Google Workspace Developers sobre disponibilidad, acceso, soporte de producción, usuarios externos, navegadores y costos del Embed SDK Web. En paralelo, mantener la evaluación de integración en pausa hasta recibir una respuesta verificable.