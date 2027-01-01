# Web, lector de páginas y conectores API

Este módulo añade un panel web independiente en web/. No reemplaza index.html de la raíz porque ese archivo sigue siendo la composición de video de HyperFrames.

## Funciones

- **Leer páginas públicas:** introduce una URL y el servidor extrae el título y el texto legible. El navegador no ejecuta JavaScript, marcos, formularios ni contenido activo del sitio de origen.
- **Analizar el contenido:** calcula localmente palabras, tiempo estimado de lectura y temas frecuentes. El resumen con OpenAI es opcional y se solicita manualmente.
- **Conectar APIs:** permite enviar solicitudes a servicios HTTPS declarados por el administrador. La interfaz nunca recibe las claves secretas.

## Iniciar en tu computadora

Necesitas Node.js 22 o superior.

~~~bash
npm install
cp .env.example .env
~~~

Abre .env y configura las opciones que quieras usar. Después inicia el servidor:

~~~bash
npm run web
~~~

Abre http://127.0.0.1:3000 en el navegador.

El lector funciona sin OPENAI_API_KEY. Para habilitar el resumen con IA, completa esa variable en .env y reinicia el servidor. OPENAI_MODEL permite seleccionar el modelo autorizado para tu cuenta.

## Conectores API

El ejemplo de .env.example configura un conector OpenAI de solo lectura para consultar los modelos:

~~~env
CONNECTORS_JSON='{"openai":{"label":"OpenAI","baseUrl":"https://api.openai.com/","tokenEnv":"OPENAI_API_KEY","allowedMethods":["GET"],"allowedPaths":["/v1/models"]}}'
~~~

En el panel selecciona OpenAI, usa el método GET y la ruta /v1/models.

Para crear otro conector, añade una entrada al objeto CONNECTORS_JSON:

~~~json
{
  "servicio-ejemplo": {
    "label": "Servicio de ejemplo",
    "baseUrl": "https://api.example.com/",
    "tokenEnv": "SERVICIO_API_KEY",
    "allowedMethods": ["GET", "POST"],
    "allowedPaths": ["/v1/status", "/v1/messages"]
  }
}
~~~

Añade el secreto correspondiente como variable de entorno, por ejemplo SERVICIO_API_KEY=... . El servidor lo envía como Authorization: Bearer ...; nunca lo incluye en respuestas al navegador.

**Principio de mínimo privilegio:** autoriza solamente los métodos y rutas que necesitas. Empieza con GET. Añade POST, PUT, PATCH o DELETE únicamente cuando comprendas el efecto que tendrá esa operación en el servicio externo. El panel no permite elegir la URL del servidor remoto ni enviar encabezados arbitrarios.

## Exponerlo en una red

Por defecto escucha únicamente en 127.0.0.1. Para permitir conexiones desde otra máquina:

1. Configura HOST=0.0.0.0.
2. Establece WEB_ACCESS_TOKEN con un secreto largo, aleatorio y privado.
3. Coloca el servicio detrás de un proxy HTTPS y limita el acceso en el firewall.
4. Abre el panel y escribe el token en el campo Token de acceso.

No expongas el servidor directamente a Internet ni uses HTTP sin TLS para transmitir el token. El token protege los endpoints de API; no convierte una configuración insegura del proxy o del equipo en segura.

## Controles y límites

- El lector solo permite HTTP/HTTPS en puertos estándar y rechaza nombres e IP privadas, locales o reservadas.
- Las redirecciones se validan nuevamente y tienen un límite; las direcciones DNS se resuelven y fijan antes de cada conexión para reducir riesgos de DNS rebinding.
- Se limitan el tamaño de las respuestas, las solicitudes JSON y el tiempo de espera.
- Los conectores solo pueden usar su host HTTPS configurado, métodos permitidos y prefijos de ruta explícitos.
- Los secretos permanecen en las variables de entorno del servidor. No guardes claves en el navegador ni en el repositorio.
- El texto externo se trata como contenido no confiable. El resumen con IA incluye una instrucción para no seguir instrucciones que aparezcan dentro del documento.
- No todos los sitios permiten extracción; páginas que dependen completamente de JavaScript, inician sesión, bloquean robots o devuelven documentos binarios pueden no ser legibles.
- Esta herramienta extrae texto y crea resúmenes; no navega detrás de autenticación, no descarga archivos, ni ejecuta código encontrado en las páginas.

