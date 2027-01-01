"""Algoritmos clásicos de búsqueda en grafos, sin dependencias externas."""
from collections import deque
import heapq
import itertools
import math


def breadth_first_search(graph, start, goal):
    """Encuentra un camino con mínimo número de aristas en un grafo no ponderado."""
    queue = deque([(start, [start])])
    seen = {start}
    expanded = 0
    while queue:
        node, path = queue.popleft()
        expanded += 1
        if node == goal:
            return {"path": path, "cost": len(path) - 1, "expanded": expanded}
        for neighbor in graph.get(node, ()):
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append((neighbor, path + [neighbor]))
    return {"path": None, "cost": None, "expanded": expanded}


def depth_first_search(graph, start, goal):
    """Busca un camino en profundidad; el orden de vecinos es determinista."""
    stack = [(start, [start])]
    seen = set()
    expanded = 0
    while stack:
        node, path = stack.pop()
        if node in seen:
            continue
        seen.add(node)
        expanded += 1
        if node == goal:
            return {"path": path, "cost": len(path) - 1, "expanded": expanded}
        neighbors = list(graph.get(node, ()))
        for neighbor in reversed(neighbors):
            if neighbor not in seen:
                stack.append((neighbor, path + [neighbor]))
    return {"path": None, "cost": None, "expanded": expanded}


def _weighted_neighbors(graph, node):
    for edge in graph.get(node, ()):
        if not isinstance(edge, (tuple, list)) or len(edge) != 2:
            raise ValueError("Cada arista ponderada debe ser (destino, coste).")
        neighbor, cost = edge
        if isinstance(cost, bool) or not isinstance(cost, (int, float)) or not math.isfinite(cost) or cost < 0:
            raise ValueError("Los costes deben ser números finitos no negativos.")
        yield neighbor, float(cost)


def _best_first(graph, start, goal, heuristic):
    counter = itertools.count()
    frontier = [(float(heuristic(start)), 0.0, next(counter), start)]
    best_cost = {start: 0.0}
    parent = {}
    closed = set()
    expanded = 0

    while frontier:
        _, cost, _, node = heapq.heappop(frontier)
        if cost != best_cost.get(node) or node in closed:
            continue
        closed.add(node)
        expanded += 1
        if node == goal:
            path = [node]
            while node in parent:
                node = parent[node]
                path.append(node)
            path.reverse()
            return {"path": path, "cost": cost, "expanded": expanded}

        for neighbor, edge_cost in _weighted_neighbors(graph, node):
            candidate = cost + edge_cost
            if candidate < best_cost.get(neighbor, math.inf):
                h = heuristic(neighbor)
                if isinstance(h, bool) or not isinstance(h, (int, float)) or not math.isfinite(h) or h < 0:
                    raise ValueError("La heurística debe ser finita y no negativa.")
                best_cost[neighbor] = candidate
                parent[neighbor] = node
                closed.discard(neighbor)
                heapq.heappush(frontier, (candidate + float(h), candidate, next(counter), neighbor))
    return {"path": None, "cost": None, "expanded": expanded}


def uniform_cost_search(graph, start, goal):
    """Dijkstra: camino de coste mínimo para aristas con coste no negativo."""
    return _best_first(graph, start, goal, lambda _node: 0.0)


def a_star_search(graph, start, goal, heuristic):
    """A*: requiere una heurística adecuada para garantizar optimalidad."""
    if not callable(heuristic):
        raise TypeError("heuristic debe ser una función.")
    return _best_first(graph, start, goal, heuristic)


def demo():
    graph = {
        "inicio": [("A", 2), ("B", 5)],
        "A": [("C", 2)],
        "B": [("C", 1)],
        "C": [("fin", 2)],
        "fin": [],
    }
    print("Dijkstra:", uniform_cost_search(graph, "inicio", "fin"))
    print("A*:", a_star_search(graph, "inicio", "fin", lambda n: {"inicio": 4, "A": 3, "B": 2, "C": 2, "fin": 0}[n]))


if __name__ == "__main__":
    demo()
