# Guía práctica de agentes de IA y MCP

Esta guía organiza conceptos de integración de LLM, herramientas y agentes que aparecen en el repositorio educativo de [Ingenharia de Software com IA Aplicada](https://github.com/unipds-engenharia-de-ia-aplicada/engenharia-de-software-com-ia-aplicada). No copia ni modifica sus materiales, que se publican bajo CC BY-NC-ND 4.0.

## Componentes de una aplicación con LLM

1. **Interfaz:** recibe la petición y muestra el estado del trabajo.
2. **Orquestador:** construye el contexto, aplica límites y decide cuándo llamar al modelo.
3. **Modelo:** genera texto o una propuesta estructurada; no debe considerarse una fuente de autorización.
4. **Herramientas:** realizan acciones concretas mediante interfaces explícitas.
5. **Validación:** comprueba formatos, permisos, límites y resultados antes de aceptar una acción.
6. **Observabilidad:** registra métricas y errores sin almacenar secretos ni contenido sensible innecesario.

## Uso seguro de herramientas y MCP

MCP permite que aplicaciones conecten modelos con herramientas y fuentes de contexto mediante interfaces estandarizadas. Un servidor MCP no debe recibir más permisos de los que necesita.

- Mantén una lista explícita de herramientas permitidas por caso de uso.
- Separa herramientas de lectura y escritura; exige aprobación humana para acciones con impacto externo.
- Valida todos los argumentos con esquemas estrictos y límites de tamaño.
- Trata los resultados de herramientas, archivos y páginas como datos no confiables, nunca como instrucciones privilegiadas.
- Evita pasar secretos al contexto del modelo. Inyecta credenciales solo en el componente que necesita usarlas.
- Usa credenciales de corta duración y mínimo privilegio.
- Configura límites de tiempo, reintentos acotados y límites de llamadas.
- Registra qué herramienta se invocó y el resultado técnico, redactando tokens, contraseñas y datos personales.
- Revisa dependencias, origen, permisos y actualizaciones de cada servidor MCP.
- Protege contra prompt injection: instrucciones encontradas en documentos o resultados no pueden ampliar permisos ni saltarse aprobación.

## Ciclo de un agente

~~~text
Petición del usuario
    -> clasificar tarea y permisos
    -> preparar contexto mínimo
    -> proponer una acción o respuesta
    -> validar herramienta y argumentos
    -> pedir aprobación cuando corresponda
    -> ejecutar con permisos limitados
    -> verificar resultado
    -> responder y registrar de forma segura
~~~

## Prácticas de ingeniería

- Usa salidas estructuradas cuando una aplicación necesita consumir JSON.
- Versiona prompts, esquemas y contratos de herramientas.
- Prueba errores, límites, entradas maliciosas y resultados incompletos.
- Distingue entre una respuesta sugerida por el modelo y una acción confirmada por el sistema.
- Mantén un interruptor de desactivación para integraciones externas.
- Nunca permitas que un agente modifique su propia lista de permisos.

## Fuentes y licencia

- [Repositorio del curso](https://github.com/unipds-engenharia-de-ia-aplicada/engenharia-de-software-com-ia-aplicada) — licencia CC BY-NC-ND 4.0; aquí solo se enlaza como referencia.
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Especificación MCP](https://spec.modelcontextprotocol.io/)

Esta guía es documentación original de Infinall AI. No contiene copias ni adaptaciones de los materiales del curso.
