from pathlib import Path

from pydantic_settings import BaseSettings
from pydantic import Field, model_validator

_env_path = Path(__file__).resolve().parent.parent.parent / ".env"


def _read_env_file() -> dict:
    out = {}
    if not _env_path.exists():
        return out
    text = _env_path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        out[k.strip()] = v.strip().strip('"').strip("'").strip()
    return out


class Settings(BaseSettings):
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:charles@127.0.0.1:5432/ugis"
    )
    REDIS_URL: str = Field(default="redis://localhost:6379/0")
    MINIO_ENDPOINT: str = Field(default="localhost:9000")
    MINIO_ACCESS_KEY: str = Field(default="ugis")
    MINIO_SECRET_KEY: str = Field(default="ugis_dev_password")
    CORS_ORIGINS: str = Field(default="http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:5174")
    API_V1_PREFIX: str = "/api/v1"
    SECRET_KEY: str = Field(default="change-me-in-production-ugis-secret")

    @model_validator(mode="after")
    def _env_file_overrides(self):
        """Prefer .env file for DATABASE_URL over system/user env."""
        env = _read_env_file()
        if "DATABASE_URL" in env:
            self.DATABASE_URL = env["DATABASE_URL"]
        return self

    class Config:
        env_file = _env_path
        case_sensitive = True


settings = Settings()
