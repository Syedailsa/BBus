from models.stop import Stop

R3_STOPS = [
    Stop(stop_id=1,  name="Power House",             lat=24.9420, lng=67.0530, is_terminal=True),
    Stop(stop_id=2,  name="UP More",                 lat=24.9350, lng=67.0480),
    Stop(stop_id=3,  name="Nagan Chowrangi",         lat=24.9020, lng=67.0701),
    Stop(stop_id=4,  name="Sakhi Hasan",             lat=24.8990, lng=67.0650),
    Stop(stop_id=5,  name="5 Star Chowrangi",        lat=24.8960, lng=67.0600),
    Stop(stop_id=6,  name="KDA Chowrangi",           lat=24.8930, lng=67.0560),
    Stop(stop_id=7,  name="Board Office",            lat=24.8900, lng=67.0520),
    Stop(stop_id=8,  name="Nazimabad Eid Gah",       lat=24.8870, lng=67.0490),
    Stop(stop_id=9,  name="Liaquatabad 10 Number",   lat=24.9143, lng=67.0614),
    Stop(stop_id=10, name="Essa Nagri",              lat=24.8820, lng=67.0460),
    Stop(stop_id=11, name="Civic Centre",            lat=24.8760, lng=67.0420),
    Stop(stop_id=12, name="National Stadium",        lat=24.8940, lng=67.0800),
    Stop(stop_id=13, name="Karsaz",                  lat=24.8560, lng=67.0920),
    Stop(stop_id=14, name="Nursery",                 lat=24.8620, lng=67.0700),
    Stop(stop_id=15, name="FTC",                     lat=24.8530, lng=67.0610),
    Stop(stop_id=16, name="Korangi Road",            lat=24.8450, lng=67.0850),
    Stop(stop_id=17, name="KPT Interchange",         lat=24.8380, lng=67.0950),
    Stop(stop_id=18, name="Shan Chowrangi",          lat=24.8300, lng=67.1050),
    Stop(stop_id=19, name="Nasir Jump",              lat=24.8220, lng=67.1150, is_terminal=True),
]


def get_stops() -> list[Stop]:
    return R3_STOPS


def get_stop_by_id(stop_id: int) -> Stop | None:
    return next((s for s in R3_STOPS if s.stop_id == stop_id), None)


def get_terminal_stops() -> list[Stop]:
    return [s for s in R3_STOPS if s.is_terminal]