# Laboratorios integrados

Este directorio reúne herramientas educativas independientes. Las implementaciones son originales y usan la biblioteca estándar de Python; no copian los archivos fuente de los proyectos de referencia.

## 1. Laboratorio de matemáticas

Interpreta operaciones aritméticas y funciones matemáticas con una lista permitida. Utiliza el AST de Python y un intérprete restringido: no ejecuta eval, imports, atributos ni código arbitrario.

~~~bash
python labs/math_lab.py
~~~

Ejemplos: 2 + 3 * 4, sen(pi / 2), raiz(81), x^2.

## 2. Simulador térmico 2D

Resuelve una malla cuadrada estacionaria mediante iteraciones de Jacobi, con bordes a temperatura fija y una fuente central fija. Exporta CSV y SVG.

~~~bash
python labs/thermal_map.py --cells 31 --boundary 25 --heat 80
~~~

**Limitación:** modelo didáctico idealizado; no debe usarse para decidir límites operativos de hardware.

## 3. Clasificador de texto y sentimientos

~~~bash
npm run labs:classify
~~~

Incluye un clasificador Naive Bayes multinomial con suavizado de Laplace, tokenización Unicode básica y probabilidades por clase. Entrena con ejemplos etiquetados en español. Es una demostración educativa: la calidad depende de los datos y no equivale a un modelo de lenguaje ni a un análisis fiable de opiniones reales.

## 4. Agrupamiento K-means

~~~bash
npm run labs:cluster
~~~

Agrupa puntos numéricos con distancia euclídea e inicialización determinista. La función kmeans(points, k) devuelve asignaciones y centroides. Escala las variables antes de agrupar cuando sus unidades o rangos sean distintos.

## 5. Chat seguro con Matrix

Consulta [docs/matrix-secure-chat-guide.md](../docs/matrix-secure-chat-guide.md) para una arquitectura recomendada, lista de seguridad y referencias oficiales. Es documentación de integración, no un cliente Matrix funcional; se recomienda usar un SDK mantenido y nunca implementar criptografía propia.

## Pruebas

Desde la raíz:

~~~bash
npm run labs:test
~~~

Solo requieren Python 3.10+ y biblioteca estándar.


## 6. Búsqueda y juegos adversarios

~~~bash
npm run labs:search
npm run labs:minimax
~~~

Incluye BFS, DFS, Dijkstra, A* y Minimax con poda alfa-beta para tres en raya. Consulta [docs/classical-ai-algorithms.md](../docs/classical-ai-algorithms.md).

## 7. Perceptrón y aprendizaje por refuerzo

~~~bash
npm run labs:perceptron
npm run labs:qlearning
~~~

El perceptrón aprende una compuerta AND y Q-learning practica una ruta en una cuadrícula. Son ejemplos pequeños para estudiar conceptos, no agentes de producción.

## 8. Auditoría defensiva IAM

~~~bash
python labs/iam_policy_audit.py ruta/a/policy.json --json
~~~

Analiza un archivo JSON local, sin credenciales ni conexión a AWS. Consulta [docs/iam-defensive-audit.md](../docs/iam-defensive-audit.md).
