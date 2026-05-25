from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    JWT_ACCESS_EXPIRE_MINUTES: int = 15
    JWT_REFRESH_EXPIRE_DAYS: int = 30
    CORS_ORIGINS: str = "http://localhost:3000"

    # SMTP — ตั้งค่าใน .env
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""        # ชื่อ/email ผู้ส่ง เช่น VocalSync <noreply@company.co>
    ADMIN_EMAIL: str = ""      # email admin ที่รับแจ้งเตือน

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]

    @property
    def smtp_enabled(self) -> bool:
        return bool(self.SMTP_HOST and self.SMTP_USERNAME and self.ADMIN_EMAIL)

    class Config:
        env_file = ".env"


settings = Settings()
