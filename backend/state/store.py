import asyncio
from typing import Dict
from models.bus import BusState

BUS_STATE_STORE: Dict[str, BusState] = {
    "R3-01": BusState(bus_id="R3-01", bus_type="regular"),
    "R3-02": BusState(bus_id="R3-02", bus_type="regular"),
    "R3-03": BusState(bus_id="R3-03", bus_type="regular"),
    "R3-04": BusState(bus_id="R3-04", bus_type="regular"),
    "R3-05": BusState(bus_id="R3-05", bus_type="regular"),
    "R3-P":  BusState(bus_id="R3-P",  bus_type="pink"),
}

store_lock = asyncio.Lock()


def get_all_buses() -> list[BusState]:
    return list(BUS_STATE_STORE.values())


def get_bus(bus_id: str) -> BusState | None:
    return BUS_STATE_STORE.get(bus_id)


def get_active_buses() -> list[BusState]:
    return [b for b in BUS_STATE_STORE.values() if b.active]