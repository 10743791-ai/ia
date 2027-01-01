"""Memoria local educativa para agentes IA. Almacenamiento JSONL local.
No cifra datos ni realiza llamadas de red. Guarda solo texto explícitamente enviado.
"""
import argparse, json, os, re, tempfile, uuid
from datetime import datetime, timezone
from pathlib import Path

def tokens(text):
    return set(re.findall(r"[^\W_]+", text.casefold(), flags=re.UNICODE))

class LocalMemory:
    def __init__(self, path):
        self.path = Path(path).expanduser()

    def _read(self):
        if not self.path.exists(): return []
        rows = []
        with self.path.open(encoding="utf-8") as stream:
            for n, line in enumerate(stream, 1):
                if not line.strip(): continue
                try: item = json.loads(line)
                except json.JSONDecodeError as exc: raise ValueError(f"JSON inválido en línea {n}") from exc
                if not isinstance(item, dict) or not isinstance(item.get("id"), str) or not isinstance(item.get("text"), str):
                    raise ValueError(f"Registro inválido en línea {n}")
                rows.append(item)
        return rows

    def add(self, text, tags=None):
        if not isinstance(text, str) or not text.strip() or len(text) > 10000:
            raise ValueError("Texto requerido; máximo 10 000 caracteres.")
        tags = [] if tags is None else tags
        if not isinstance(tags, list) or not all(isinstance(x, str) and len(x) <= 64 for x in tags):
            raise ValueError("tags debe ser una lista de textos de hasta 64 caracteres.")
        self.path.parent.mkdir(parents=True, exist_ok=True)
        row = {"id": str(uuid.uuid4()), "created_at": datetime.now(timezone.utc).isoformat(),
               "text": text.strip(), "tags": tags}
        with self.path.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps(row, ensure_ascii=False) + "\n")
        try: os.chmod(self.path, 0o600)
        except OSError: pass
        return row

    def search(self, query, limit=10):
        if not isinstance(query, str) or not query.strip() or not isinstance(limit, int) or not 1 <= limit <= 100:
            raise ValueError("Consulta requerida y límite entre 1 y 100.")
        terms, scored = tokens(query), []
        for row in self._read():
            score = len(terms & tokens(row["text"] + " " + " ".join(row.get("tags", []))))
            if score: scored.append((score, row))
        scored.sort(key=lambda pair: (-pair[0], pair[1].get("created_at", "")))
        return [row for _, row in scored[:limit]]

    def delete(self, memory_id):
        rows = self._read()
        kept = [row for row in rows if row["id"] != memory_id]
        if len(kept) == len(rows): return False
        self._replace(kept)
        return True

    def export(self, destination):
        target = Path(destination).expanduser()
        target.parent.mkdir(parents=True, exist_ok=True)
        rows = self._read()
        target.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        try: os.chmod(target, 0o600)
        except OSError: pass
        return len(rows)

    def _replace(self, rows):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fd, name = tempfile.mkstemp(dir=str(self.path.parent), prefix=".memory-")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as stream:
                for row in rows: stream.write(json.dumps(row, ensure_ascii=False) + "\n")
            os.replace(name, self.path)
            try: os.chmod(self.path, 0o600)
            except OSError: pass
        finally:
            if os.path.exists(name): os.unlink(name)

def main():
    parser = argparse.ArgumentParser(description="Memoria local explícita para experimentos IA.")
    parser.add_argument("--db", default="data/ai-memory.jsonl")
    commands = parser.add_subparsers(dest="command", required=True)
    add = commands.add_parser("add"); add.add_argument("text"); add.add_argument("--tag", action="append", default=[])
    search = commands.add_parser("search"); search.add_argument("query"); search.add_argument("--limit", type=int, default=10)
    delete = commands.add_parser("delete"); delete.add_argument("memory_id")
    export = commands.add_parser("export"); export.add_argument("destination")
    args = parser.parse_args(); store = LocalMemory(args.db)
    if args.command == "add": print(store.add(args.text, args.tag)["id"])
    elif args.command == "search": print(json.dumps(store.search(args.query, args.limit), ensure_ascii=False, indent=2))
    elif args.command == "delete": print("Eliminado." if store.delete(args.memory_id) else "ID no encontrado.")
    elif args.command == "export": print(f"Exportados: {store.export(args.destination)}")

if __name__ == "__main__": main()
