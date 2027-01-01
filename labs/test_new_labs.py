import json
import tempfile
import unittest
from pathlib import Path
from antivirus_triage import analyze_events
from lidar3d_lab import voxel_centroids
from local_memory import LocalMemory

class MemoryTests(unittest.TestCase):
    def test_add_search_export_delete(self):
        with tempfile.TemporaryDirectory() as folder:
            store = LocalMemory(Path(folder) / "memory.jsonl")
            row = store.add("Prefiero respuestas en español", ["idioma"])
            self.assertEqual(store.search("español")[0]["id"], row["id"])
            out = Path(folder) / "export.json"
            self.assertEqual(store.export(out), 1)
            self.assertEqual(json.loads(out.read_text())[0]["id"], row["id"])
            self.assertTrue(store.delete(row["id"]))
            self.assertEqual(store.search("español"), [])

    def test_reject_bad_input(self):
        with tempfile.TemporaryDirectory() as folder:
            store = LocalMemory(Path(folder) / "memory.jsonl")
            with self.assertRaises(ValueError): store.add(" ")
            with self.assertRaises(ValueError): store.search("hola", 0)

class AntivirusTests(unittest.TestCase):
    def test_flags_only_protected_process(self):
        rows = [{"target_process":"MsMpEng.exe","operation":"WriteProcessMemory"},
                {"target_process":"notepad.exe","operation":"WriteProcessMemory"}]
        result = analyze_events(rows)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["severity"], "HIGH")

    def test_invalid_event(self):
        with self.assertRaises(ValueError): analyze_events(["bad"])

class LidarTests(unittest.TestCase):
    def test_centroid(self):
        groups = voxel_centroids([(0.1,0.2,0.3),(0.2,0.4,0.5),(2,2,2)], 1)
        self.assertEqual(len(groups), 2)
        self.assertEqual(groups[0]["count"], 2)
        self.assertAlmostEqual(groups[0]["centroid"][0], 0.15)

    def test_invalid_coordinate(self):
        with self.assertRaises(ValueError): voxel_centroids([(float("nan"),0,0)])

if __name__ == "__main__": unittest.main()
