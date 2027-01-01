"""Agrupación espacial de puntos LiDAR en voxels; no es un detector entrenado."""
import argparse, csv, json, math
from collections import defaultdict
from pathlib import Path

def voxel_centroids(points, voxel_size=1.0):
    if not isinstance(voxel_size, (int, float)) or not math.isfinite(voxel_size) or voxel_size <= 0:
        raise ValueError("voxel_size debe ser positivo y finito.")
    voxels = defaultdict(list)
    for point in points:
        if not isinstance(point, (list, tuple)) or len(point) != 3:
            raise ValueError("Cada punto debe tener x, y, z.")
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in point):
            raise ValueError("Coordenadas inválidas.")
        voxels[tuple(math.floor(v / voxel_size) for v in point)].append(tuple(float(v) for v in point))
    result = []
    for key in sorted(voxels):
        group = voxels[key]
        center = [sum(p[i] for p in group) / len(group) for i in range(3)]
        result.append({"voxel": key, "count": len(group), "centroid": center})
    return result

def read_csv(path):
    points = []
    with Path(path).open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        if not reader.fieldnames or not {"x", "y", "z"}.issubset(reader.fieldnames):
            raise ValueError("CSV debe incluir columnas x,y,z.")
        for row in reader:
            try: points.append((float(row["x"]), float(row["y"]), float(row["z"])))
            except (TypeError, ValueError) as exc: raise ValueError("Coordenada CSV inválida.") from exc
    return points

def main():
    parser = argparse.ArgumentParser(description="Agrupa una nube XYZ CSV en voxels.")
    parser.add_argument("csv_file", type=Path); parser.add_argument("--voxel-size", type=float, default=1.0)
    args = parser.parse_args()
    try: groups = voxel_centroids(read_csv(args.csv_file), args.voxel_size)
    except (OSError, ValueError) as exc: parser.exit(2, f"Error: {exc}\n")
    print(json.dumps({"points_grouped": sum(g["count"] for g in groups), "voxel_count": len(groups), "voxels": groups}, indent=2))

if __name__ == "__main__": main()
