from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Literal


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Required
    google_maps_api_key: str
    session_token_secret: str
    cors_origins: str  # comma-separated, parsed below

    # Soft required — LLM keys
    google_genai_api_key: str = ""
    openai_api_key: str = ""

    # Optional with safe defaults
    bus_expiry_seconds: int = 90
    agent_poll_interval: int = 10
    sqlite_path: str = "./alerts.db"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]


settings = Settings()