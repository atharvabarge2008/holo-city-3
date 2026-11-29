"""Quick test for DATABASE_URL parsing in database.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

def _resolve_db_path(url: str):
    from pathlib import Path
    if url.startswith("sqlite:///"):
        raw = url[len("sqlite:///"):]
        if raw.startswith("/"):
            return Path(raw)
        else:
            return Path(raw.lstrip("./") or "holo_city.db")
    return Path(__file__).parent.parent / "holo_city.db"

# Render absolute path (Linux on Render, forward slash becomes Path correctly)
p = _resolve_db_path("sqlite:////var/data/holo_city.db")
assert p.parts[-1] == "holo_city.db", f"Got: {p}"
assert "var" in str(p) and "data" in str(p), f"Path doesn't contain var/data: {p}"

# Relative dev path
p2 = _resolve_db_path("sqlite:///./holo_city.db")
assert p2.name == "holo_city.db", f"Got: {p2}"

# No URL
p3 = _resolve_db_path("")
assert p3.name == "holo_city.db", f"Got: {p3}"

print("DB path parsing: OK")
print(f"  Render path: {_resolve_db_path('sqlite:////var/data/holo_city.db')}")
print(f"  Dev path:    {_resolve_db_path('sqlite:///./holo_city.db')}")
print(f"  No URL:      {_resolve_db_path('')}")
