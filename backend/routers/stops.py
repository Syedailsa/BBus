from fastapi import APIRouter
from services.stops_data import get_stops

router = APIRouter(prefix="/api")


@router.get("/stops")
async def list_stops(route: str = "R3"):
    return get_stops()