import secrets
import hashlib
from datetime import datetime, timezone


def generate_token() -> str:
    return secrets.token_hex(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def validate_token(raw_token: str, stored_hash: str) -> bool:
    return hash_token(raw_token) == stored_hash


def is_expired(created_at: datetime, expiry_seconds: int) -> bool:
    age = (datetime.now(timezone.utc) - created_at.replace(tzinfo=timezone.utc)).total_seconds()
    return age > expiry_seconds