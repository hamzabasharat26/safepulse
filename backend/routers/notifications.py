from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models.user import User
from backend.models.auth import FCMToken

router = APIRouter(prefix="/notifications", tags=["notifications"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
class RegisterTokenRequest(BaseModel):
    token: str
    platform: str # 'android', 'ios', 'web'

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.post("/register-token")
async def register_device_token(
    req: RegisterTokenRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if req.platform not in ('android', 'ios', 'web'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Platform must be one of: 'android', 'ios', 'web'", "code": "INVALID_PLATFORM"}
        )

    if not req.token.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Token cannot be empty", "code": "TOKEN_REQUIRED"}
        )

    # Check if token is already registered for this user
    stmt = select(FCMToken).where(
        FCMToken.user_id == current_user.id,
        FCMToken.token == req.token
    )
    result = await db.execute(stmt)
    existing_token = result.scalars().first()

    if not existing_token:
        new_token = FCMToken(
            user_id=current_user.id,
            token=req.token,
            platform=req.platform
        )
        db.add(new_token)
        await db.commit()
        message = "Token registered successfully"
    else:
        message = "Token already registered"

    return {
        "data": {
            "registered": True
        },
        "message": message
    }
