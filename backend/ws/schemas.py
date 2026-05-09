from pydantic import BaseModel
from typing import Literal
from datetime import datetime


class GPSPing(BaseModel):
    type: Literal["GPS_PING"] = "GPS_PING"
    bus_id: str
    lat: float
    lng: float
    accuracy: float
    timestamp: datetime
    session_token: str


class ClaimBus(BaseModel):
    type: Literal["CLAIM_BUS"] = "CLAIM_BUS"
    bus_id: str
    bus_type: Literal["regular", "pink"]


class ReleaseBus(BaseModel):
    type: Literal["RELEASE_BUS"] = "RELEASE_BUS"
    bus_id: str
    session_token: str


class Subscribe(BaseModel):
    type: Literal["SUBSCRIBE"] = "SUBSCRIBE"
    stop_id: int | None = None


class BusUpdate(BaseModel):
    type: Literal["BUS_UPDATE"] = "BUS_UPDATE"
    bus_id: str
    lat: float
    lng: float
    bus_type: Literal["regular", "pink"]
    speed_kmh: float
    timestamp: datetime


class ETAUpdate(BaseModel):
    type: Literal["ETA_UPDATE"] = "ETA_UPDATE"
    bus_id: str
    stop_id: int
    eta_seconds: int
    eta_label: str


class AlertBroadcast(BaseModel):
    type: Literal["ALERT"] = "ALERT"
    alert_id: str
    bus_id: str
    alert_type: str
    severity: str
    message: str
    timestamp: datetime


class BusInactive(BaseModel):
    type: Literal["BUS_INACTIVE"] = "BUS_INACTIVE"
    bus_id: str
    reason: str


class ClaimAck(BaseModel):
    type: Literal["CLAIM_ACK"] = "CLAIM_ACK"
    success: bool
    message: str
    session_token: str | None = None
    bus_id: str