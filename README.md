# Infinall AI — AI Text-to-Video Pipeline

An end-to-end AI video generation pipeline that converts a plain-language video brief into a structured plan, generates the required visual assets, builds a HyperFrames composition, verifies it, repairs it if needed, and renders a final MP4.

The goal is a complete text-to-video workflow where the user only needs to provide a natural-language brief.

---

## Pipeline

```text
Plain-language video brief
        ↓
     GPT-5.5
        ↓
    plan.json
        ↓
   GPT-Image-2
        ↓
  Generated assets
        ↓
HyperFrames composition
        ↓
  Verification gate
        ↓
  Repair if needed
        ↓
 HyperFrames render
        ↓
 renders/final.mp4
```

The pipeline is orchestrated automatically by `src/pipeline.js`.

---

## Features

- Plain-language text-to-video input from the terminal
- GPT-5.5-powered structured video planning
- Persistent `plan.json` planning artifact
- GPT-Image-2 visual asset generation
- Programmatic HyperFrames composition generation
- HyperFrames verification gate
- Automatic GPT-5.5 repair loop when verification fails
- Up to 3 automatic repair attempts
- Automatic HyperFrames MP4 rendering
- Final output written to `renders/final.mp4`
- Intermediate plans, assets, and verification results stored as inspectable artifacts

---

## Requirements

Before running the project, make sure the following are installed:

- Node.js
- npm
- Git
- An OpenAI-compatible API key with access to the models used by the project

HyperFrames is executed through `npx`, so a global HyperFrames installation is not required.

---

## Installation

Clone the repository:

```bash
git clone https://github.com/10743791-ai/ia.git
```

Enter the project directory:

```bash
cd infinall_ai
```

Install the Node.js dependencies:

```bash
npm install
```

---

## Environment Variables

Create a `.env` file in the project root:

```bash
touch .env
```

Add the API key:

```env
OPENAI_API_KEY=your_api_key_here

# Optional: set only when intentionally using a trusted OpenAI-compatible provider.
# OPENAI_BASE_URL=https://your-provider.example/v1
```

The API key is loaded through the environment and is not hard-coded into the source code. The official OpenAI endpoint is used by default. Set OPENAI_BASE_URL only when you intentionally use a trusted OpenAI-compatible provider; your key will be sent to that provider.

**Do not commit `.env` to Git.**

---

## Tests

Run the plan-validation test suite with:

```bash
npm test
```

The tests cover valid plans, timing gaps, duration mismatches, invalid dimensions, malformed elements, and duplicate scene IDs (`test/plan-validation.test.js`), as well as the web panel (`test/web-server.test.js`: address validation, text extraction, connector path safety, health check and access token), the Render administration routes (`test/render-admin.test.js`) and the multi-model catalog/chat endpoints (`test/models.test.js`).

---

## Running the Complete Pipeline

The main entry point is:

```bash
node src/pipeline.js "YOUR VIDEO BRIEF"
```

For example:

```bash
node src/pipeline.js "Create a 10 second vertical video explaining why drinking water is important. Make it clean, modern, and energetic."
```

The pipeline automatically performs the entire workflow.

---

## How the Pipeline Works

### 1. Plain-Language Brief

The user provides a natural-language description of the video.

Example:

```text
Create a 12 second vertical video explaining why drinking water is important.
Make it clean, modern, and energetic.
```

No manual scene construction is required from the user.

### 2. GPT-5.5 Planning

The brief is passed to GPT-5.5 by `src/planner.js`.

GPT-5.5 converts the brief into a structured planning artifact. The plan describes the intended video, including information such as:

- Video duration
- Aspect ratio
- Scene count
- Scene timing
- Scene content
- Text content
- Visual direction
- Motion intent
- Required visual elements

The resulting plan is written to:

```text
plan.json
```

This makes the planning stage an explicit and inspectable artifact rather than a hidden prompt chain.

### 3. GPT-Image-2 Asset Generation

The pipeline examines the structured plan for elements that require generated imagery.

`src/assets.js` uses GPT-Image-2 to generate the required visual assets.

Generated assets are saved under:

```text
assets/
```

The generated asset paths are also associated with their corresponding elements in `plan.json`.

If an identical asset already exists, the pipeline can reuse it instead of unnecessarily generating it again.

### 4. HyperFrames Composition Generation

`src/generator.js` reads the structured `plan.json` and generates the HyperFrames composition.

The generated composition is written to:

```text
index.html
```

This composition contains the visual structure required by the plan, including elements such as:

- Text
- Shapes
- Cards
- Icons
- Generated imagery
- Layout
- Timing
- Motion

HyperFrames is responsible for turning this composition into the actual video frames during rendering.

### 5. HyperFrames Verification Gate

Before the final video is produced, the pipeline runs the HyperFrames verification gate.

The equivalent HyperFrames command is:

```bash
npx --yes hyperframes@0.8.27 check . --json
```

The verification checks the generated composition for issues across areas including:

- Lint
- Runtime
- Layout
- Motion
- Contrast

