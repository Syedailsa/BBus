import math
from models.stop import Stop
from services.stops_data import R3_STOPS


def haversine_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Returns distance in metres between two GPS coordinates."""
    R = 6_371_000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def bearing(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Returns bearing in degrees (0–360) from point 1 to point 2."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dlambda = math.radians(lng2 - lng1)
    x = math.sin(dlambda) * math.cos(phi2)
    y = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(dlambda)
    return (math.degrees(math.atan2(x, y)) + 360) % 360


def nearest_stop(lat: float, lng: float) -> Stop:
    """Returns the closest R-3 stop to the given coordinates."""
    return min(R3_STOPS, key=lambda s: haversine_distance(lat, lng, s.lat, s.lng))


def distance_to_polyline(lat: float, lng: float) -> float:
    """
    Returns the minimum distance in metres from a point to the R-3 route,
    approximated as the minimum distance to any segment between consecutive stops.
    """
    min_dist = float("inf")
    stops = R3_STOPS

    for i in range(len(stops) - 1):
        a = stops[i]
        b = stops[i + 1]
        dist = _point_to_segment_distance(lat, lng, a.lat, a.lng, b.lat, b.lng)
        if dist < min_dist:
            min_dist = dist

    return min_dist


def _point_to_segment_distance(
    plat: float, plng: float,
    alat: float, alng: float,
    blat: float, blng: float,
) -> float:
    """Minimum distance from point P to segment A-B, in metres."""
    # Work in a flat approximation (good enough for short segments in Karachi)
    ax, ay = alng - plng, alat - plat
    bx, by = blng - plng, blat - plat
    abx, aby = blng - alng, blat - alat

    t = -(ax * abx + ay * aby) / (abx ** 2 + aby ** 2 + 1e-10)
    t = max(0.0, min(1.0, t))

    closest_lat = alat + t * (blat - alat)
    closest_lng = alng + t * (blng - alng)

    return haversine_distance(plat, plng, closest_lat, closest_lng)