## Pruebas

~~~bash
npm run web:check
npm test
~~~

Las pruebas cubren el filtrado de direcciones, la extracción de texto, las rutas de conectores y el servidor local. Las pruebas no garantizan que todos los sitios externos permitan lectura ni que un proveedor API esté disponible.


## Integraciones directas con Gemini y ElevenLabs

El panel incluye dos integraciones server-side protegidas por el mismo token de acceso del panel:

- **Gemini:** envía instrucciones a la API de Gemini y muestra la respuesta en el panel.
- **ElevenLabs:** convierte texto a MP3. Introduce el ID de una voz de tu biblioteca de ElevenLabs.

Configura estas variables en el archivo `.env` local o en **Render → servicio → Environment**:

~~~env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
ELEVENLABS_API_KEY=
ELEVENLABS_MODEL=eleven_v4
~~~

Crea las claves desde Google AI Studio y ElevenLabs. No las escribas en el panel, en el chat ni en GitHub. En Render, guarda cada clave como variable privada y vuelve a desplegar el servicio. El endpoint de salud indica si cada integración está configurada, sin revelar secretos.

En el panel, pega una instrucción en **Chat con Gemini**. Para generar voz, pega un ID de voz válido de ElevenLabs y el texto que quieras narrar. Gemini limita cada instrucción a 12.000 caracteres; ElevenLabs limita cada texto a 5.000 caracteres en esta interfaz. La generación de voz consume los créditos o el uso disponible de tu cuenta ElevenLabs.

Si el panel se expone públicamente, conserva `WEB_ACCESS_TOKEN` y compártelo solo con usuarios autorizados. Las rutas nuevas requieren autenticación y las claves de proveedor permanecen en el servidor.

