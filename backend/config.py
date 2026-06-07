import os
from typing import Optional
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load .env file if it exists
load_dotenv()

class Settings(BaseModel):
    # App Settings
    ENVIRONMENT: str = Field(default="development")
    APP_URL: str = Field(default="http://localhost:8081")
    PORT: int = Field(default=8000)

    # Database
    # Standard format: postgresql+asyncpg://user:password@host:port/dbname
    DATABASE_URL: str = Field(default="postgresql+asyncpg://postgres:postgres@localhost:5432/postgres")

    # Supabase (Auth and Storage)
    SUPABASE_URL: str = Field(default="https://your-project.supabase.co")
    SUPABASE_ANON_KEY: str = Field(default="your-anon-key")
    SUPABASE_SERVICE_KEY: str = Field(default="your-service-role-key")

    # Security
    # 32 url-safe base64-encoded bytes (Fernet key). Can be generated using cryptography.fernet.Fernet.generate_key()
    ENCRYPTION_KEY: str = Field(default="yG3dM3G3868q7Q2s02v32S01d32g868q7Q2s02v32S0=")

    # Email Service (Resend)
    RESEND_API_KEY: Optional[str] = Field(default=None)
    SYSTEM_EMAIL_SENDER: str = Field(default="alerts@safepulse.app")

    # Push Notification Service (Firebase Cloud Messaging)
    # This can be a path to the service account JSON file or the JSON content itself
    FIREBASE_CREDENTIALS_JSON: Optional[str] = Field(default=None)

    class Config:
        frozen = True

# Instantiate settings singleton
settings = Settings(
    ENVIRONMENT=os.getenv("ENVIRONMENT", "development"),
    APP_URL=os.getenv("APP_URL", "http://localhost:8081"),
    PORT=int(os.getenv("PORT", "8000")),
    DATABASE_URL=os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/postgres"),
    SUPABASE_URL=os.getenv("SUPABASE_URL", "https://your-project.supabase.co"),
    SUPABASE_ANON_KEY=os.getenv("SUPABASE_ANON_KEY", "your-anon-key"),
    SUPABASE_SERVICE_KEY=os.getenv("SUPABASE_SERVICE_KEY", "your-service-role-key"),
    ENCRYPTION_KEY=os.getenv("ENCRYPTION_KEY", "yG3dM3G3868q7Q2s02v32S01d32g868q7Q2s02v32S0="),
    RESEND_API_KEY=os.getenv("RESEND_API_KEY"),
    SYSTEM_EMAIL_SENDER=os.getenv("SYSTEM_EMAIL_SENDER", "alerts@safepulse.app"),
    FIREBASE_CREDENTIALS_JSON=os.getenv("FIREBASE_CREDENTIALS_JSON"),
)
