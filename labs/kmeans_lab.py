"""K-means didáctico con inicialización determinista y sin dependencias externas."""
import math


def _validate_points(points):
    rows = [tuple(row) for row in points]
    if not rows:
        raise ValueError("Se necesita al menos un punto.")
    dimensions = len(rows[0])
    if dimensions == 0:
        raise ValueError("Los puntos deben tener al menos una dimensión.")
    for row in rows:
        if len(row) != dimensions:
            raise ValueError("Todos los puntos deben tener la misma dimensión.")
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in row):
            raise ValueError("Las coordenadas deben ser números finitos.")
    return rows


def _distance_squared(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def kmeans(points, k, max_iterations=100, tolerance=1e-8):
    """Devuelve (asignaciones, centroides); las etiquetas van de 0 a k-1."""
    rows = _validate_points(points)
    if isinstance(k, bool) or not isinstance(k, int) or not 1 <= k <= len(rows):
        raise ValueError("k debe estar entre 1 y el número de puntos.")
    if isinstance(max_iterations, bool) or not isinstance(max_iterations, int) or max_iterations < 1:
        raise ValueError("max_iterations debe ser un entero positivo.")
    if isinstance(tolerance, bool) or not isinstance(tolerance, (int, float)) or not math.isfinite(tolerance) or tolerance < 0:
        raise ValueError("tolerance debe ser un número finito no negativo.")

    centroids = [rows[0]]
    while len(centroids) < k:
        candidate = max(rows, key=lambda p: min(_distance_squared(p, c) for c in centroids))
        centroids.append(candidate)

    assignments = [-1] * len(rows)
    for _ in range(max_iterations):
        updated_assignments = [
            min(range(k), key=lambda idx: _distance_squared(point, centroids[idx]))
            for point in rows
        ]
        groups = [[point for point, label in zip(rows, updated_assignments) if label == idx] for idx in range(k)]
        updated_centroids = []
        for group in groups:
            if group:
                updated_centroids.append(tuple(sum(p[d] for p in group) / len(group) for d in range(len(rows[0]))))
            else:
                farthest = max(rows, key=lambda p: min(_distance_squared(p, c) for c in centroids))
                updated_centroids.append(farthest)
        shift = max(_distance_squared(a, b) for a, b in zip(centroids, updated_centroids))
        stable = updated_assignments == assignments
        assignments, centroids = updated_assignments, updated_centroids
        if stable or shift <= tolerance * tolerance:
            break
    return assignments, centroids


def demo():
    points = [(1, 2), (1.5, 1.8), (2, 1), (8, 8), (8.5, 9), (9, 8)]
    labels, centers = kmeans(points, 2)
    print("Asignaciones:", labels)
    print("Centroides:", centers)


if __name__ == "__main__":
    demo()
