from fastapi import APIRouter, HTTPException
from state.store import BUS_STATE_STORE, store_lock, get_all_buses
from services.session import generate_token, hash_token, validate_token
from datetime import datetime, timezone
from pydantic import BaseModel
from typing import Literal

router = APIRouter(prefix="/api")


class ClaimBody(BaseModel):
    bus_id: str
    bus_type: Literal["regular", "pink"] = "regular"


class ReleaseBody(BaseModel):
    bus_id: str
    session_token: str


@router.get("/buses")
async def list_buses():
    return get_all_buses()


@router.post("/buses/claim")
async def claim_bus(body: ClaimBody):
    async with store_lock:
        state = BUS_STATE_STORE.get(body.bus_id)
        if not state:
            raise HTTPException(status_code=404, detail="Unknown bus ID")
        if state.active:
            raise HTTPException(status_code=409, detail="Bus already claimed")

        token = generate_token()
        state.active = True
        state.bus_type = body.bus_type
        state.session_token_hash = hash_token(token)
        state.trip_started_at = datetime.now(timezone.utc)
        state.last_updated = datetime.now(timezone.utc)

    return {"success": True, "session_token": token, "bus_id": body.bus_id}


@router.post("/buses/release")
async def release_bus(body: ReleaseBody):
    async with store_lock:
        state = BUS_STATE_STORE.get(body.bus_id)
        if not state:
            raise HTTPException(status_code=404, detail="Unknown bus ID")
        if not state.active:
            raise HTTPException(status_code=400, detail="Bus not active")
        if not validate_token(body.session_token, state.session_token_hash or ""):
            raise HTTPException(status_code=403, detail="Invalid token")

        state.active = False
        state.lat = None
        state.lng = None
        state.session_token_hash = None
        state.speed_kmh = 0.0
        state.trip_started_at = None

    return {"success": True, "message": f"{body.bus_id} released"}