# BusTrack Karachi — Backend Documentation
> R-3 Live Bus Tracker · FastAPI · WebSockets · SQLite · LangGraph · Python

---

## What This Backend Does

BusTrack Karachi lets commuters see live R-3 buses on a map and know exactly how many minutes until the next bus arrives at their stop.

Two types of users:

- **Conductor / Passenger on the bus** — opens `/track` on their phone, claims a bus slot, and their phone silently sends GPS every 5 seconds
- **Commuter at the stop** — opens `/` on their phone, sees all active buses on the map, and gets real road-time ETAs to their stop via Google Maps

The backend handles everything in between: receiving GPS, computing ETAs, broadcasting to all watching commuters, detecting stalls, and sending AI-generated alerts.

---

## Completed Features

### ✅ Live GPS Broadcasting
- Conductor's phone sends GPS coordinates every 5 seconds over WebSocket
- Server receives, validates, and instantly broadcasts position to every connected commuter browser
- Bus marker moves in real time on the commuter map

### ✅ Real-Time ETA via Google Maps
- Every GPS ping triggers a Google Maps Directions API call
- Returns real road-time ETA (not straight-line guessing) from bus current position to nearest stop
- Results cached for 5 minutes to avoid hammering the API quota
- Fallback to straight-line distance at 20 km/h if Google Maps is unavailable

### ✅ 6 Bus Slots (5 Regular + 1 Pink)
- `R3-01` to `R3-05` — regular red buses
- `R3-P` — ladies-only pink bus, labelled separately on the map
- Each slot is independent — multiple buses can be tracked simultaneously

### ✅ Bus Claiming & Session Security
- Conductor taps which bus they are on
- Server generates a secret session token and sends it to the browser
- Every GPS ping must include the token — server validates via SHA-256 hash
- Prevents anyone from spoofing a bus position

### ✅ Auto-Expiry
- If a bus stops sending GPS for 90 seconds (tab closed, phone died, etc.), the server automatically marks it inactive
- `BUS_INACTIVE` is broadcast to all commuter browsers — the bus marker disappears from the map
- No stale buses left on the map

### ✅ 19 R-3 Stops Hardcoded
Full stop list with coordinates:
Power House → UP More → Nagan Chowrangi → Sakhi Hasan → 5 Star Chowrangi → KDA Chowrangi → Board Office → Nazimabad Eid Gah Ground → Liaquatabad 10 Number → Essa Nagri → Civic Centre → National Stadium → Karsaz → Nursery → FTC → Korangi Road → KPT Interchange → Shan Chowrangi → Nasir Jump

### ✅ AI Delay Agent (LangGraph)
- Runs as a background task every 10 seconds
- Detects: **STALLED** (bus not moving), **ROUTE_DEVIATION** (bus off route), **BACK_ON_TRACK** (bus moving again)
- Uses Gemini Flash to generate plain-English alert messages
- Falls back to template messages if Gemini API is unavailable
- Alerts saved to SQLite and broadcast to all commuter browsers

### ✅ Alert Persistence (SQLite)
- All alerts stored in `alerts.db` — survives server restarts
- Trip history logged when a conductor releases a bus
- Commuters can view recent alerts via REST endpoint

---

## File Structure

