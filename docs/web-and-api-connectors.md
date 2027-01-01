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
3. Opcionalmente, configura IP_ALLOWLIST_CIDRS con redes IPv4 en formato CIDR separadas por comas (por ejemplo: 74.220.48.0/24,74.220.56.0/24). Si se configura, solo esas redes podrán abrir el panel y usar sus API; /api/health queda disponible para la comprobación de Render.
4. En Render, el servidor valida la IP indicada por CF-Connecting-IP. No uses X-Forwarded-For como prueba de identidad, porque puede ser falsificado si no se valida la cadena de proxies.
5. Coloca el servicio detrás de HTTPS y limita el acceso adicionalmente en el firewall cuando sea posible.
6. Abre el panel y escribe el token en el campo Token de acceso.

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
