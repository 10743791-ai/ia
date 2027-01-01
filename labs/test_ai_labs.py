import unittest

from text_classifier import NaiveBayesTextClassifier, tokenize
from kmeans_lab import kmeans


class TextClassifierTests(unittest.TestCase):
    def setUp(self):
        self.model = NaiveBayesTextClassifier().fit([
            ("me encanta excelente y feliz", "positivo"),
            ("buen servicio funciona bien", "positivo"),
            ("odio terrible y malo", "negativo"),
            ("muy lento es un desastre", "negativo"),
        ])

    def test_tokenize_accents_and_case(self):
        self.assertEqual(tokenize("¡FÚTBOL rápido!"), ["futbol", "rapido"])

    def test_classifies_positive_and_negative(self):
        self.assertEqual(self.model.predict("excelente y feliz")["sentimiento"], "positivo")
        self.assertEqual(self.model.predict("terrible y lento")["sentimiento"], "negativo")

    def test_probabilities_sum_to_one(self):
        result = self.model.predict_proba("buen servicio")
        self.assertAlmostEqual(sum(result.values()), 1.0)

    def test_rejects_invalid_training_and_empty_input(self):
        with self.assertRaises(ValueError):
            NaiveBayesTextClassifier().fit([])
        with self.assertRaises(ValueError):
            self.model.predict("   ")

    def test_requires_training(self):
        with self.assertRaises(RuntimeError):
            NaiveBayesTextClassifier().predict("hola")


class KMeansTests(unittest.TestCase):
    def test_separates_two_groups(self):
        labels, centers = kmeans([(0, 0), (0, 1), (10, 10), (10, 11)], 2)
        self.assertEqual(len(set(labels)), 2)
        self.assertEqual(len(centers), 2)
        self.assertEqual(labels[0], labels[1])
        self.assertEqual(labels[2], labels[3])
        self.assertNotEqual(labels[0], labels[2])

    def test_single_cluster_centroid(self):
        labels, centers = kmeans([(0,), (2,), (4,)], 1)
        self.assertEqual(labels, [0, 0, 0])
        self.assertEqual(centers[0], (2.0,))

    def test_rejects_invalid_data(self):
        for points, k in [([], 1), ([(1,), (2, 3)], 1), ([(1,), (2,)], 0), ([(float("nan"),)], 1)]:
            with self.subTest(points=points, k=k):
                with self.assertRaises(ValueError):
                    kmeans(points, k)


if __name__ == "__main__":
    unittest.main()
