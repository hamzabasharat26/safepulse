import uvicorn
from contextlib import asynccontextmanager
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


# ── DATABASE AUTO-SEED IN MOCK MODE ────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    from backend.database import engine, Base, IS_MOCK_MODE, async_session
    if IS_MOCK_MODE:
        print("[MOCK MODE] Initializing database schema...")
        from backend.models.user import User
        from backend.models.contact import EmergencyContact
        from backend.models.alert import Alert
        from backend.models.auth import FCMToken
        import hashlib
        import uuid

        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS mock_auth (
                    auth_id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL
                )
            """))
        print("[MOCK MODE] SQLite database schema fully verified.")
        
        # Seed demo user if not exists
        async with async_session() as session:
            try:
                demo_email = "demo@safepulse.app"
                demo_password = "demo1234"
                demo_auth_id = "demo-auth-id-12345"
                
                # Check if demo user exists in mock_auth
                result = await session.execute(
                    text("SELECT auth_id FROM mock_auth WHERE email = :email"),
                    {"email": demo_email}
                )
                if result.first() is None:
                    # Create mock auth entry
                    password_hash = hashlib.sha256(demo_password.encode()).hexdigest()
                    await session.execute(
                        text("INSERT INTO mock_auth (auth_id, email, password_hash) VALUES (:auth_id, :email, :password_hash)"),
                        {"auth_id": demo_auth_id, "email": demo_email, "password_hash": password_hash}
                    )
                    
                    # Create user profile
                    demo_user = User(
                        id=str(uuid.uuid4()),
                        auth_id=demo_auth_id,
                        name="Demo User",
                        blood_group="O+",
                        medical_notes="No known allergies. Demo account for testing.",
                        qr_unique_id="DEMO1234"
                    )
                    session.add(demo_user)
                    await session.commit()
                    print(f"[MOCK MODE] Demo user created: {demo_email} / {demo_password}")
                else:
                    print(f"[MOCK MODE] Demo user already exists: {demo_email}")
            except Exception as e:
                print(f"[MOCK MODE] Error seeding demo user: {e}")
                await session.rollback()
    yield


# Initialize FastAPI App
app = FastAPI(
    title="SafePulse API",
    description="Secure emergency contact card gateway",
    version="1.0.0",
    lifespan=lifespan,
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
