import uuid
from typing import AsyncGenerator
from sqlalchemy import event
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from backend.config import settings

# Auto-detect if we should run in Mock Mode (if Supabase is placeholder or DB is localhost)
IS_MOCK_MODE = (
    "your-project" in settings.SUPABASE_URL 
    or "localhost:5432" in settings.DATABASE_URL
)

db_url = settings.DATABASE_URL
if IS_MOCK_MODE:
    # Use local SQLite database file in the project directory
    import os
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(backend_dir)
    db_path = os.path.join(project_root, "safepulse.db").replace("\\", "/")
    db_url = f"sqlite+aiosqlite:///{db_path}"
    print("=" * 80)
    print("  [STATUS] RUNNING IN LOCAL MOCK MODE (USING SQLITE)")
    print(f"  Database path: {db_url}")
    print("  Local signup and login will be simulated.")
    print("=" * 80)

# Create engine
if db_url.startswith("sqlite"):
    engine = create_async_engine(
        db_url,
        echo=False
    )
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

# Auto-generate UUIDs for primary keys in SQLite/fallback environments
# NOTE: SQLite with Uuid(native_uuid=False) stores UUIDs as strings, so we
# must assign str UUIDs — not uuid.UUID objects — to avoid AttributeError on .hex
@event.listens_for(Session, "before_flush")
def generate_uuids(session, flush_context, instances):
    for instance in session.new:
        if hasattr(instance, "id") and instance.id is None:
            instance.id = str(uuid.uuid4())

# Dependency to get db session in FastAPI routes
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
