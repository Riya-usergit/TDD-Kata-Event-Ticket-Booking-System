"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the Event Ticket Booking API."""

    app_name: str = "EventHub Ticket Booking API"
    database_url: str = "sqlite:///./event_booking.db"
    jwt_secret_key: str = "dev-secret-key-change-in-production-32chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    default_admin_name: str = "Event Admin"
    default_admin_email: str = "admin@eventhub.com"
    default_admin_password: str = "Admin@123"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
