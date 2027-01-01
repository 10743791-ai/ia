# Guía de integración de chat seguro con Matrix

Esta guía toma como referencia las funciones de un cliente Matrix de terminal como [iamb](https://github.com/ulyssa/iamb): salas, hilos, perfiles, notificaciones, atajos y cifrado de extremo a extremo. No incorpora ni copia su código fuente. iamb publica su proyecto bajo Apache-2.0; consulta su licencia y avisos originales antes de reutilizar cualquier archivo.

## Qué aporta Matrix

Matrix es un protocolo abierto para comunicación federada. Una aplicación puede conectarse a un homeserver, sincronizar eventos, mostrar salas y conversaciones, y enviar mensajes. Consulta la [especificación oficial](https://spec.matrix.org/).

## Arquitectura recomendada

1. **Cliente:** interfaz web, móvil o terminal; mantiene la sesión y presenta salas, mensajes e hilos.
2. **SDK oficial:** usa un SDK Matrix mantenido para autenticación, sincronización, eventos y cifrado.
3. **Homeserver:** recibe y distribuye eventos entre usuarios y servidores federados.
4. **Almacenamiento local:** protege tokens y estado de sesión con el almacén seguro del sistema operativo.
5. **Servicios opcionales:** notificaciones, búsqueda local y carga de archivos, con permisos explícitos.

## Lista de seguridad

- Usa SDK Matrix oficial/mantenido; no implementes criptografía propia.
- Activa E2EE en salas sensibles y verifica dispositivos/identidades según la experiencia del SDK.
- Guarda tokens y claves en el almacén seguro del sistema; nunca en el repositorio, logs o URLs.
- Aplica mínimo privilegio a permisos, invitaciones, bots y tokens de acceso.
- Valida tamaño y tipo de archivos; limita tasas y evita renderizar HTML no confiable.
- Protege las notificaciones para no filtrar contenido sensible en pantallas bloqueadas.
- Maneja rotación/revocación de sesiones, cierre de sesión y pérdida de dispositivo.
- Explica limitaciones: metadatos, dispositivos no verificados y copias de seguridad afectan la privacidad.
- Prueba sincronización interrumpida, reconexión, duplicados de eventos y cambios de membresía.
- No registres mensajes, claves, códigos de recuperación ni tokens en telemetría.

## Flujo mínimo

~~~text
Inicio de sesión
    -> SDK Matrix
    -> sincronizar salas y eventos
    -> verificar estado de cifrado/dispositivos
    -> mostrar mensajes e hilos
    -> enviar mensaje mediante SDK
    -> actualizar estado y notificaciones
~~~

E2EE protege el contenido frente al servidor cuando se configura correctamente, pero no oculta necesariamente metadatos como la existencia de salas, miembros o actividad. La seguridad también depende del dispositivo y de la gestión de claves.

## Alcance de este repositorio

La integración actual es una guía de arquitectura, no un cliente Matrix funcional ni una implementación criptográfica. Para desarrollar una aplicación real, el siguiente paso es elegir plataforma y SDK compatible, definir el modelo de amenazas y revisar la documentación de [Matrix](https://matrix.org/docs/).

## Referencias

- [iamb — cliente Matrix de terminal](https://github.com/ulyssa/iamb)
- [Licencia Apache 2.0 de iamb](https://github.com/ulyssa/iamb/blob/main/LICENSE)
- [Especificación Matrix](https://spec.matrix.org/)
- [Documentación Matrix](https://matrix.org/docs/)
- [gabrielschade/IA — ejemplos educativos de clasificación y clustering](https://github.com/gabrielschade/IA)

El repositorio gabrielschade/IA no presenta un archivo de licencia en su raíz. Por ello, esta integración no copia su código ni sus datasets: implementa los conceptos de forma independiente.
