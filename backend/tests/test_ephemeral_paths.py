"""
Simulate the Render Free environment: DATABASE_URL=/tmp/holo_city/holo_city.db
Verifies database.py resolves the path, creates the dir, initializes the DB,
and seeds synthetic data on a fresh (empty) database.
"""
import os
import sys
import shutil
import tempfile
import sqlite3
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Use a temp dir standing in for /tmp (Windows-safe)
FAKE_TMP = Path(tempfile.mkdtemp(prefix="holo_sim_"))
DB_FILE = FAKE_TMP / "holo_city" / "holo_city.db"

# Set the env BEFORE importing database.py (it reads at module load)
os.environ["DATABASE_URL"] = f"sqlite:///{DB_FILE.as_posix()}"  # absolute posix path like Render's

from app.core import database  # noqa: E402

# 1. DB_PATH resolved correctly
assert database.DB_PATH == Path(DB_FILE), f"DB_PATH={database.DB_PATH}, expected {DB_FILE}"
print(f"OK  DB_PATH resolves to: {database.DB_PATH}")

# 2. Parent directory auto-created
assert database.DB_PATH.parent.exists(), "Parent dir was not created"
print(f"OK  Directory auto-created: {database.DB_PATH.parent}")

# 3. init_db + seed on a FRESH database
database.init_db()

with database.get_connection() as conn:
    buildings = conn.execute("SELECT COUNT(*) FROM buildings").fetchone()[0]
    nodes = conn.execute("SELECT COUNT(*) FROM road_nodes").fetchone()[0]
    edges = conn.execute("SELECT COUNT(*) FROM road_edges").fetchone()[0]
    terrain = conn.execute("SELECT COUNT(*) FROM terrain_cells").fetchone()[0]

assert buildings == 15, f"Expected 15 buildings, got {buildings}"
assert nodes == 25, f"Expected 25 nodes, got {nodes}"
assert edges == 56, f"Expected 56 edges, got {edges}"
assert terrain == 625, f"Expected 625 terrain cells, got {terrain}"
print(f"OK  Seeded fresh DB: {buildings} buildings, {nodes} nodes, {edges} edges, {terrain} terrain cells")

# 4. Simulate restart: new process, new empty /tmp → re-seeds.
# Run a subprocess with the same env and a wiped dir (avoids Windows file locks).
import subprocess
shutil.rmtree(FAKE_TMP / "holo_city", ignore_errors=True)
sub_test = '''
import os, sys
sys.path.insert(0, r"{backend}")
os.environ["DATABASE_URL"] = "{db_url}"
from app.core import database
database.init_db()
with database.get_connection() as conn:
    print(conn.execute("SELECT COUNT(*) FROM buildings").fetchone()[0])
'''.format(
    backend=os.path.dirname(os.path.dirname(__file__)),
    db_url=os.environ["DATABASE_URL"],
)
r = subprocess.run([sys.executable, "-c", sub_test], capture_output=True, text=True, cwd=os.path.dirname(os.path.dirname(__file__)))
assert r.returncode == 0, f"Subprocess failed: {r.stderr}"
assert r.stdout.strip().endswith("15"), f"Re-seed failed: {r.stdout}"
print("OK  Cold-start simulation: new process, empty dir → re-seeded 15 buildings")

# 5. Upload dir creation (as main.py does at startup)
upload_dir = FAKE_TMP / "holo_city" / "uploads"
os.makedirs(upload_dir, exist_ok=True)
assert upload_dir.exists()
print(f"OK  Upload dir creatable: {upload_dir}")

# Cleanup
shutil.rmtree(FAKE_TMP, ignore_errors=True)
print("\nALL EPHEMERAL-PATH TESTS PASSED")
