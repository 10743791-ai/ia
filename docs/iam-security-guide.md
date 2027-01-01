# Guía de Identity and Access Management (IAM)

Esta guía integra en Infinall AI una referencia en español para aprender y diseñar controles de identidad y acceso. Es una guía de orientación; **no instala un proveedor IAM ni activa autenticación automáticamente**.

## Recurso original

- [Awesome IAM — kdeldycke/awesome-iam](https://github.com/kdeldycke/awesome-iam): catálogo comunitario de tecnologías, protocolos, herramientas y lecturas sobre Identity and Access Management.
- El repositorio original publica su contenido bajo **CC0 1.0 Universal**. Consulta su [licencia](https://github.com/kdeldycke/awesome-iam/blob/main/license) y el README original para la lista completa y actualizada.

## Áreas que debes cubrir

1. **Gestión de cuentas:** ciclo de vida de usuarios, grupos, roles y permisos.
2. **Autenticación:** contraseñas, MFA, passkeys, WebAuthn y OpenID Connect.
3. **Autorización:** RBAC (roles), ABAC (atributos) y ReBAC (relaciones).
4. **Identidades de máquina:** cuentas de servicio, certificados y credenciales de corta duración.
5. **Secretos y criptografía:** almacenamiento seguro de secretos, rotación de claves y gestión de certificados.
6. **Zero Trust:** verificar cada acceso y aplicar mínimo privilegio.
7. **Privacidad y confianza:** protección de datos, prevención de fraude y auditoría.

## Lista de comprobación para una aplicación

- [ ] Exigir MFA para cuentas administrativas.
- [ ] Aplicar mínimo privilegio y denegar por defecto.
- [ ] Separar identidad de usuario, cuenta y método de inicio de sesión.
- [ ] Guardar contraseñas con un algoritmo de hash moderno para contraseñas (Argon2id o equivalente), nunca en texto plano.
- [ ] Proteger sesiones y cookies con HTTPS, HttpOnly, Secure y SameSite apropiado.
- [ ] Rotar y revocar tokens y secretos; no guardarlos en el repositorio.
- [ ] Registrar eventos de autenticación y cambios de permisos sin almacenar contraseñas ni tokens.
- [ ] Probar autorización en el servidor para cada operación sensible; ocultar botones en la interfaz no es control de acceso.
- [ ] Tener un proceso de recuperación de cuenta resistente al abuso.
- [ ] Revisar periódicamente cuentas inactivas, permisos excesivos y credenciales de servicio.

## Cómo usar esta referencia

Empieza por el modelo de amenazas y los recursos del proyecto original. Elige un proveedor o biblioteca según el entorno, los requisitos de cumplimiento y el modelo de despliegue. No copies configuraciones de producción sin revisarlas y probarlas.

**Importante:** esta guía no certifica que una aplicación sea segura. Los controles deben implementarse en el backend, probarse y revisarse antes de producción.
