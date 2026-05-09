from pydantic import BaseModel


class Stop(BaseModel):
    stop_id: int
    name: str
    lat: float
    lng: float
    is_terminal: bool = False


class ETAResult(BaseModel):
    bus_id: str
    stop_id: int
    eta_seconds: int
    eta_label: str        # e.g. "~4 min"
    is_estimate: bool     # True if fallback straight-line calc was used