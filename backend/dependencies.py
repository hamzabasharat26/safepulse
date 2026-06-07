import time
from collections import defaultdict
from typing import Optional
import httpx
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.config import settings
from backend.database import get_db
from backend.models.user import User

# Bearer token scheme
security = HTTPBearer(auto_error=False)

# ── IN-MEMORY RATE LIMITER ─────────────────────────────────────────────
class RateLimiter:
    def __init__(self):
        # Maps (ip, endpoint) -> list of timestamps
        self.history = defaultdict(list)

    def check(self, ip: str, endpoint: str, limit: int, period_seconds: int):
        now = time.time()
        key = (ip, endpoint)
        # Prune older records
        self.history[key] = [t for t in self.history[key] if now - t < period_seconds]
        
        if len(self.history[key]) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": "Rate limit exceeded. Please wait before trying again.",
                    "code": "RATE_LIMIT_EXCEEDED"
                }
            )
        self.history[key].append(now)

rate_limiter = RateLimiter()

# Helper to resolve client IP address
def get_client_ip(request: Request) -> str:
    # Check for reverse proxy headers first
    x_forwarded_for = request.headers.get("x-forwarded-for")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else "127.0.0.1"

# ── AUTHENTICATION DEPENDENCY ──────────────────────────────────────────
async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Not authenticated", "code": "NOT_AUTHENTICATED"}
        )
    
    from backend.database import IS_MOCK_MODE
    token = credentials.credentials
    
    if IS_MOCK_MODE and token.startswith("mock-token-"):
        auth_id = token.split("mock-token-")[1]
    else:
        # Verify the token against Supabase Auth API
        # We do a direct async verification request to avoid heavy external SDK dependencies
        url = f"{settings.SUPABASE_URL}/auth/v1/user"
        headers = {
            "Authorization": f"Bearer {token}",
            "apikey": settings.SUPABASE_ANON_KEY
        }
        
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(url, headers=headers)
                if response.status_code != 200:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail={"error": "Invalid or expired token", "code": "INVALID_TOKEN"}
                    )
                
                auth_data = response.json()
                auth_id = auth_data.get("id")
                if not auth_id:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail={"error": "Invalid token payload", "code": "INVALID_TOKEN_PAYLOAD"}
                    )
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"error": f"Token verification error: {str(e)}", "code": "AUTH_VERIFICATION_FAILED"}
            )

    # Lookup user in the database
    stmt = select(User).where(User.auth_id == auth_id)
    result = await db.execute(stmt)
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "User profile not found", "code": "USER_NOT_FOUND"}
        )
        
    return user