Verification results are saved under:

```text
verification/
```

For example:

```text
verification/check-1.json
```

The pipeline only proceeds to rendering when the verification gate passes.

### 6. Automatic Self-Repair

If the verification gate fails, the pipeline does not simply ignore the errors.

The detected verification findings are collected by `src/pipeline.js`. Those issues are passed to GPT-5.5 through the repair workflow. GPT-5.5 generates concrete repair instructions, which are saved to:

```text
repair.json
```

The composition is then regenerated and verified again. The pipeline allows up to 3 repair attempts.

The workflow is therefore:

```text
Verification fails
        ↓
   Collect issues
        ↓
GPT-5.5 analyzes issues
        ↓
Generate repair instructions
        ↓
Regenerate composition
        ↓
Run HyperFrames verification again
```

If verification continues to fail after the maximum number of repair attempts, the pipeline stops instead of falsely declaring success.

### 7. HyperFrames MP4 Rendering

Once the HyperFrames verification gate passes, the pipeline automatically calls HyperFrames to render the composition.

The rendering command used by the pipeline is equivalent to:

```bash
npx --yes hyperframes@0.8.27 render . --output renders/final.mp4
```

The final video is written to:

```text
renders/final.mp4
```

A successful run ends with a message similar to:

```text
🎉 End-to-end pipeline complete.
🎬 Video: renders/final.mp4
```

The resulting file is the actual rendered MP4 generated from the HyperFrames composition.

---

## Example End-to-End Run

Run:

```bash
node src/pipeline.js "Create a 10 second vertical video explaining why drinking water is important. Make it clean, modern, and energetic."
```

The system performs:

```text
🧠 Generate planning artifact
        ↓
🖼️ Generate visual assets
        ↓
🎞️ Generate HyperFrames composition
        ↓
🔍 Run verification
        ↓
🔧 Repair if verification fails
        ↓
🎥 Render final MP4
```

The final output is:

```text
renders/final.mp4
```

---

## Project Structure

```text
infinall_ai/
├── src/
│   ├── plan-validation.js
│   ├── pipeline.js
│   ├── planner.js
│   ├── assets.js
│   └── generator.js
├── web/
│   ├── index.html        # Dashboard del panel web
│   ├── app.js            # Lector, análisis y conectores API
│   ├── models.js         # Catálogo y chat de modelos multiplataforma
│   ├── render-admin.js   # Administración de servicios Render
│   └── styles.css
├── test/                 # Tests Node.js (planner, server, render, models)
├── labs/                 # Laboratorios educativos en Python
├── docs/                 # Guías (IAM, x86, MCP, memoria, LiDAR, etc.)
├── assets/               # Generated visual assets (ignorado por Git)
├── verification/         # HyperFrames verification results (ignorado por Git)
├── renders/              # Rendered MP4 output (ignorado por Git)
├── plan.json             # Planning artifact (generado; revisable)
├── hyperframes.json
├── meta.json
├── index.html            # Composición HyperFrames (generada)
├── package.json
├── package-lock.json
├── server.js             # Panel web y conectores API
└── .gitignore
```




---

## Laboratorios de matemáticas y mapas térmicos

El repositorio incluye dos herramientas educativas independientes en `labs/`:

- **Matemáticas:** calculadora de expresiones con AST y funciones permitidas; no ejecuta código arbitrario.
- **Mapas térmicos 2D:** simulación estacionaria por diferencias finitas/Jacobi con exportación a CSV y SVG.

Consulta [labs/README.md](labs/README.md) para instalación, ejemplos y limitaciones físicas.

Comandos (Python 3.10+):

```bash
npm run labs:math
npm run labs:thermal
npm run labs:test
```


---

## Seguridad de identidad y acceso (IAM)

Se añadió una guía en español sobre autenticación, autorización, MFA, Zero Trust, identidades de máquina y protección de secretos.

Consulta [docs/iam-security-guide.md](docs/iam-security-guide.md). También incluye una lista de comprobación básica para revisar controles de acceso.

