import math
import tempfile
import unittest
from pathlib import Path

from math_lab import MathExpressionError, evaluate
from thermal_map import export_csv, export_svg, solve_temperature


class MathLabTests(unittest.TestCase):
    def test_arithmetic_and_spanish_aliases(self):
        self.assertEqual(evaluate("2 + 3 * 4"), 14)
        self.assertAlmostEqual(evaluate("sen(pi / 2)"), 1)
        self.assertAlmostEqual(evaluate("raiz(81)"), 9)
        self.assertEqual(evaluate("x^2", {"x": 5}), 25)

    def test_rejects_code_and_attributes(self):
        for expression in ("__import__('os')", "().__class__", "open('x')", "2 ** 1000"):
            with self.subTest(expression=expression):
                with self.assertRaises(MathExpressionError):
                    evaluate(expression)

    def test_rejects_non_finite_result(self):
        with self.assertRaises(MathExpressionError):
            evaluate("1 / 0")


class ThermalMapTests(unittest.TestCase):
    def test_grid_boundaries_and_source(self):
        grid, iterations = solve_temperature(cells=9)
        self.assertGreater(iterations, 0)
        self.assertEqual(grid[4][4], 80.0)
        self.assertTrue(all(value == 25.0 for value in grid[0]))
        self.assertTrue(all(value == 25.0 for row in grid for value in (row[0], row[-1])))

    def test_rejects_invalid_grid(self):
        for value in (True, 4, 202, 5.5):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    solve_temperature(cells=value)

    def test_exports(self):
        grid, _ = solve_temperature(cells=7)
        with tempfile.TemporaryDirectory() as folder:
            csv_path = export_csv(grid, Path(folder) / "map.csv")
            svg_path = export_svg(grid, Path(folder) / "map.svg")
            self.assertTrue(csv_path.read_text().startswith("25.0"))
            self.assertIn("<svg", svg_path.read_text())


if __name__ == "__main__":
    unittest.main()
