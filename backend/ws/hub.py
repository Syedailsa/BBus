from fastapi import WebSocket
import json


class ConnectionManager:
    def __init__(self):
        self.bus_connections: dict[str, WebSocket] = {}
        self.commuter_connections: set[WebSocket] = set()

    async def connect_bus(self, bus_id: str, ws: WebSocket):
        await ws.accept()
        self.bus_connections[bus_id] = ws

    async def connect_commuter(self, ws: WebSocket):
        await ws.accept()
        self.commuter_connections.add(ws)

    def disconnect_bus(self, bus_id: str):
        self.bus_connections.pop(bus_id, None)

    def disconnect_commuter(self, ws: WebSocket):
        self.commuter_connections.discard(ws)

    async def broadcast(self, message: dict):
        dead = set()
        for ws in self.commuter_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.commuter_connections.discard(ws)

    async def broadcast_alert(self, message: dict):
        await self.broadcast(message)

    async def send_to_bus(self, bus_id: str, message: dict):
        ws = self.bus_connections.get(bus_id)
        if ws:
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect_bus(bus_id)


hub = ConnectionManager()