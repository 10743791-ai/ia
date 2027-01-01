"""Small 2D steady-state thermal-grid simulator using Jacobi iteration.

This is an educational idealized model, not a hardware operating-limit estimator.
The four edges are held at a fixed temperature and a heat source is applied
inside the grid. It uses only the Python standard library.
"""
from __future__ import annotations

import argparse
import csv
import math
from pathlib import Path


def solve_temperature(
    cells: int = 31,
    boundary_c: float = 25.0,
    heat_c: float = 80.0,
    tolerance: float = 1e-5,
    max_iterations: int = 20_000,
) -> tuple[list[list[float]], int]:
    """Return a square temperature grid and iteration count."""
    if isinstance(cells, bool) or not isinstance(cells, int) or not 5 <= cells <= 201:
        raise ValueError("cells debe ser un entero entre 5 y 201.")
    for name, value in (("boundary_c", boundary_c), ("heat_c", heat_c), ("tolerance", tolerance)):
        if not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError(f"{name} debe ser un número finito.")
    if tolerance <= 0 or max_iterations < 1:
        raise ValueError("La tolerancia y el máximo de iteraciones deben ser positivos.")
    if heat_c < boundary_c:
        raise ValueError("heat_c debe ser mayor o igual que boundary_c.")

    grid = [[float(boundary_c) for _ in range(cells)] for _ in range(cells)]
    source = cells // 2
    grid[source][source] = float(heat_c)
    fixed = {(source, source)}
    for _ in range(max_iterations):
        next_grid = [row[:] for row in grid]
        max_delta = 0.0
        for row in range(1, cells - 1):
            for col in range(1, cells - 1):
                if (row, col) in fixed:
                    continue
                value = 0.25 * (
                    grid[row - 1][col] + grid[row + 1][col]
                    + grid[row][col - 1] + grid[row][col + 1]
                )
                max_delta = max(max_delta, abs(value - grid[row][col]))
                next_grid[row][col] = value
        grid = next_grid
        if max_delta <= tolerance:
            return grid, _ + 1
    raise RuntimeError("El método no convergió dentro del máximo de iteraciones.")


def export_csv(grid: list[list[float]], destination: str | Path) -> Path:
    path = Path(destination)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerows([[round(value, 6) for value in row] for row in grid])
    return path


def export_svg(grid: list[list[float]], destination: str | Path) -> Path:
    """Write a self-contained heatmap SVG without third-party packages."""
    path = Path(destination)
    path.parent.mkdir(parents=True, exist_ok=True)
    size = len(grid)
    low = min(map(min, grid))
    high = max(map(max, grid))
    span = max(high - low, 1e-12)
    cell = 12
    rects = []
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            ratio = (value - low) / span
            red = int(35 + 220 * ratio)
            blue = int(220 - 190 * ratio)
            green = int(90 + 55 * (1 - abs(0.5 - ratio) * 2))
            rects.append(
                f'<rect x="{c*cell}" y="{r*cell}" width="{cell}" height="{cell}" '
                f'fill="rgb({red},{green},{blue})"/>'
            )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size*cell}" '
        f'height="{size*cell}" viewBox="0 0 {size*cell} {size*cell}">'
        + "".join(rects) + "</svg>"
    )
    path.write_text(svg, encoding="utf-8")
    return path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cells", type=int, default=31, help="Tamaño de la malla (5–201)")
    parser.add_argument("--boundary", type=float, default=25.0, help="Temperatura del borde en °C")
    parser.add_argument("--heat", type=float, default=80.0, help="Temperatura fija de la fuente en °C")
    parser.add_argument("--out", type=Path, default=Path("renders/thermal-map"))
    args = parser.parse_args()
    grid, iterations = solve_temperature(args.cells, args.boundary, args.heat)
    csv_path = export_csv(grid, args.out.with_suffix(".csv"))
    svg_path = export_svg(grid, args.out.with_suffix(".svg"))
    print(f"Convergió en {iterations} iteraciones.")
    print(f"Temperatura máxima: {max(map(max, grid)):.2f} °C")
    print(f"CSV: {csv_path} | Mapa: {svg_path}")


if __name__ == "__main__":
    main()
