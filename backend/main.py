from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from state.store import get_active_buses, get_all_buses
from db.sqlite import create_tables
from ws.router import ws_router
from routers.bus import router as bus_router
from routers.stops import router as stops_router
from routers.alerts import router as alerts_router
import asyncio
from datetime import datetime, timezone
from ws.hub import hub
from ws.schemas import BusInactive
from state.store import get_active_buses, get_all_buses, BUS_STATE_STORE, store_lock

@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_tables()
    asyncio.create_task(expiry_watcher())
    yield


async def expiry_watcher():
    while True:
        await asyncio.sleep(15)
        async with store_lock:
            for bus_id, state in BUS_STATE_STORE.items():
                if state.active and state.last_updated:
                    age = (datetime.now(timezone.utc) - state.last_updated.replace(
                        tzinfo=timezone.utc)).total_seconds()
                    if age > settings.bus_expiry_seconds:
                        state.active = False
                        state.session_token_hash = None
                        await hub.broadcast(BusInactive(
                            bus_id=bus_id, reason="timeout"
                        ).model_dump())

app = FastAPI(
    title="BusTrack Karachi",
    description="R-3 Live Bus Tracker API",
    version="1.0.0",
    lifespan=lifespan, 
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8081", "http://192.168.100.17:8081"],
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ws_router)
app.include_router(bus_router)
app.include_router(stops_router)
app.include_router(alerts_router)

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "active_buses": len(get_active_buses()),
        "agent_running": False,
    }


@app.get("/api/buses")
async def list_buses():
    return get_all_buses()