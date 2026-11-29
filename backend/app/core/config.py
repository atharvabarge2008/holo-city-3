from pydantic_settings import BaseSettings
from typing import List, Union
import os


class Settings(BaseSettings):
    APP_NAME: str = "HOLO-CITY 3.0"
    APP_VERSION: str = "3.0.0"
    DEBUG: bool = False

    # Security
    SECRET_KEY: str = "dev-secret-key-change-in-production-use-64-random-chars"
    ADMIN_PASSWORD: str = "demo-admin-change-me"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Database
    DATABASE_URL: str = "sqlite:///./holo_city.db"

    # CORS — accepts JSON list OR comma-separated string from env
    ALLOWED_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://localhost:4173",
        "http://localhost:3000",
    ]

    def get_origins(self) -> List[str]:
        if isinstance(self.ALLOWED_ORIGINS, str):
            return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]
        return list(self.ALLOWED_ORIGINS)

    # Upload
    MAX_UPLOAD_MB: int = 10
    UPLOAD_DIR: str = "uploads"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


settings = Settings()
