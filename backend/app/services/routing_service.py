"""
Emergency Routing Engine — Dijkstra + A* on the synthetic road network.
"""

import heapq
import math
from typing import Optional
from app.core.database import get_connection


def haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def _build_graph(blocked_edges: list[int] = None, flood_cells=None):
    """Load road network from DB and build adjacency list."""
    blocked = set(blocked_edges or [])
    with get_connection() as conn:
        nodes = {
            row["id"]: {"lat": row["lat"], "lng": row["lng"], "name": row["name"]}
            for row in conn.execute("SELECT * FROM road_nodes").fetchall()
        }
        edges = conn.execute("SELECT * FROM road_edges").fetchall()

    graph = {nid: [] for nid in nodes}
    edge_list = []
    for e in edges:
        if e["id"] in blocked or e["blocked"]:
            continue
        # Weight = travel time (seconds) adjusted for flood risk
        base_time = (e["length_m"] / 1000.0) / max(1.0, e["speed_kmh"]) * 3600
        flood_penalty = 1.0 + e["flood_risk"] * 3.0  # flood doubles/triples time
        weight = base_time * flood_penalty

        graph[e["from_node"]].append((e["to_node"], weight, e["id"], e["length_m"]))
        graph[e["to_node"]].append((e["from_node"], weight, e["id"], e["length_m"]))
        edge_list.append(dict(e))

    return graph, nodes, edge_list


def dijkstra(start: int, end: int, blocked_edges: list[int] = None) -> dict:
    graph, nodes, edge_list = _build_graph(blocked_edges)

    if start not in nodes or end not in nodes:
        return {"error": f"Node {start} or {end} not found in road network"}

    dist = {n: math.inf for n in nodes}
    prev = {n: None for n in nodes}
    prev_edge = {n: None for n in nodes}
    dist[start] = 0
    pq = [(0.0, start)]

    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        if u == end:
            break
        for v, w, eid, length in graph.get(u, []):
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                prev[v] = u
                prev_edge[v] = eid
                heapq.heappush(pq, (nd, v))

    if dist[end] == math.inf:
        return {
            "reachable": False,
            "message": "No route found — destination is unreachable with current road closures.",
            "path_nodes": [],
            "path_edges": [],
        }

    # Reconstruct path
    path_nodes = []
    path_edges = []
    cur = end
    while cur is not None:
        path_nodes.append(cur)
        if prev_edge[cur] is not None:
            path_edges.append(prev_edge[cur])
        cur = prev[cur]
    path_nodes.reverse()
    path_edges.reverse()

    # Calculate total distance
    total_dist = sum(
        next((e["length_m"] for e in edge_list if e["id"] == eid), 0)
        for eid in path_edges
    )
    travel_time_s = dist[end]

    path_coords = [
        {"node_id": nid, "lat": nodes[nid]["lat"], "lng": nodes[nid]["lng"], "name": nodes[nid].get("name", "")}
        for nid in path_nodes
    ]

    return {
        "reachable": True,
        "algorithm": "Dijkstra",
        "start_node": start,
        "end_node": end,
        "path_nodes": path_nodes,
        "path_coords": path_coords,
        "path_edges": path_edges,
        "total_distance_m": round(total_dist, 1),
        "total_distance_km": round(total_dist / 1000, 2),
        "estimated_travel_time_s": round(travel_time_s, 1),
        "estimated_travel_time_min": round(travel_time_s / 60, 1),
        "blocked_edges_applied": blocked_edges or [],
    }


def a_star(start: int, end: int, blocked_edges: list[int] = None) -> dict:
    graph, nodes, edge_list = _build_graph(blocked_edges)

    if start not in nodes or end not in nodes:
        return {"error": f"Node {start} or {end} not found"}

    def heuristic(nid: int) -> float:
        n = nodes[nid]
        e = nodes[end]
        return haversine(n["lat"], n["lng"], e["lat"], e["lng"]) / 50000 * 3600  # ~50km/h approx

    dist = {n: math.inf for n in nodes}
    prev = {n: None for n in nodes}
    prev_edge = {n: None for n in nodes}
    dist[start] = 0
    pq = [(heuristic(start), 0.0, start)]

    while pq:
        _, d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        if u == end:
            break
        for v, w, eid, length in graph.get(u, []):
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                prev[v] = u
                prev_edge[v] = eid
                heapq.heappush(pq, (nd + heuristic(v), nd, v))

    if dist[end] == math.inf:
        return {"reachable": False, "message": "No route found.", "path_nodes": [], "path_coords": []}

    path_nodes, path_edges = [], []
    cur = end
    while cur is not None:
        path_nodes.append(cur)
        if prev_edge[cur] is not None:
            path_edges.append(prev_edge[cur])
        cur = prev[cur]
    path_nodes.reverse()
    path_edges.reverse()

    total_dist = sum(
        next((e["length_m"] for e in edge_list if e["id"] == eid), 0)
        for eid in path_edges
    )
    path_coords = [
        {"node_id": nid, "lat": nodes[nid]["lat"], "lng": nodes[nid]["lng"], "name": nodes[nid].get("name", "")}
        for nid in path_nodes
    ]

    return {
        "reachable": True,
        "algorithm": "A*",
        "start_node": start,
        "end_node": end,
        "path_nodes": path_nodes,
        "path_coords": path_coords,
        "path_edges": path_edges,
        "total_distance_m": round(total_dist, 1),
        "total_distance_km": round(total_dist / 1000, 2),
        "estimated_travel_time_s": round(dist[end], 1),
        "estimated_travel_time_min": round(dist[end] / 60, 1),
        "blocked_edges_applied": blocked_edges or [],
    }


def get_road_network() -> dict:
    with get_connection() as conn:
        nodes = [dict(r) for r in conn.execute("SELECT * FROM road_nodes").fetchall()]
        edges = [dict(r) for r in conn.execute("SELECT * FROM road_edges").fetchall()]
    return {"nodes": nodes, "edges": edges}


def toggle_road_closure(edge_id: int, blocked: bool) -> dict:
    with get_connection() as conn:
        conn.execute("UPDATE road_edges SET blocked=? WHERE id=?", (1 if blocked else 0, edge_id))
        conn.commit()
    return {"edge_id": edge_id, "blocked": blocked}


def apply_flood_to_routes(flood_grid: list) -> int:
    """Update road edge flood_risk based on simulation output."""
    # Map affected cells to road segments (simplified proximity)
    high_risk_cells = {(c["x"], c["y"]) for c in flood_grid if c["water_depth_m"] > 0.3}
    with get_connection() as conn:
        edges = conn.execute("SELECT id, from_node, to_node FROM road_edges").fetchall()
        nodes = {r["id"]: (r["lat"], r["lng"]) for r in conn.execute("SELECT id, lat, lng FROM road_nodes").fetchall()}
        updated = 0
        LAT_MIN, LAT_MAX = 51.498, 51.510
        LNG_MIN, LNG_MAX = -0.098, -0.086
        GRID = 25
        for e in edges:
            fn = nodes.get(e["from_node"])
            if fn:
                bx = int((fn[0] - LAT_MIN) / (LAT_MAX - LAT_MIN) * (GRID - 1))
                by = int((fn[1] - LNG_MIN) / (LNG_MAX - LNG_MIN) * (GRID - 1))
                risk = 0.8 if (bx, by) in high_risk_cells else 0.0
                conn.execute("UPDATE road_edges SET flood_risk=? WHERE id=?", (risk, e["id"]))
                if risk > 0:
                    updated += 1
        conn.commit()
    return updated
