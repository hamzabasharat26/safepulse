import uvicorn
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.config import settings
from backend.database import get_db
from backend.services.resend_service import resend_service
from backend.services.fcm_service import fcm_service

# Import Routers
from backend.routers.auth import router as auth_router
from backend.routers.card import router as card_router
from backend.routers.actions import router as actions_router
from backend.routers.dashboard import router as dashboard_router
from backend.routers.contacts import router as contacts_router
from backend.routers.profile import router as profile_router
from backend.routers.qr import router as qr_router
from backend.routers.notifications import router as notifications_router

# Initialize FastAPI App
app = FastAPI(
    title="SafePulse API",
    description="Secure emergency contact card gateway",
    version="1.0.0"
)

# Enable CORS for web and mobile cross-platform access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.APP_URL,
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:19006",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router)
app.include_router(card_router)
app.include_router(actions_router)
app.include_router(dashboard_router)
app.include_router(contacts_router)
app.include_router(profile_router)
app.include_router(qr_router)
app.include_router(notifications_router)

# ── DATABASE AUTO-SEED IN MOCK MODE ────────────────────────────────────
@app.on_event("startup")
async def on_startup():
    from backend.database import engine, Base, IS_MOCK_MODE
    if IS_MOCK_MODE:
        print("[MOCK MODE] Initializing database schema...")
        from backend.models.user import User
        from backend.models.contact import EmergencyContact
        from backend.models.alert import Alert
        from backend.models.auth import FCMToken
        
        async with engine.begin() as conn:
            # Create all registered models
            await conn.run_sync(Base.metadata.create_all)
            # Create the custom local credentials mock_auth table
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS mock_auth (
                    auth_id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL
                )
            """))
        print("[MOCK MODE] SQLite database schema fully verified.")

# ── HEALTH CHECK ───────────────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health_check(db: AsyncSession = Depends(get_db)):
    # 1. Test database connection
    db_ok = False
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception as e:
        print(f"[ERROR] Health check database connection failed: {e}")

    # 2. Check Resend configuration
    resend_ok = (
        resend_service.api_key is not None 
        and not resend_service.api_key.startswith("your-") 
        and resend_service.api_key != ""
    )

    # 3. Check FCM configuration
    fcm_ok = fcm_service.initialized

    return {
        "status": "ok" if db_ok else "unhealthy",
        "environment": settings.ENVIRONMENT,
        "services": {
            "database": db_ok,
            "resend": resend_ok,
            "fcm": fcm_ok
        }
    }

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=True if settings.ENVIRONMENT == "development" else False
    )
