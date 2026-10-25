
from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: SecretStr
    jwt_secret_key: SecretStr
    upstash_redis_rest_url: str
    upstash_redis_rest_token: SecretStr

    otp_hmac_secret: SecretStr

    smtp_email: str
    smtp_app_password: SecretStr


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
