import httpx
from functools import lru_cache
from datetime import datetime, timezone
from models.stop import ETAResult, Stop
from services.geo import haversine_distance
from config import settings

# Cache entries expire after 5 minutes
_cache: dict[str, tuple[int, datetime]] = {}
CACHE_TTL_SECONDS = 300
FALLBACK_SPEED_MS = 20_000 / 3600  # 20 km/h in m/s


async def get_eta(bus_id: str, bus_lat: float, bus_lng: float, stop: Stop) -> ETAResult:
    cache_key = f"{bus_id}:{stop.stop_id}:{round(bus_lat, 3)}:{round(bus_lng, 3)}"

    cached = _cache.get(cache_key)
    if cached:
        eta_seconds, cached_at = cached
        age = (datetime.now(timezone.utc) - cached_at).total_seconds()
        if age < CACHE_TTL_SECONDS:
            return _make_result(bus_id, stop.stop_id, eta_seconds, is_estimate=False)

    try:
        eta_seconds = await _google_maps_eta(bus_lat, bus_lng, stop.lat, stop.lng)
        _cache[cache_key] = (eta_seconds, datetime.now(timezone.utc))
        return _make_result(bus_id, stop.stop_id, eta_seconds, is_estimate=False)
    except Exception:
        # Fallback: straight-line distance at 20 km/h
        dist = haversine_distance(bus_lat, bus_lng, stop.lat, stop.lng)
        eta_seconds = int(dist / FALLBACK_SPEED_MS)
        return _make_result(bus_id, stop.stop_id, eta_seconds, is_estimate=True)


async def _google_maps_eta(
    origin_lat: float, origin_lng: float,
    dest_lat: float, dest_lng: float,
) -> int:
    url = "https://maps.googleapis.com/maps/api/directions/json"
    params = {
        "origin": f"{origin_lat},{origin_lng}",
        "destination": f"{dest_lat},{dest_lng}",
        "key": settings.google_maps_api_key,
        "mode": "driving",
    }
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()
        if data["status"] != "OK":
            raise ValueError(f"Maps API status: {data['status']}")
        return data["routes"][0]["legs"][0]["duration"]["value"]


def _make_result(bus_id: str, stop_id: int, eta_seconds: int, is_estimate: bool) -> ETAResult:
    minutes = eta_seconds // 60
    if minutes < 1:
        label = "< 1 min"
    else:
        label = f"~{minutes} min"
    return ETAResult(
        bus_id=bus_id,
        stop_id=stop_id,
        eta_seconds=eta_seconds,
        eta_label=label,
        is_estimate=is_estimate,
    )