from fastapi import APIRouter
from db.sqlite import get_recent_alerts

router = APIRouter(prefix="/api")


@router.get("/alerts")
async def list_alerts(limit: int = 20):
    return await get_recent_alerts(limit)