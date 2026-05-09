from pydantic import BaseModel
from typing import Literal
from datetime import datetime


class BusState(BaseModel):
    bus_id: str
    bus_type: Literal["regular", "pink"]
    active: bool = False
    lat: float | None = None
    lng: float | None = None
    speed_kmh: float = 0.0
    bearing: float = 0.0
    session_token_hash: str | None = None
    last_updated: datetime | None = None
    trip_started_at: datetime | None = None
    current_stop_idx: int = 0


class BusSnapshot(BaseModel):
    bus_id: str
    bus_type: Literal["regular", "pink"]
    lat: float
    lng: float
    speed_kmh: float
    bearing: float
    current_stop_idx: int
    snapshot_at: datetime


class GPSPing(BaseModel):
    type: Literal["GPS_PING"] = "GPS_PING"
    bus_id: str
    lat: float
    lng: float
    accuracy: float
    timestamp: datetime
    session_token: str


class ClaimRequest(BaseModel):
    type: Literal["CLAIM_BUS"] = "CLAIM_BUS"
    bus_id: str
    bus_type: Literal["regular", "pink"]
    session_token: str | None = None


class ClaimResponse(BaseModel):
    type: Literal["CLAIM_ACK"] = "CLAIM_ACK"
    success: bool
    message: str
    session_token: str | None = None
    bus_id: str