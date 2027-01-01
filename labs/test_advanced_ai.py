import json
import tempfile
import unittest
from pathlib import Path

from search_algorithms import breadth_first_search, depth_first_search, uniform_cost_search, a_star_search
from minimax_tictactoe import best_move, winner
from iam_policy_audit import analyze_policy


class SearchAlgorithmTests(unittest.TestCase):
    def test_bfs_finds_shortest_unweighted_path(self):
        graph = {"S": ["A", "B"], "A": ["C"], "B": ["G"], "C": ["G"], "G": []}
        result = breadth_first_search(graph, "S", "G")
        self.assertEqual(result["path"], ["S", "B", "G"])
        self.assertEqual(result["cost"], 2)

    def test_dfs_returns_path(self):
        graph = {"S": ["A", "B"], "A": ["G"], "B": [], "G": []}
        self.assertEqual(depth_first_search(graph, "S", "G")["path"], ["S", "A", "G"])

    def test_dijkstra_and_astar_choose_lowest_cost(self):
        graph = {"S": [("A", 5), ("B", 1)], "A": [("G", 1)], "B": [("A", 1), ("G", 9)], "G": []}
        self.assertEqual(uniform_cost_search(graph, "S", "G")["cost"], 3)
        heuristic = {"S": 2, "A": 1, "B": 2, "G": 0}
        result = a_star_search(graph, "S", "G", heuristic.__getitem__)
        self.assertEqual(result["path"], ["S", "B", "A", "G"])
        self.assertEqual(result["cost"], 3)

    def test_returns_no_path_and_rejects_negative_cost(self):
        self.assertIsNone(breadth_first_search({"S": []}, "S", "G")["path"])
        with self.assertRaises(ValueError):
            uniform_cost_search({"S": [("G", -1)]}, "S", "G")


class MinimaxTests(unittest.TestCase):
    def test_takes_immediate_win(self):
        board = ["X", "X", " ", "O", "O", " ", " ", " ", " "]
        self.assertEqual(best_move(board, "X"), 2)

    def test_blocks_opponent_win(self):
        board = ["O", "O", " ", " ", "X", " ", " ", "X", " "]
        self.assertEqual(best_move(board, "X"), 2)

    def test_finished_game_has_no_move(self):
        board = ["X", "X", "X", "O", "O", " ", " ", " ", " "]
        self.assertEqual(winner(board), "X")
        self.assertIsNone(best_move(board, "O"))


class IamPolicyAuditTests(unittest.TestCase):
    def test_detects_full_wildcard_allow_as_critical(self):
        policy = {"Statement": {"Effect": "Allow", "Action": "*", "Resource": "*"}}
        findings = analyze_policy(policy)
        self.assertEqual(findings[0]["severity"], "CRITICAL")

    def test_detects_sensitive_iam_action(self):
        policy = {"Statement": {"Effect": "Allow", "Action": "iam:PassRole", "Resource": "*"}}
        self.assertEqual(analyze_policy(policy)[0]["severity"], "HIGH")

    def test_detects_sensitive_iam_action_family(self):
        policy = {"Statement": {"Effect": "Allow", "Action": "iam:AttachRolePolicy", "Resource": "arn:aws:iam::123456789012:role/demo"}}
        self.assertEqual(analyze_policy(policy)[0]["severity"], "MEDIUM")

    def test_ignores_deny_and_narrow_read_only_policy(self):
        policy = {"Statement": [
            {"Effect": "Deny", "Action": "*", "Resource": "*"},
            {"Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::example/*"},
        ]}
        self.assertEqual(analyze_policy(policy), [])

    def test_flags_not_action_for_manual_review(self):
        policy = {"Statement": {"Effect": "Allow", "NotAction": "iam:DeleteUser", "Resource": "*"}}
        self.assertEqual(analyze_policy(policy)[0]["risk"], "REVIEW")

    def test_rejects_malformed_policy(self):
        with self.assertRaises(ValueError):
            analyze_policy({"Statement": []})


if __name__ == "__main__":
    unittest.main()
