"""
GPS Simulator — Simulates a conductor claiming a bus and sending GPS pings.
This tests the entire pipeline: REST claim → WebSocket GPS → Commuter broadcast.

Usage: python test_gps_sim.py
"""
import asyncio
import aiohttp
import json
import time

API_BASE = "http://localhost:8000"
WS_BASE = "ws://localhost:8000"

# Simulate R-3 route: Power House → Nasir Jump (subset of real coords)
ROUTE_POINTS = [
    (24.9420, 67.0530),  # Power House
    (24.9350, 67.0480),  # UP More
    (24.9270, 67.0440),  # between
    (24.9200, 67.0420),  # between
    (24.9120, 67.0450),  # Nagan Chowrangi
    (24.9050, 67.0470),  # between
    (24.8980, 67.0500),  # Sakhi Hasan
    (24.8920, 67.0530),  # between
    (24.8860, 67.0560),  # 5 Star Chowrangi
    (24.8800, 67.0590),  # between
    (24.8740, 67.0620),  # KDA Chowrangi
    (24.8680, 67.0650),  # between
    (24.8620, 67.0680),  # Board Office
    (24.8560, 67.0710),  # between
    (24.8500, 67.0740),  # Nazimabad
    (24.8440, 67.0770),  # between
    (24.8380, 67.0810),  # Liaquatabad
    (24.8320, 67.0860),  # between
    (24.8260, 67.0920),  # Essa Nagri
    (24.8200, 67.0980),  # between
    (24.8150, 67.1040),  # Civic Centre
    (24.8100, 67.1090),  # between
    (24.8220, 67.1150),  # Nasir Jump
]

BUS_ID = "R3-01"
BUS_TYPE = "regular"


async def main():
    async with aiohttp.ClientSession() as session:
        # Step 1: Claim the bus via REST API
        print(f"[1] Claiming bus {BUS_ID}...")
        async with session.post(
            f"{API_BASE}/api/buses/claim",
            json={"bus_id": BUS_ID, "bus_type": BUS_TYPE},
        ) as resp:
            if resp.status != 200:
                text = await resp.text()
                print(f"    FAIL: {resp.status} — {text}")
                return
            data = await resp.json()
            token = data["session_token"]
            print(f"    OK — session_token: {token[:12]}...")

        # Step 2: Open WebSocket as the bus conductor
        print(f"[2] Connecting WebSocket /ws/bus/{BUS_ID}...")
        async with session.ws_connect(f"{WS_BASE}/ws/bus/{BUS_ID}") as ws:
            print("    Connected!")

            # Step 3: Send GPS pings along the route
            print(f"[3] Sending {len(ROUTE_POINTS)} GPS pings (one every 3s)...\n")
            for i, (lat, lng) in enumerate(ROUTE_POINTS):
                ping = {
                    "type": "GPS_PING",
                    "bus_id": BUS_ID,
                    "lat": lat,
                    "lng": lng,
                    "accuracy": 8.0,
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "session_token": token,
                }
                await ws.send_json(ping)
                print(f"    [{i+1}/{len(ROUTE_POINTS)}] Sent GPS → lat={lat:.4f}, lng={lng:.4f}")

                # Check for any responses
                try:
                    msg = await asyncio.wait_for(ws.receive(), timeout=1.0)
                    if msg.type == aiohttp.WSMsgType.TEXT:
                        resp_data = json.loads(msg.data)
                        print(f"           ← Server: {resp_data.get('type', 'unknown')}")
                except asyncio.TimeoutError:
                    pass

                await asyncio.sleep(3)

            # Step 4: Release the bus
            print(f"\n[4] Releasing bus {BUS_ID}...")
            release = {
                "type": "RELEASE_BUS",
                "bus_id": BUS_ID,
                "session_token": token,
            }
            await ws.send_json(release)
            print("    Bus released!")

        # Also release via REST
        async with session.post(
            f"{API_BASE}/api/buses/release",
            json={"bus_id": BUS_ID, "session_token": token},
        ) as resp:
            print(f"    REST release: {resp.status}")

    print("\n✅ Simulation complete!")


if __name__ == "__main__":
    asyncio.run(main())
