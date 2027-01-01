"""Safe, dependency-free math evaluator for the Infinall AI lab tools.

Expressions are parsed with Python's AST and interpreted from a strict allowlist.
No eval/exec, imports, attribute access, or arbitrary function calls are allowed.
"""
from __future__ import annotations

import ast
import math
import operator
from typing import Callable

MAX_EXPRESSION_LENGTH = 240
MAX_AST_NODES = 80
MAX_ABS_RESULT = 1e100

BINARY: dict[type[ast.operator], Callable[[float, float], float]] = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
}
UNARY: dict[type[ast.unaryop], Callable[[float], float]] = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}
FUNCTIONS: dict[str, Callable[..., float]] = {
    "sin": math.sin, "sen": math.sin, "cos": math.cos, "tan": math.tan,
    "tg": math.tan, "sqrt": math.sqrt, "raiz": math.sqrt,
    "log": math.log10, "ln": math.log, "abs": abs,
    "exp": math.exp, "factorial": math.factorial,
}
CONSTANTS = {"pi": math.pi, "e": math.e}


class MathExpressionError(ValueError):
    """Raised when an expression is invalid or unsafe."""


def evaluate(expression: str, variables: dict[str, float] | None = None) -> float:
    """Evaluate a numeric expression using only approved arithmetic and functions."""
    if not isinstance(expression, str) or not expression.strip():
        raise MathExpressionError("Escribe una expresión matemática.")
    if len(expression) > MAX_EXPRESSION_LENGTH:
        raise MathExpressionError("La expresión es demasiado larga.")
    # Familiar notation, without changing the AST safety model.
    normalized = expression.replace("^", "**").replace("×", "*").replace("÷", "/")
    try:
        tree = ast.parse(normalized, mode="eval")
    except (SyntaxError, ValueError) as exc:
        raise MathExpressionError("La expresión no tiene un formato válido.") from exc
    nodes = list(ast.walk(tree))
    if len(nodes) > MAX_AST_NODES:
        raise MathExpressionError("La expresión es demasiado compleja.")

    scope = dict(CONSTANTS)
    for name, value in (variables or {}).items():
        if not name.isidentifier() or not isinstance(value, (int, float)):
            raise MathExpressionError("Variable no válida.")
        scope[name] = float(value)

    def visit(node: ast.AST) -> float:
        if isinstance(node, ast.Expression):
            return visit(node.body)
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return float(node.value)
        if isinstance(node, ast.Name) and node.id in scope:
            return scope[node.id]
        if isinstance(node, ast.BinOp) and type(node.op) in BINARY:
            left, right = visit(node.left), visit(node.right)
            if isinstance(node.op, ast.Pow) and abs(right) > 100:
                raise MathExpressionError("El exponente es demasiado grande.")
            return float(BINARY[type(node.op)](left, right))
        if isinstance(node, ast.UnaryOp) and type(node.op) in UNARY:
            return float(UNARY[type(node.op)](visit(node.operand)))
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            function = FUNCTIONS.get(node.func.id)
            if function is None or node.keywords or len(node.args) not in (1,):
                raise MathExpressionError("Función no permitida o argumentos incorrectos.")
            args = [visit(arg) for arg in node.args]
            return float(function(*args))
        raise MathExpressionError("La expresión contiene una operación no permitida.")

    try:
        result = visit(tree)
    except MathExpressionError:
        raise
    except (ArithmeticError, OverflowError, ValueError, TypeError) as exc:
        raise MathExpressionError("No se pudo calcular: revisa los valores y el dominio.") from exc
    if not math.isfinite(result) or abs(result) > MAX_ABS_RESULT:
        raise MathExpressionError("El resultado está fuera del rango permitido.")
    return result


def main() -> None:
    print("Laboratorio de Matemáticas — escribe 'salir' para terminar.")
    while True:
        expression = input("f(x) = ").strip()
        if expression.lower() in {"salir", "exit", "q"}:
            break
        try:
            print("Resultado:", evaluate(expression))
        except MathExpressionError as exc:
            print("Error:", exc)


if __name__ == "__main__":
    main()