```
backend/
│
├── main.py                  # FastAPI app, CORS, routers, lifespan hooks
├── config.py                # All env vars typed via pydantic-settings
├── pyproject.toml           # uv dependencies
├── alerts.db                # SQLite database (auto-created on startup)
│
├── state/
│   └── store.py             # BUS_STATE_STORE dict + asyncio.Lock + helpers
│
├── models/
│   ├── bus.py               # BusState, BusSnapshot, GPSPing, ClaimRequest/Response
│   ├── stop.py              # Stop, ETAResult
│   └── alert.py             # AlertMessage, AnomalyDetected, AgentState
│
├── services/
│   ├── stops_data.py        # Hardcoded R-3 stop list (19 stops with lat/lng)
│   ├── geo.py               # Haversine distance, bearing, nearest stop, route distance
│   ├── session.py           # Token generation, SHA-256 hashing, validation
│   └── eta.py               # Google Maps Directions API + 5-min cache + fallback
│
├── db/
│   └── sqlite.py            # create_tables(), insert_alert(), get_recent_alerts(), insert_trip()
│
├── ws/
│   ├── schemas.py           # All WebSocket message types as Pydantic models
│   ├── hub.py               # ConnectionManager: bus + commuter pools, broadcast()
│   ├── handlers.py          # on_claim(), on_gps_ping(), on_release(), on_subscribe()
│   └── router.py            # /ws/bus/{bus_id} and /ws/commuter endpoints
│
├── routers/
│   ├── bus.py               # GET /api/buses, POST /api/buses/claim, POST /api/buses/release
│   ├── stops.py             # GET /api/stops
│   └── alerts.py            # GET /api/alerts
│
└── agents/
    ├── prompts.py           # Gemini prompt template + fallback templates
    ├── tools.py             # LangChain @tool wrappers for store + geo
    ├── nodes.py             # All 6 pipeline nodes (fetch → detect → generate → emit)
    ├── graph.py             # LangGraph StateGraph compiled pipeline
    └── bus_monitor.py       # asyncio polling loop, runs graph every 10s
```

---

## How Data Flows

### GPS Ping → Map Update

```
Phone (conductor)
  │
  │  GPS_PING {bus_id, lat, lng, session_token}
  ▼
FastAPI WebSocket /ws/bus/R3-02
  │
  ├── validate session token (SHA-256 compare)
  ├── update BUS_STATE_STORE in memory
  ├── compute speed from last position
  │
  ├── broadcast BUS_UPDATE → all /ws/commuter clients
  │     {bus_id, lat, lng, bus_type, speed_kmh, timestamp}
  │
  └── call Google Maps Directions API
        │
        └── broadcast ETA_UPDATE → all /ws/commuter clients
              {bus_id, stop_id, eta_seconds, eta_label}
```

### AI Agent Cycle (every 10 seconds)

```
LangGraph Agent
  │
  ├── fetch_snapshots     → reads BUS_STATE_STORE directly (shared memory)
  ├── detect_stall        → distance moved < 50m AND speed < 2 km/h
  ├── detect_route_deviation → bus > 200m from R-3 polyline
  ├── detect_back_on_track   → previously stalled, now speed > 5 km/h
  ├── generate_alert_messages → Gemini Flash generates plain-English sentence
  └── emit_alerts         → write to SQLite + broadcast ALERT over WebSocket
```

### Bus Expiry (every 15 seconds)

```
expiry_watcher()
  │
  └── for each active bus:
        if last_updated > 90 seconds ago:
          set active = False
          broadcast BUS_INACTIVE {bus_id, reason: "timeout"}
```

---

## Environment Variables

Create a `.env` file in `backend/`:

```properties
# ── Required ──────────────────────────────────────────────
GOOGLE_MAPS_API_KEY=        # Server-side key, Directions API must be enabled + billing on
SESSION_TOKEN_SECRET=       # Random string: run `python -c "import secrets; print(secrets.token_hex(32))"`
CORS_ORIGINS=http://localhost:3000   # Comma-separated, add your Vercel URL in production

# ── LLM (at least one recommended) ───────────────────────
GOOGLE_GEMINI_API_KEY=      # Gemini Flash — free tier, recommended
OPENAI_API_KEY=             # GPT-4o-mini alternative

# ── Optional (safe defaults shown) ───────────────────────
BUS_EXPIRY_SECONDS=90       # Seconds before inactive bus auto-deactivates
AGENT_POLL_INTERVAL=10      # LangGraph agent cycle in seconds
LOG_LEVEL=INFO
PORT=8000
```

---

## Running the Server

```bash
cd backend
uv run uvicorn main:app --reload --port 8000
```

Server starts at `http://localhost:8000`
Auto-generated API docs at `http://localhost:8000/docs`

---

---

# Frontend Developer Guide

> Everything you need to connect the Next.js frontend to this backend

---

## Base URLs