Recurso comunitario de referencia: [Awesome IAM](https://github.com/kdeldycke/awesome-iam), publicado bajo CC0 1.0 Universal. La guía enlaza al catálogo original para mantener la lista completa y actualizada.

## Arquitectura x86 / IA-32 e Intel 64

Se añadió una guía en español para estudiar registros de control, CPUID, MSR, paginación, descriptores, APIC y virtualización Intel VMX.

Consulta [docs/x86-architecture-guide.md](docs/x86-architecture-guide.md). La guía enlaza al proyecto original [ia32-doc](https://github.com/ia32-doc/ia32-doc) y a los manuales oficiales de Intel. Es documentación educativa: no instala ni ejecuta código de bajo nivel.


---

## Inteligencia artificial clásica y aprendizaje

Se añadieron laboratorios originales para estudiar algoritmos clásicos sin dependencias externas:

- Búsqueda BFS, DFS, coste uniforme y A*.
- Minimax con poda alfa-beta para tres en raya.
- Perceptrón binario y Q-learning en una cuadrícula.
- Clasificación de sentimientos con Naive Bayes y agrupamiento K-means.

Consulta [docs/classical-ai-algorithms.md](docs/classical-ai-algorithms.md) y [labs/README.md](labs/README.md).

## Agentes de IA y MCP

La [guía de agentes y MCP](docs/ai-agents-mcp-guide.md) explica componentes de una aplicación con LLM, herramientas, permisos mínimos, aprobación humana, validación y protección contra prompt injection. Es documentación propia; enlaza al material universitario como referencia, sin reproducir sus contenidos CC BY-NC-ND 4.0.

## Auditoría defensiva de políticas IAM

El laboratorio [iam_policy_audit.py](labs/iam_policy_audit.py) analiza archivos JSON locales y señala comodines y permisos sensibles. Es estrictamente de solo lectura: no usa credenciales, no accede a AWS y no despliega infraestructura.

Consulta [docs/iam-defensive-audit.md](docs/iam-defensive-audit.md). Está inspirado en el objetivo educativo de [BishopFox/iam-vulnerable](https://github.com/BishopFox/iam-vulnerable), pero no incorpora sus recursos Terraform vulnerables.

### Comandos adicionales

~~~bash
npm run labs:search
npm run labs:minimax
npm run labs:perceptron
npm run labs:qlearning
npm run labs:iam-audit -- ruta/a/policy.json --json
npm run labs:classify
npm run labs:cluster
npm run labs:test
~~~


## Nuevos laboratorios: memoria, seguridad y visión 3D

- **Memoria local para IA:** guarda recuerdos explícitos en JSONL, busca, elimina y exporta. No transmite datos y no cifra el archivo. [Guía](docs/local-ai-memory-guide.md).
- **Triaje defensivo de antivirus:** revisa eventos JSON offline para identificar indicadores de manipulación de procesos protegidos. No ejecuta inyección ni modifica el sistema. [Guía](docs/antivirus-defense-triage.md).
- **LiDAR 3D:** agrupa puntos XYZ en voxels y calcula centroides; es una práctica educativa, no un detector IA-SSD. [Guía](docs/lidar-point-cloud-lab.md).

Comandos:

```bash
npm run labs:memory -- add "Texto que deseo recordar"
npm run labs:memory -- search "recordar"
npm run labs:antivirus -- eventos.json
npm run labs:lidar -- nube.csv --voxel-size 0.5
npm run labs:test
```

Referencias: [iai-personal-memory-engine (MIT)](https://github.com/CodeAbra/iai-personal-memory-engine), [IA-SSD (Apache-2.0)](https://github.com/yifanzhang713/IA-SSD) e [IAmAntimalware](https://github.com/TwoSevenOneT/IAmAntimalware). Las herramientas de este repositorio son laboratorios independientes; no se incorporó código de IAmAntimalware, cuyo repositorio no declara licencia.


## Panel web: lector de sitios y conectores API

El proyecto incluye un panel web independiente para leer páginas públicas, ver métricas y temas frecuentes, solicitar resúmenes con OpenAI y conectar APIs HTTPS configuradas por el administrador. La interfaz está en [web/](web/) y no reemplaza la composición de video `index.html`.

Para iniciarlo:

```bash
cp .env.example .env
# configura las variables que necesites dentro de .env
npm run web
```

Abre http://127.0.0.1:3000. El lector funciona sin clave de OpenAI; el resumen con IA requiere `OPENAI_API_KEY`. Los conectores externos se declaran mediante `CONNECTORS_JSON`, con rutas y métodos permitidos de forma explícita. Las claves permanecen en el servidor.

Consulta la [guía de lector web y conectores API](docs/web-and-api-connectors.md). Pruebas: `npm run web:check` y `npm test`. Por defecto el servidor solo escucha en localhost.

 
## Centro unificado de módulos

El panel web incluye un lanzador central para acceder a los proyectos relacionados:

- **BloxBot:** análisis defensivo de scripts Roblox. El escaneo permanece local y es de solo lectura; no se ejecutan los scripts analizados.
- **Daniel (IA Doble):** extensión de Edge que utiliza la API de Gemini y conserva sus claves en el almacenamiento del navegador. Instálala desde su propio repositorio.
- **ElevenLabs:** acceso al espacio de trabajo de voz y audio. La cuenta, las claves y los créditos se gestionan en ElevenLabs.
- **Infinall AI Vídeo:** el pipeline de vídeo sigue siendo un flujo independiente y utiliza sus propias dependencias y credenciales.

El panel ofrece integraciones directas y limitadas con Gemini (generación de texto) y ElevenLabs (texto a voz) mediante rutas del servidor. Sus claves se guardan únicamente como variables privadas del entorno (`GEMINI_API_KEY` y `ELEVENLABS_API_KEY`), nunca en el navegador. BloxBot y Daniel mantienen sus límites de seguridad y se abren en sus propios entornos: no se ejecutan remotamente desde el panel. Configura las claves en Render → Environment y consulta `docs/web-and-api-connectors.md`.
