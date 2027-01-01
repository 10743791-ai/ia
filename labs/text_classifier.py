"""Clasificador educativo de sentimientos con Naive Bayes multinomial (stdlib)."""
from collections import Counter, defaultdict
import math
import re
import unicodedata


def tokenize(text):
    if not isinstance(text, str):
        raise TypeError("El texto debe ser una cadena.")
    normalized = unicodedata.normalize("NFKD", text.lower())
    normalized = "".join(ch for ch in normalized if not unicodedata.combining(ch))
    return re.findall(r"[a-z0-9]+", normalized)


class NaiveBayesTextClassifier:
    """Clasificador simple; requiere ejemplos etiquetados."""

    def __init__(self, alpha=1.0):
        if isinstance(alpha, bool) or not isinstance(alpha, (int, float)) or not math.isfinite(alpha) or alpha <= 0:
            raise ValueError("alpha debe ser un número positivo y finito.")
        self.alpha = float(alpha)
        self.label_counts = Counter()
        self.word_counts = defaultdict(Counter)
        self.total_words = Counter()
        self.vocabulary = set()
        self.fitted = False

    def fit(self, examples):
        rows = list(examples)
        if not rows:
            raise ValueError("Se necesita al menos un ejemplo.")
        self.label_counts.clear()
        self.word_counts.clear()
        self.total_words.clear()
        self.vocabulary.clear()
        for row in rows:
            if not isinstance(row, (tuple, list)) or len(row) != 2:
                raise ValueError("Cada ejemplo debe ser (texto, etiqueta).")
            text, label = row
            if not isinstance(label, str) or not label.strip():
                raise ValueError("La etiqueta debe ser texto no vacío.")
            words = tokenize(text)
            if not words:
                raise ValueError("Cada ejemplo debe contener al menos una palabra.")
            label = label.strip()
            self.label_counts[label] += 1
            self.word_counts[label].update(words)
            self.total_words[label] += len(words)
            self.vocabulary.update(words)
        self.fitted = True
        return self

    def predict_proba(self, text):
        if not self.fitted:
            raise RuntimeError("Primero debes entrenar el clasificador con fit().")
        words = tokenize(text)
        if not words:
            raise ValueError("El texto debe contener al menos una palabra.")
        total_examples = sum(self.label_counts.values())
        vocab_size = len(self.vocabulary)
        scores = {}
        for label, count in self.label_counts.items():
            score = math.log(count / total_examples)
            denominator = self.total_words[label] + self.alpha * (vocab_size + 1)
            for word in words:
                score += math.log((self.word_counts[label][word] + self.alpha) / denominator)
            scores[label] = score
        peak = max(scores.values())
        weights = {label: math.exp(value - peak) for label, value in scores.items()}
        total = sum(weights.values())
        return {label: weight / total for label, weight in weights.items()}

    def predict(self, text):
        probabilities = self.predict_proba(text)
        label = max(probabilities, key=probabilities.get)
        return {"sentimiento": label, "confianza": probabilities[label], "probabilidades": probabilities}


def demo():
    samples = [
        ("me encanta funciona excelente", "positivo"),
        ("muy feliz buen servicio", "positivo"),
        ("increible rapido y util", "positivo"),
        ("odio esto funciona muy mal", "negativo"),
        ("terrible lento y defectuoso", "negativo"),
        ("estoy triste es un desastre", "negativo"),
        ("el producto llego hoy", "neutral"),
        ("la aplicacion tiene una pantalla", "neutral"),
        ("recibi el paquete esta manana", "neutral"),
    ]
    model = NaiveBayesTextClassifier().fit(samples)
    for sentence in ("me encanta el servicio", "esto funciona terrible", "recibi el producto"):
        result = model.predict(sentence)
        print(f"{sentence!r} -> {result['sentimiento']} ({result['confianza']:.1%})")


if __name__ == "__main__":
    demo()
