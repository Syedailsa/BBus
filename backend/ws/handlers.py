from datetime import datetime, timezone
from fastapi import WebSocket
from state.store import BUS_STATE_STORE, store_lock
from services.session import generate_token, hash_token, validate_token
from services.geo import haversine_distance, nearest_stop
from ws.schemas import ClaimAck, BusUpdate, BusInactive, ETAUpdate
from ws.hub import hub
from db.sqlite import insert_trip
from config import settings


async def on_claim(ws: WebSocket, bus_id: str, bus_type: str) -> None:
    async with store_lock:
        state = BUS_STATE_STORE.get(bus_id)
        if not state:
            await ws.send_json(ClaimAck(
                success=False, message="Unknown bus ID", bus_id=bus_id
            ).model_dump())
            return

        if state.active:
            await ws.send_json(ClaimAck(
                success=False, message="Bus already claimed", bus_id=bus_id
            ).model_dump())
            return

        token = generate_token()
        state.active = True
        state.bus_type = bus_type
        state.session_token_hash = hash_token(token)
        state.trip_started_at = datetime.now(timezone.utc)
        state.last_updated = datetime.now(timezone.utc)

    await ws.send_json(ClaimAck(
        success=True,
        message=f"You are now live on {bus_id}",
        session_token=token,
        bus_id=bus_id,
    ).model_dump())


async def on_gps_ping(bus_id: str, lat: float, lng: float,
                       accuracy: float, session_token: str) -> None:
    async with store_lock:
        state = BUS_STATE_STORE.get(bus_id)
        if not state or not state.active:
            return
        if not validate_token(session_token, state.session_token_hash or ""):
            return

        # compute speed from last position
        speed = 0.0
        if state.lat is not None and state.lng is not None and state.last_updated:
            dist = haversine_distance(state.lat, state.lng, lat, lng)
            elapsed = (datetime.now(timezone.utc) - state.last_updated.replace(
                tzinfo=timezone.utc)).total_seconds()
            if elapsed > 0:
                speed = (dist / elapsed) * 3.6  # m/s to km/h

        state.lat = lat
        state.lng = lng
        state.speed_kmh = speed
        state.last_updated = datetime.now(timezone.utc)

    # broadcast position to all commuter browsers
    await hub.broadcast(BusUpdate(
        bus_id=bus_id,
        lat=lat,
        lng=lng,
        bus_type=state.bus_type,
        speed_kmh=speed,
        timestamp=datetime.now(timezone.utc),
    ).model_dump(mode="json"))

    # broadcast ETA to nearest stop
    stop = nearest_stop(lat, lng)
    from services.eta import get_eta
    eta = await get_eta(bus_id, lat, lng, stop)
    await hub.broadcast(ETAUpdate(
        bus_id=bus_id,
        stop_id=stop.stop_id,
        eta_seconds=eta.eta_seconds,
        eta_label=eta.eta_label,
    ).model_dump())


async def on_release(ws: WebSocket, bus_id: str, session_token: str) -> None:
    async with store_lock:
        state = BUS_STATE_STORE.get(bus_id)
        if not state or not state.active:
            return
        if not validate_token(session_token, state.session_token_hash or ""):
            return

        started_at = state.trip_started_at or datetime.now(timezone.utc)
        state.active = False
        state.lat = None
        state.lng = None
        state.session_token_hash = None
        state.speed_kmh = 0.0
        state.trip_started_at = None

    await insert_trip(
        bus_id=bus_id,
        started_at=started_at,
        ended_at=datetime.now(timezone.utc),
        total_pings=0,
        reason_ended="manual",
    )

    await hub.broadcast(BusInactive(
        bus_id=bus_id, reason="released"
    ).model_dump())


async def on_subscribe(ws: WebSocket, stop_id: int | None) -> None:
    # Just an acknowledgement for now — stop preference is handled client-side
    await ws.send_json({"type": "SUBSCRIBED", "stop_id": stop_id})