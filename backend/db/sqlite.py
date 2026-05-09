import aiosqlite
import uuid
import os
from datetime import datetime, timezone
from models.alert import AlertMessage

# Always creates alerts.db right next to this file, inside backend/
DB_PATH = os.path.normpath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "alerts.db")
)


async def create_tables() -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                alert_id    TEXT PRIMARY KEY,
                bus_id      TEXT NOT NULL,
                alert_type  TEXT NOT NULL,
                severity    TEXT NOT NULL,
                message     TEXT NOT NULL,
                lat         REAL,
                lng         REAL,
                created_at  TEXT NOT NULL,
                resolved_at TEXT,
                reasoning   TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS trip_history (
                trip_id      TEXT PRIMARY KEY,
                bus_id       TEXT NOT NULL,
                started_at   TEXT NOT NULL,
                ended_at     TEXT NOT NULL,
                total_pings  INTEGER DEFAULT 0,
                reason_ended TEXT
            )
        """)
        await db.commit()


async def insert_alert(alert: AlertMessage) -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            INSERT INTO alerts
                (alert_id, bus_id, alert_type, severity, message, lat, lng, created_at, resolved_at, reasoning)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            alert.alert_id,
            alert.bus_id,
            alert.alert_type,
            alert.severity,
            alert.message,
            alert.lat,
            alert.lng,
            alert.created_at.isoformat(),
            alert.resolved_at.isoformat() if alert.resolved_at else None,
            alert.reasoning,
        ))
        await db.commit()


async def get_recent_alerts(limit: int = 20) -> list[AlertMessage]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT * FROM alerts ORDER BY created_at DESC LIMIT ?", (limit,)
        ) as cursor:
            rows = await cursor.fetchall()
            return [
                AlertMessage(
                    alert_id=row["alert_id"],
                    bus_id=row["bus_id"],
                    alert_type=row["alert_type"],
                    severity=row["severity"],
                    message=row["message"],
                    lat=row["lat"],
                    lng=row["lng"],
                    created_at=datetime.fromisoformat(row["created_at"]),
                    resolved_at=datetime.fromisoformat(row["resolved_at"]) if row["resolved_at"] else None,
                    reasoning=row["reasoning"],
                )
                for row in rows
            ]


async def insert_trip(
    bus_id: str,
    started_at: datetime,
    ended_at: datetime,
    total_pings: int,
    reason_ended: str,
) -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            INSERT INTO trip_history (trip_id, bus_id, started_at, ended_at, total_pings, reason_ended)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            str(uuid.uuid4()),
            bus_id,
            started_at.isoformat(),
            ended_at.isoformat(),
            total_pings,
            reason_ended,
        ))
        await db.commit()