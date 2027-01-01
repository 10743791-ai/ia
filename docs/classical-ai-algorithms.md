# Algoritmos clásicos de inteligencia artificial

Este laboratorio contiene implementaciones originales y pequeñas para estudiar técnicas habituales de IA. Se inspira en los temas docentes organizados por [fsancho/IA](https://github.com/fsancho/IA), sin copiar sus archivos.

## Búsqueda en espacios de estados

~~~bash
python labs/search_algorithms.py
~~~

- **BFS:** explora por niveles y encuentra caminos con menos aristas en grafos no ponderados.
- **DFS:** explora una rama antes de retroceder; no garantiza el camino más corto.
- **Coste uniforme (Dijkstra):** encuentra el camino de menor coste cuando los pesos no son negativos.
- **A*:** combina coste recorrido y heurística. Para garantizar optimalidad, la heurística debe ser admisible y las condiciones del algoritmo deben respetarse.

Las funciones devuelven el camino, el coste y el número de nodos expandidos. Los grafos ponderados usan listas de pares (destino, coste).

## Juegos adversarios: Minimax

~~~bash
python labs/minimax_tictactoe.py
~~~

El ejemplo implementa tres en raya. X maximiza el resultado, O lo minimiza y la poda alfa-beta evita explorar ramas que no pueden mejorar la decisión. La función best_move devuelve la casilla recomendada (0-8) o None si la partida terminó.

## Perceptrón

~~~bash
python labs/perceptron_lab.py
~~~

Un perceptrón binario ajusta pesos con la regla del error y aprende la compuerta lógica AND. Es un modelo lineal: no resuelve por sí solo problemas que no sean linealmente separables.

## Aprendizaje por refuerzo: Q-learning

~~~bash
python labs/q_learning_grid.py
~~~

El agente aprende una ruta en una cuadrícula pequeña con inicio, meta, pared y casilla de penalización. La tabla Q se actualiza con recompensa inmediata y el mejor valor estimado del siguiente estado. La semilla hace reproducible el ejercicio.

## Pruebas

~~~bash
npm run labs:test
~~~

Estos ejemplos son material didáctico, no sistemas de planificación ni agentes listos para producción.
