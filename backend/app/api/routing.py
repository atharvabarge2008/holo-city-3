from fastapi import APIRouter, HTTPException
from app.models.schemas import RouteRequest
from app.services.routing_service import dijkstra, a_star, get_road_network, toggle_road_closure

router = APIRouter(prefix="/routing", tags=["routing"])


@router.get("/network")
async def road_network():
    return get_road_network()


@router.post("/calculate")
async def calculate_route(req: RouteRequest):
    if req.algorithm == "astar":
        result = a_star(req.start_node, req.end_node, req.blocked_edges)
    else:
        result = dijkstra(req.start_node, req.end_node, req.blocked_edges)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/block/{edge_id}")
async def block_road(edge_id: int):
    return toggle_road_closure(edge_id, True)


@router.post("/unblock/{edge_id}")
async def unblock_road(edge_id: int):
    return toggle_road_closure(edge_id, False)


@router.get("/nodes")
async def get_nodes():
    net = get_road_network()
    return {"nodes": net["nodes"]}