| Environment | REST Base URL | WebSocket Base URL |
|-------------|--------------|-------------------|
| Local dev   | `http://localhost:8000` | `ws://localhost:8000` |
| Production  | `https://api.bustrack.pk` | `wss://api.bustrack.pk` |

---

## REST Endpoints

### `GET /api/health`
Check if the server is running.

**Response:**
```json
{
  "status": "ok",
  "active_buses": 2,
  "agent_running": true
}
```

---

### `GET /api/buses`
Get all 6 bus slots with their current state.

**Response:**
```json
[
  {
    "bus_id": "R3-01",
    "bus_type": "regular",
    "active": false,
    "lat": null,
    "lng": null,
    "speed_kmh": 0.0,
    "bearing": 0.0,
    "last_updated": null
  },
  {
    "bus_id": "R3-P",
    "bus_type": "pink",
    "active": true,
    "lat": 24.9420,
    "lng": 67.0530,
    "speed_kmh": 34.2,
    "bearing": 180.0,
    "last_updated": "2026-05-10T10:47:34Z"
  }
]
```

Use this on page load to show which buses are already active before WebSocket connects.

---

### `GET /api/stops`
Get all 19 R-3 stops with coordinates.

**Response:**
```json
[
  { "stop_id": 1, "name": "Power House", "lat": 24.9420, "lng": 67.0530, "is_terminal": true },
  { "stop_id": 2, "name": "UP More", "lat": 24.9350, "lng": 67.0480, "is_terminal": false },
  ...
  { "stop_id": 19, "name": "Nasir Jump", "lat": 24.8220, "lng": 67.1150, "is_terminal": true }
]
```

Use this to render stop pins on the Google Map and populate the stop selector dropdown.

---

### `GET /api/alerts?limit=20`
Get recent alerts from the AI agent.

**Query params:**
- `limit` — number of alerts to return (default 20)

**Response:**
```json
[
  {
    "alert_id": "uuid-...",
    "bus_id": "R3-02",
    "alert_type": "STALLED",
    "severity": "WARNING",
    "message": "Bus R3-02 appears stopped near Nagan Chowrangi. Delays expected.",
    "lat": 24.9020,
    "lng": 67.0701,
    "created_at": "2026-05-10T10:25:00Z",
    "resolved_at": null
  }
]
```

Use this to populate the `/alerts` page on load.

---

### `POST /api/buses/claim`
Claim a bus slot (alternative to WebSocket claim — use whichever fits your flow).

**Request body:**
```json
{ "bus_id": "R3-02", "bus_type": "regular" }
```

**Response:**
```json
{ "success": true, "session_token": "abc123...", "bus_id": "R3-02" }
```

Store `session_token` in `sessionStorage` — you need it for every GPS ping and for releasing the bus.

---

### `POST /api/buses/release`
Release a bus slot.

**Request body:**
```json
{ "bus_id": "R3-02", "session_token": "abc123..." }
```

**Response:**
```json
{ "success": true, "message": "R3-02 released" }
```

---

## WebSocket Endpoints

### `/ws/commuter` — Commuter Map Page

Connect here when a user opens the map page. No auth required.

**Step 1 — Connect and subscribe:**
```javascript
const ws = new WebSocket('ws://localhost:8000/ws/commuter')

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'SUBSCRIBE', stop_id: 3 }))
}
```

`stop_id` is optional — send the stop the commuter selects from the dropdown. You can resend `SUBSCRIBE` any time the user changes their stop.

**Step 2 — Handle incoming messages:**
```javascript
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)

  switch (msg.type) {
    case 'SUBSCRIBED':
      // connection confirmed
      break

    case 'BUS_UPDATE':
      // move bus marker on map
      // msg.bus_id, msg.lat, msg.lng, msg.bus_type, msg.speed_kmh, msg.timestamp
      break

    case 'ETA_UPDATE':
      // update ETA card
      // msg.bus_id, msg.stop_id, msg.eta_seconds, msg.eta_label
      break

    case 'ALERT':
      // show alert toast
      // msg.alert_id, msg.bus_id, msg.alert_type, msg.severity, msg.message
      break

    case 'BUS_INACTIVE':
      // remove bus marker from map
      // msg.bus_id, msg.reason
      break
  }
}
```

