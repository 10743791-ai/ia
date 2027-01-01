# Laboratorio educativo de nubes de puntos 3D

El script lidar3d_lab.py agrupa puntos XYZ en voxels y calcula el centroide de cada celda. Es un ejercicio de discretización espacial y preprocesamiento 3D.

CSV:

```csv
x,y,z
0.1,0.2,0.3
0.2,0.4,0.5
2.0,2.0,2.0
```

Ejecución:

```bash
python labs/lidar3d_lab.py nube.csv --voxel-size 0.5
```

No es una reimplementación de IA-SSD: no contiene pesos, entrenamiento, redes neuronales ni evaluación KITTI/Waymo. La referencia [IA-SSD](https://github.com/yifanzhang713/IA-SSD) usa Apache-2.0; este ejercicio es original y solo toma como inspiración el dominio de detección 3D. Consulta su [artículo CVPR 2022](https://arxiv.org/abs/2203.11139).