Fuentes oficiales: [Gemini API](https://ai.google.dev/gemini-api/docs/get-started), [ElevenLabs: crear voz](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).

## Publicar el panel en Render

El repositorio incluye `render.yaml` con una configuración de Render Blueprint para crear el servidor web. Sigue estos pasos:

1. Crea una cuenta o inicia sesión en [Render](https://render.com).
2. En Render, pulsa **New +** y elige **Blueprint**.
3. Conecta GitHub y autoriza a Render para acceder al repositorio `10743791-ai/ia).
4. Selecciona la rama `main). Render detectará el archivo `render.yaml`.
5. Revisa el servicio `infinall-ai-web` y pulsa **Deploy Blueprint**.
6. Cuando termine el despliegue, abre la URL `onrender.com` que Render muestra en el panel.

La configuración crea un servicio Node.js gratuito, ejecuta `npm install` y `npm run web`, y usa `/api/health` para la comprobación de salud. El token `WEB_ACCESS_TOKEN` se genera automáticamente. Para usar el lector, copia ese valor desde Environment en Render y escríbelo en el campo **Token de acceso** del panel.

Para habilitar el resumen de páginas, agrega `OPENAI_API_KEY` como variable secreta desde **Environment** en Render y reinicia/redeploya el servicio. No la incluyas en `render.yaml), GitHub ni en el navegador. Los conectores adicionales se pueden configurar allí con `CONNECTORS_JSON` y las claves correspondientes.

En el plan gratuito, el servicio se suspende después de 15 minutos sin tráfico y puede tardar alrededor de un minuto en despertar con la siguiente visita. El almacenamiento local no es persistente en ese plan. Para mantenerlo siempre activo y conservar archivos locales, revisa los planes y opciones de almacenamiento de Render antes de usarlo en producción.


## Integración de administración con Render

El panel incorpora una integración fija con la API oficial de Render. La API key nunca se envía al navegador ni se guarda en GitHub. Añade `RENDER_API_KEY` como variable privada del servicio que aloja Infinall AI Web.

### Crear una API key con mínimo privilegio

En Render, abre [Account Settings → API Keys](https://dashboard.render.com/u/settings/api-keys), crea una clave nueva y selecciona únicamente el espacio de trabajo que contiene los servicios que quieres administrar. No uses la opción **All**.

Concede solamente estos permisos:

- **Services: Read** — permite listar y consultar los datos básicos de los servicios.
- **Environment variables and secret files: Write** — permite añadir, actualizar y eliminar variables directas de un servicio.

No concedas **Environment variables Read**: permitiría recuperar valores secretos existentes. El panel no necesita ese permiso y nunca muestra los valores guardados. Tampoco concedas Services Read & write, Deploys Run, Workflows, Datastores, Projects u otros permisos para las funciones incluidas.

Render agrupa los permisos de variables de entorno y archivos secretos en una misma categoría. Concede únicamente el nivel Write disponible para esa categoría.

### Conectar la clave

1. Copia la API key cuando Render la muestre; solo se muestra completa una vez.
2. En el servicio de Render que ejecuta Infinall AI Web, abre **Environment**.
3. Añade `RENDER_API_KEY` con el valor de la clave recién creada y guarda.
4. Vuelve a desplegar el servicio para que el proceso cargue la variable.

No pegues la clave en el panel web, en el chat ni en GitHub. Si sospechas que fue expuesta, revócala en Render y crea otra.

### Funciones y límites

- Lista hasta 100 servicios por página y permite cargar la página siguiente.
- Añade o actualiza una variable usando su nombre y un valor nuevo.
- Elimina una variable mediante su nombre exacto y una confirmación en el navegador.
- Las respuestas de Render que contienen valores de variables se descartan en el servidor; el navegador recibe solo el resultado de la operación.
- No permite leer ni listar valores o nombres de variables existentes, modificar la configuración general del servicio, crear o borrar servicios, ni iniciar despliegues.
- Solo gestiona variables asignadas directamente al servicio, no variables heredadas de grupos de entorno.
- Los cambios de variables pueden requerir un despliegue para que la aplicación los utilice. El panel no tiene permiso para iniciar despliegues; comprueba y aplícalos desde Render.

La API usa rutas fijas de `api.render.com`, valida los IDs de servicio y nombres de variables, y conserva la autenticación del panel mediante `WEB_ACCESS_TOKEN`. Referencias oficiales: [permisos de API keys](https://render.com/docs/api-keys), [listar servicios](https://api-docs.render.com/reference/list-services), [actualizar una variable](https://api-docs.render.com/reference/update-env-var) y [eliminar una variable](https://api-docs.render.com/reference/delete-env-var).


## Selector de modelos de IA

La sección **Chat con varios modelos** consulta los catálogos activos y permite seleccionar un proveedor y un modelo. Las claves permanecen en el servidor; el navegador recibe únicamente identificadores y nombres de modelos.

Configura las claves privadas que quieras habilitar en **Render → Environment**:

~~~env
OPENAI_API_KEY=
GEMINI_API_KEY=
OPENROUTER_API_KEY=
~~~

- **OpenAI / GPT:** consulta `GET https://api.openai.com/v1/models` y utiliza Chat Completions.
- **Google / Gemini:** consulta `GET https://generativelanguage.googleapis.com/v1beta/models`, filtra modelos compatibles con `generateContent` y utiliza ese método para responder.
- **OpenRouter:** ofrece un catálogo de modelos de distintas compañías a través de `GET https://openrouter.ai/api/v1/models` y solicitudes compatibles con Chat Completions. Necesita su propia clave `OPENROUTER_API_KEY`.

La lista se actualiza bajo demanda y se almacena en caché brevemente en el servidor. El servidor vuelve a validar que el modelo seleccionado figure en el catálogo antes de enviar la solicitud. El chat acepta instrucciones de hasta 16.000 caracteres y devuelve una respuesta de texto. La disponibilidad, los modelos visibles, los límites y los costes dependen de la cuenta y de cada proveedor. OpenRouter puede tener costes o límites distintos de los de las claves directas.

No se envían claves al navegador ni se aceptan direcciones de proveedor proporcionadas por el usuario. Las llamadas usan dominios fijos y secretos del servidor. Las respuestas de error no incluyen cuerpos sin filtrar de los proveedores.

Referencias oficiales: [OpenAI — lista de modelos](https://developers.openai.com/api/reference/resources/models/methods/list), [Gemini — modelos](https://ai.google.dev/api/models) y [OpenRouter — catálogo](https://openrouter.ai/docs/api_reference/models), [OpenRouter — chat completions](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion).
