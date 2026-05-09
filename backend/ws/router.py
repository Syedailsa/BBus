from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from ws.hub import hub
from ws.handlers import on_claim, on_gps_ping, on_release, on_subscribe
import json

ws_router = APIRouter()


@ws_router.websocket("/ws/bus/{bus_id}")
async def bus_endpoint(ws: WebSocket, bus_id: str):
    await hub.connect_bus(bus_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            msg_type = data.get("type")

            if msg_type == "CLAIM_BUS":
                await on_claim(ws, bus_id, data.get("bus_type", "regular"))

            elif msg_type == "GPS_PING":
                await on_gps_ping(
                    bus_id,
                    data["lat"], data["lng"],
                    data.get("accuracy", 0),
                    data.get("session_token", ""),
                )

            elif msg_type == "RELEASE_BUS":
                await on_release(ws, bus_id, data.get("session_token", ""))

    except WebSocketDisconnect:
        hub.disconnect_bus(bus_id)


@ws_router.websocket("/ws/commuter")
async def commuter_endpoint(ws: WebSocket):
    await hub.connect_commuter(ws)
    try:
        while True:
            data = await ws.receive_json()
            if data.get("type") == "SUBSCRIBE":
                await on_subscribe(ws, data.get("stop_id"))
    except WebSocketDisconnect:
        hub.disconnect_commuter(ws)