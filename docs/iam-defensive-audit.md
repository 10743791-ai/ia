# Laboratorio defensivo de políticas AWS IAM

El proyecto [BishopFox/iam-vulnerable](https://github.com/BishopFox/iam-vulnerable) demuestra configuraciones IAM deliberadamente débiles en una cuenta de laboratorio aislada. Este repositorio no despliega ese entorno ni reproduce sus rutas de escalada. Añade en cambio un analizador local, estático y de solo lectura para documentos de política JSON.

## Alcance y seguridad

- Lee un archivo JSON local proporcionado por el usuario.
- No se conecta a AWS y no solicita ni lee credenciales.
- No crea, modifica ni elimina recursos.
- No ejecuta Terraform, AWS CLI ni acciones de explotación.
- Detecta algunos patrones de permisos excesivamente amplios; no evalúa políticas efectivas, SCP, límites de permisos, políticas de sesión ni todas las condiciones.

## Uso

Prepara una política JSON de ejemplo y ejecuta:

~~~bash
python labs/iam_policy_audit.py ruta/a/policy.json
~~~

Para obtener un informe procesable:

~~~bash
python labs/iam_policy_audit.py ruta/a/policy.json --json
~~~

## Patrones que señala

- Allow con Action "*" y Resource "*".
- Acciones comodín como "iam:*".
- Resource "*" en declaraciones Allow.
- Algunas acciones IAM sensibles, como PassRole, Attach*, Put* y cambios de versiones de políticas.
- NotAction, que se marca para revisión manual porque el alcance efectivo requiere interpretación cuidadosa.

La presencia de Condition se indica en el resultado, pero la herramienta no evalúa si la condición hace seguro el permiso.

## Interpretación

- **CRITICAL:** combinación de comodín en acciones y recursos.
- **HIGH:** acciones comodín, permisos IAM sensibles sobre todos los recursos o NotAction para revisión.
- **MEDIUM:** recursos comodín o acciones sensibles con alcance más acotado.

Los niveles son señales de priorización, no una certificación ni una prueba de explotabilidad. Revisa el contexto, los ARN, las condiciones, la identidad y los permisos efectivos antes de corregir.

## Remediación recomendada

- Sustituye comodines por acciones específicas.
- Restringe Resource a ARN concretos cuando el servicio lo admita.
- Usa Condition cuando corresponda y prueba que no bloquee tareas legítimas.
- Separa roles de ejecución, despliegue y administración.
- Revisa periódicamente permisos no utilizados y elimina los que sobren.
- Valida los cambios en un entorno de prueba autorizado.

## Referencia

[BishopFox/iam-vulnerable](https://github.com/BishopFox/iam-vulnerable) publica código bajo MIT y recomienda expresamente usar una cuenta AWS de laboratorio sin recursos productivos. Esta integración no importa su infraestructura Terraform ni sus configuraciones vulnerables.
