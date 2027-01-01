# Laboratorios integrados

Este directorio añade dos herramientas educativas independientes al pipeline de Infinall AI. Son implementaciones nuevas basadas en los temas de los proyectos de matemáticas y mapas térmicos; no contienen una copia de sus archivos fuente.

## 1. Laboratorio de matemáticas

Interpreta operaciones aritméticas y funciones matemáticas con una lista permitida. Utiliza el AST de Python y un intérprete restringido: no ejecuta `eval`, imports, atributos ni código arbitrario.

```bash
python labs/math_lab.py
```

Ejemplos: `2 + 3 * 4`, `sen(pi / 2)`, `raiz(81)`, `x^2` (con variables disponibles desde la API Python).

Funciones: sin/sen, cos, tan/tg, sqrt/raiz, log, ln, abs, exp y factorial.

## 2. Simulador térmico 2D

Resuelve una malla cuadrada estacionaria mediante iteraciones de Jacobi, con bordes a temperatura fija y una fuente central fija. Exporta CSV y SVG.

```bash
python labs/thermal_map.py --cells 31 --boundary 25 --heat 80
```

Genera `renders/thermal-map.csv` y `renders/thermal-map.svg`. La malla admite de 5 a 201 celdas por lado.

**Limitación física:** modelo didáctico idealizado. No representa una GPU real ni debe usarse para decidir límites operativos de hardware; no modela refrigeración vertical, encapsulado, convección ni realimentación térmica.

## Pruebas

Desde la raíz:

```bash
python -m unittest discover -s labs -p "test_*.py" -v
```

Solo requieren Python 3.10+ y biblioteca estándar.