---

### `/ws/bus/{bus_id}` — Conductor Tracking Page

Connect here when a conductor claims a bus. Requires a valid session token obtained from `POST /api/buses/claim` first.

**Step 1 — Claim via REST, then connect:**
```javascript
// First claim via REST
const res = await fetch('http://localhost:8000/api/buses/claim', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ bus_id: 'R3-02', bus_type: 'regular' })
})
const { session_token } = await res.json()
sessionStorage.setItem('session_token', session_token)
sessionStorage.setItem('bus_id', 'R3-02')

// Then open WebSocket
const ws = new WebSocket('ws://localhost:8000/ws/bus/R3-02')
```

**Step 2 — Send GPS every 5 seconds:**
```javascript
navigator.geolocation.watchPosition((pos) => {
  ws.send(JSON.stringify({
    type: 'GPS_PING',
    bus_id: 'R3-02',
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
    timestamp: new Date().toISOString(),
    session_token: sessionStorage.getItem('session_token')
  }))
}, null, { enableHighAccuracy: true })
```

**Step 3 — Release when conductor gets off:**
```javascript
ws.send(JSON.stringify({
  type: 'RELEASE_BUS',
  bus_id: 'R3-02',
  session_token: sessionStorage.getItem('session_token')
}))
sessionStorage.clear()
```

Also send `RELEASE_BUS` on `window.beforeunload` so the slot is freed if the tab closes.

---

## Complete Message Reference

### Messages the frontend SENDS

| Type | Connection | Required Fields |
|------|-----------|----------------|
| `SUBSCRIBE` | `/ws/commuter` | `stop_id` (optional) |
| `CLAIM_BUS` | `/ws/bus/{id}` | `bus_id`, `bus_type` |
| `GPS_PING` | `/ws/bus/{id}` | `bus_id`, `lat`, `lng`, `accuracy`, `timestamp`, `session_token` |
| `RELEASE_BUS` | `/ws/bus/{id}` | `bus_id`, `session_token` |

### Messages the frontend RECEIVES

| Type | Sent To | Fields |
|------|---------|--------|
| `SUBSCRIBED` | Commuter | `stop_id` |
| `CLAIM_ACK` | Bus | `success`, `message`, `session_token`, `bus_id` |
| `BUS_UPDATE` | Commuter | `bus_id`, `lat`, `lng`, `bus_type`, `speed_kmh`, `timestamp` |
| `ETA_UPDATE` | Commuter | `bus_id`, `stop_id`, `eta_seconds`, `eta_label` |
| `ALERT` | Commuter | `alert_id`, `bus_id`, `alert_type`, `severity`, `message`, `timestamp` |
| `BUS_INACTIVE` | Commuter | `bus_id`, `reason` |

---

## Bus IDs Reference

| Bus ID | Type | Map Color |
|--------|------|-----------|
| `R3-01` | regular | Red |
| `R3-02` | regular | Red |
| `R3-03` | regular | Red |
| `R3-04` | regular | Red |
| `R3-05` | regular | Red |
| `R3-P` | pink | Pink (ladies-only) |

---

## Important Notes for Frontend

1. **Always call `GET /api/buses` on page load** before the WebSocket connects — to show buses that are already active
2. **Filter GPS accuracy** — ignore positions where `accuracy > 50` (metres). The backend does server-side smoothing but client-side filtering helps too
3. **Reconnect on disconnect** — use exponential backoff (1s, 2s, 4s, 8s, max 30s). Show a "Reconnecting..." banner
4. **`BUS_UPDATE` does not include ETA** — ETAs come separately as `ETA_UPDATE`. One `GPS_PING` triggers both, but they arrive as separate messages
5. **Pink bus** — `bus_type: "pink"` must be labelled and coloured differently on the map. Female commuters rely on this
6. **`eta_label` is display-ready** — values like `"~4 min"` or `"< 1 min"`. Use directly in UI, no formatting needed
7. **Severity colours for alerts:**
   - `INFO` → blue
   - `WARNING` → yellow/amber
   - `CRITICAL` → red
