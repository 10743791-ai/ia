"""Perceptrón binario educativo entrenado con la regla del error."""
import math


class Perceptron:
    def __init__(self, learning_rate=0.1):
        if isinstance(learning_rate, bool) or not isinstance(learning_rate, (int, float)) or not math.isfinite(learning_rate) or learning_rate <= 0:
            raise ValueError("learning_rate debe ser positivo y finito.")
        self.learning_rate = float(learning_rate)
        self.weights = None
        self.bias = 0.0

    @staticmethod
    def _validate_inputs(inputs):
        values = tuple(inputs)
        if not values or any(isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) for value in values):
            raise ValueError("La entrada debe contener números finitos.")
        return tuple(float(value) for value in values)

    def predict(self, inputs):
        values = self._validate_inputs(inputs)
        if self.weights is None:
            raise RuntimeError("Entrena el perceptrón antes de predecir.")
        if len(values) != len(self.weights):
            raise ValueError("La dimensión de entrada no coincide con el entrenamiento.")
        activation = sum(weight * value for weight, value in zip(self.weights, values)) + self.bias
        return int(activation >= 0)

    def fit(self, samples, epochs=50):
        rows = list(samples)
        if not rows:
            raise ValueError("Se necesita al menos un ejemplo.")
        if isinstance(epochs, bool) or not isinstance(epochs, int) or epochs < 1:
            raise ValueError("epochs debe ser un entero positivo.")
        parsed = []
        dimensions = None
        for row in rows:
            if not isinstance(row, (tuple, list)) or len(row) != 2:
                raise ValueError("Cada ejemplo debe ser (entradas, etiqueta).")
            inputs = self._validate_inputs(row[0])
            label = row[1]
            if label not in (0, 1) or isinstance(label, bool):
                raise ValueError("Las etiquetas deben ser 0 o 1.")
            dimensions = len(inputs) if dimensions is None else dimensions
            if len(inputs) != dimensions:
                raise ValueError("Todas las entradas deben tener igual dimensión.")
            parsed.append((inputs, label))

        self.weights = [0.0] * dimensions
        self.bias = 0.0
        for _ in range(epochs):
            errors = 0
            for inputs, label in parsed:
                prediction = self.predict(inputs)
                error = label - prediction
                if error:
                    errors += 1
                    self.weights = [
                        weight + self.learning_rate * error * value
                        for weight, value in zip(self.weights, inputs)
                    ]
                    self.bias += self.learning_rate * error
            if errors == 0:
                break
        return self


def demo():
    and_gate = [( (0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
    model = Perceptron().fit(and_gate, epochs=30)
    for inputs, _ in and_gate:
        print(f"{inputs} -> {model.predict(inputs)}")


if __name__ == "__main__":
    demo()
