import uuid
import logging
from typing import AsyncGenerator, Optional, List
from sqlalchemy import event
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from backend.config import settings

logger = logging.getLogger("safepulse.database")

# ── MOCK MODE DETECTION ────────────────────────────────────────────────────────
# Mock mode = use local SQLite when Supabase credentials are placeholders
IS_MOCK_MODE = (
    "your-project" in settings.SUPABASE_URL
    or "localhost:5432" in settings.DATABASE_URL
)

# ── SQLALCHEMY ENGINE (used for mock mode + all existing routers) ──────────────
db_url = settings.DATABASE_URL
if IS_MOCK_MODE:
    # Use relative path for SQLite - will be created in the current working directory
    from pathlib import Path
    db_path = Path(__file__).parent.parent / "safepulse.db"
    db_url = f"sqlite+aiosqlite:///{db_path}"
    print("=" * 80)
    print("  [STATUS] RUNNING IN LOCAL MOCK MODE (USING SQLITE)")
    print(f"  Database path: {db_url}")
    print("  Local signup and login will be simulated.")
    print("=" * 80)

if db_url.startswith("sqlite"):
    engine = create_async_engine(db_url, echo=False)
else:
    engine = create_async_engine(
        db_url,
        echo=False,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20
    )

# Async session factory
async_session = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base class for SQLAlchemy models
Base = declarative_base()

# Auto-generate UUIDs for primary keys (needed in SQLite which has no gen_random_uuid)
@event.listens_for(Session, "before_flush")
def generate_uuids(session, flush_context, instances):
    for instance in session.new:
        if hasattr(instance, "id") and instance.id is None:
            instance.id = str(uuid.uuid4())

# FastAPI dependency — inject SQLAlchemy session into existing routers
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ── SUPABASE CLIENT (used for production Supabase Postgres access) ─────────────
class SupabaseDB:
    """
    Thin wrapper around the supabase-py client for production use.

    This class mirrors the helper methods used in routers/actions.py and
    routers/card.py so that the Supabase backend can be used interchangeably
    with the SQLAlchemy backend.

    Only initialised when real Supabase credentials are present.
    In mock mode, these methods are not called (SQLAlchemy handles everything).
    """

    def __init__(self):
        self._client = None
        if not IS_MOCK_MODE:
            self._init_client()

    def _init_client(self):
        try:
            from supabase import create_client, Client
            self._client = create_client(
                settings.SUPABASE_URL,
                # service_role bypasses Row Level Security — server use only
                settings.SUPABASE_SERVICE_ROLE_KEY,
            )
            logger.info("[SUPABASE] Client initialised successfully.")
        except ImportError:
            logger.warning(
                "[SUPABASE] supabase package not installed. "
                "Run: pip install supabase"
            )
        except Exception as e:
            logger.error(f"[SUPABASE] Failed to initialise client: {e}")

    @property
    def available(self) -> bool:
        return self._client is not None

    # ── Query helpers ──────────────────────────────────────────────────────────

    def get_user_by_qr_id(self, qr_unique_id: str) -> Optional[dict]:
        if not self.available:
            return None
        result = (
            self._client.table("users")
            .select("*")
            .eq("qr_unique_id", qr_unique_id)
            .single()
            .execute()
        )
        return result.data

    def get_contacts_for_user(self, user_id: str) -> List[dict]:
        if not self.available:
            return []
        result = (
            self._client.table("emergency_contacts")
            .select("*")
            .eq("user_id", user_id)
            .order("order_index")
            .execute()
        )
        return result.data or []

    def get_contact_by_id(self, contact_id: str, user_id: str) -> Optional[dict]:
        if not self.available:
            return None
        result = (
            self._client.table("emergency_contacts")
            .select("*")
            .eq("id", contact_id)
            .eq("user_id", user_id)
            .single()
            .execute()
        )
        return result.data

    def log_alert(
        self,
        user_id: str,
        alert_type: str,
        stranger_ip: str = None,
        stranger_note: str = None,
        stranger_phone: str = None,
        lat: float = None,
        lng: float = None,
    ) -> None:
        """Log an alert. Errors are swallowed so the main request always succeeds."""
        if not self.available:
            return
        try:
            self._client.table("alerts").insert({
                "user_id": user_id,
                "alert_type": alert_type,
                "stranger_ip": stranger_ip,
                "stranger_note": stranger_note,
                "stranger_phone": stranger_phone,
                "location_lat": lat,
                "location_lng": lng,
            }).execute()
        except Exception as e:
            logger.error(f"[SUPABASE] Failed to log alert: {e}")

    def get_fcm_tokens(self, user_id: str) -> List[str]:
        if not self.available:
            return []
        result = (
            self._client.table("fcm_tokens")
            .select("token")
            .eq("user_id", user_id)
            .execute()
        )
        return [row["token"] for row in (result.data or [])]

    def delete_fcm_token(self, token: str) -> None:
        if not self.available:
            return
        self._client.table("fcm_tokens").delete().eq("token", token).execute()


# Singleton — used by routers that explicitly need Supabase (e.g. future direct queries)
supabase_db = SupabaseDB()
