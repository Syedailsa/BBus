from pydantic import BaseModel
from typing import Literal, TypedDict
from datetime import datetime


AlertType = Literal["STALLED", "DELAYED", "ROUTE_DEVIATION", "BACK_ON_TRACK"]
Severity = Literal["INFO", "WARNING", "CRITICAL"]


class AlertMessage(BaseModel):
    alert_id: str
    bus_id: str
    alert_type: AlertType
    severity: Severity
    message: str
    lat: float | None = None
    lng: float | None = None
    created_at: datetime
    resolved_at: datetime | None = None
    reasoning: str | None = None


class AnomalyDetected(BaseModel):
    bus_id: str
    alert_type: AlertType
    severity: Severity
    duration_seconds: int
    nearest_stop_name: str
    lat: float
    lng: float


# TypedDict for LangGraph — not Pydantic
from models.bus import BusSnapshot

class AgentState(TypedDict):
    buses: list[BusSnapshot]
    prev_snapshots: dict[str, BusSnapshot]
    anomalies: list[AnomalyDetected]
    alerts_to_emit: list[AlertMessage]
    cycle_ts: datetime