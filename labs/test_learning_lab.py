import unittest

from perceptron_lab import Perceptron
from q_learning_grid import train_q_learning, greedy_path, GOAL, step


class PerceptronTests(unittest.TestCase):
    def test_learns_and_gate(self):
        samples = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
        model = Perceptron().fit(samples, epochs=40)
        self.assertEqual([model.predict(x) for x, _ in samples], [0, 0, 0, 1])

    def test_validates_input_dimension(self):
        model = Perceptron().fit([((0,), 0), ((1,), 1)])
        with self.assertRaises(ValueError):
            model.predict((1, 2))


class QLearningTests(unittest.TestCase):
    def test_grid_rules_and_terminal_states(self):
        state, reward, terminal = step((3, 2), "right")
        self.assertEqual(state, GOAL)
        self.assertEqual(reward, 20.0)
        self.assertTrue(terminal)
        state, _reward, _terminal = step((0, 0), "up")
        self.assertEqual(state, (0, 0))

    def test_training_is_reproducible_and_finite(self):
        first = train_q_learning(episodes=100, seed=11)
        second = train_q_learning(episodes=100, seed=11)
        self.assertEqual(first, second)
        self.assertTrue(all(value == value for row in first.values() for value in row.values()))

    def test_learns_route_to_goal(self):
        q_values = train_q_learning(episodes=1500, seed=7)
        path = greedy_path(q_values)
        self.assertEqual(path[0], (0, 0))
        self.assertEqual(path[-1], GOAL)


if __name__ == "__main__":
    unittest.main()
