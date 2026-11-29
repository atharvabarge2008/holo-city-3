import sqlite3
import os
from pathlib import Path

# Respect DATABASE_URL env var (Render persistent disk) or fall back to project root.
# DATABASE_URL format: sqlite:////absolute/path/to/file.db  (4 slashes = absolute)
#                 or:  sqlite:///./relative.db               (3 slashes = relative)
_db_url = os.environ.get("DATABASE_URL", "")
if _db_url.startswith("sqlite:///"):
    _raw = _db_url[len("sqlite:///"):]
    if _raw.startswith("/"):
        DB_PATH = Path(_raw)
    else:
        DB_PATH = Path(_raw.lstrip("./") or "holo_city.db")
else:
    DB_PATH = Path(__file__).parent.parent.parent / "holo_city.db"

# Ensure parent directory exists (important for /var/data mount on Render)
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_connection():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    with get_connection() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS buildings (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                type TEXT NOT NULL,
                floors INTEGER NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                risk_score REAL DEFAULT 0.0,
                year_built INTEGER,
                occupancy INTEGER,
                synthetic BOOLEAN DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS road_nodes (
                id INTEGER PRIMARY KEY,
                name TEXT,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                node_type TEXT DEFAULT 'intersection'
            );

            CREATE TABLE IF NOT EXISTS road_edges (
                id INTEGER PRIMARY KEY,
                from_node INTEGER NOT NULL,
                to_node INTEGER NOT NULL,
                length_m REAL NOT NULL,
                speed_kmh REAL DEFAULT 50.0,
                blocked BOOLEAN DEFAULT 0,
                flood_risk REAL DEFAULT 0.0,
                road_type TEXT DEFAULT 'primary',
                FOREIGN KEY (from_node) REFERENCES road_nodes(id),
                FOREIGN KEY (to_node) REFERENCES road_nodes(id)
            );

            CREATE TABLE IF NOT EXISTS terrain_cells (
                id INTEGER PRIMARY KEY,
                grid_x INTEGER NOT NULL,
                grid_y INTEGER NOT NULL,
                elevation_m REAL NOT NULL,
                permeability REAL DEFAULT 0.5,
                land_use TEXT DEFAULT 'urban',
                water_depth REAL DEFAULT 0.0
            );

            CREATE TABLE IF NOT EXISTS flood_scenarios (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                rainfall_mm_hr REAL NOT NULL,
                duration_hr REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                affected_buildings INTEGER DEFAULT 0,
                max_depth_m REAL DEFAULT 0.0
            );

            CREATE TABLE IF NOT EXISTS analysis_results (
                id INTEGER PRIMARY KEY,
                type TEXT NOT NULL,
                input_data TEXT,
                result_data TEXT,
                risk_score REAL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.commit()
    seed_demo_data()


def seed_demo_data():
    """Seed synthetic demonstration data if tables are empty."""
    with get_connection() as conn:
        count = conn.execute("SELECT COUNT(*) FROM buildings").fetchone()[0]
        if count > 0:
            return  # Already seeded

        # Seed buildings (synthetic demo data, clearly labelled)
        buildings = [
            ("City Hall", "government", 5, 51.505, -0.09, 0.15, 1962, 500),
            ("Central Hospital", "healthcare", 8, 51.506, -0.088, 0.25, 1985, 800),
            ("Metro Station A", "transport", 2, 51.504, -0.092, 0.35, 2001, 2000),
            ("Commercial Tower 1", "commercial", 20, 51.507, -0.087, 0.20, 2010, 1200),
            ("Commercial Tower 2", "commercial", 18, 51.508, -0.086, 0.18, 2015, 1100),
            ("University Campus", "education", 4, 51.503, -0.094, 0.10, 1955, 3000),
            ("Residential Block A", "residential", 6, 51.502, -0.091, 0.30, 1978, 400),
            ("Residential Block B", "residential", 8, 51.501, -0.089, 0.28, 1982, 600),
            ("Power Substation", "infrastructure", 1, 51.506, -0.095, 0.55, 1990, 20),
            ("Water Treatment Plant", "infrastructure", 2, 51.500, -0.093, 0.60, 1975, 50),
            ("Shopping Centre", "commercial", 3, 51.509, -0.084, 0.15, 2005, 5000),
            ("Fire Station", "emergency", 2, 51.504, -0.096, 0.08, 1998, 80),
            ("Police HQ", "emergency", 4, 51.507, -0.093, 0.10, 2000, 200),
            ("Central Park Lodge", "recreation", 1, 51.510, -0.090, 0.05, 2003, 100),
            ("Bridge Control", "infrastructure", 1, 51.499, -0.087, 0.70, 1965, 10),
        ]
        conn.executemany(
            "INSERT INTO buildings (name, type, floors, lat, lng, risk_score, year_built, occupancy) VALUES (?,?,?,?,?,?,?,?)",
            buildings
        )

        # Seed road network nodes (10x10 grid = 25 key nodes)
        import math
        nodes = []
        node_id = 1
        for i in range(5):
            for j in range(5):
                lat = 51.498 + i * 0.003
                lng = -0.098 + j * 0.003
                name = f"Node_{i}_{j}"
                nodes.append((node_id, name, lat, lng, "intersection"))
                node_id += 1
        conn.executemany(
            "INSERT INTO road_nodes (id, name, lat, lng, node_type) VALUES (?,?,?,?,?)",
            nodes
        )

        # Seed road edges (grid connections)
        edges = []
        edge_id = 1
        for i in range(5):
            for j in range(5):
                nid = i * 5 + j + 1
                # Horizontal
                if j < 4:
                    nid2 = i * 5 + j + 2
                    dist = 333.0
                    edges.append((edge_id, nid, nid2, dist, 50.0, 0, 0.0, "primary"))
                    edge_id += 1
                # Vertical
                if i < 4:
                    nid2 = (i + 1) * 5 + j + 1
                    dist = 333.0
                    edges.append((edge_id, nid, nid2, dist, 50.0, 0, 0.0, "primary"))
                    edge_id += 1
        # Add some diagonal shortcuts
        for i in range(4):
            for j in range(4):
                nid = i * 5 + j + 1
                nid2 = (i + 1) * 5 + j + 2
                dist = 471.0
                edges.append((edge_id, nid, nid2, dist, 30.0, 0, 0.0, "secondary"))
                edge_id += 1

        conn.executemany(
            "INSERT INTO road_edges (id, from_node, to_node, length_m, speed_kmh, blocked, flood_risk, road_type) VALUES (?,?,?,?,?,?,?,?)",
            edges
        )

        # Seed terrain grid (25x25)
        import random
        random.seed(42)
        terrain = []
        cell_id = 1
        for x in range(25):
            for y in range(25):
                # Synthetic elevation: basin shape (lower in center)
                cx, cy = 12, 12
                dist = math.sqrt((x - cx)**2 + (y - cy)**2)
                elev = 5.0 + dist * 0.8 + random.gauss(0, 0.5)
                elev = max(0.5, elev)
                # Land use
                if 10 <= x <= 14 and 10 <= y <= 14:
                    land_use = "park"
                    perm = 0.8
                elif x < 3 or x > 21 or y < 3 or y > 21:
                    land_use = "suburban"
                    perm = 0.6
                else:
                    land_use = "urban"
                    perm = 0.2 + random.random() * 0.2
                terrain.append((cell_id, x, y, round(elev, 2), round(perm, 2), land_use))
                cell_id += 1

        conn.executemany(
            "INSERT INTO terrain_cells (id, grid_x, grid_y, elevation_m, permeability, land_use) VALUES (?,?,?,?,?,?)",
            terrain
        )

        conn.commit()
