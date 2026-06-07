from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from backend.config import settings
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models.user import User
from backend.routers.auth import generate_unique_qr_id, is_qr_id_taken

router = APIRouter(prefix="/qr", tags=["qr"])

@router.get("")
async def get_qr_details(current_user: User = Depends(get_current_user)):
    qr_url = f"{settings.APP_URL}/card/{current_user.qr_unique_id}"
    return {
        "data": {
            "qr_unique_id": current_user.qr_unique_id,
            "qr_url": qr_url
        },
        "message": "QR details retrieved successfully"
    }

@router.post("/regenerate")
async def regenerate_qr_code(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Generate new unique ID
    new_qr_id = generate_unique_qr_id()
    attempts = 0
    while await is_qr_id_taken(new_qr_id, db) and attempts < 10:
        new_qr_id = generate_unique_qr_id()
        attempts += 1

    if attempts >= 10:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": "Failed to generate a unique QR ID. Please try again.", "code": "QR_GENERATE_FAILED"}
        )

    # Save to database
    current_user.qr_unique_id = new_qr_id
    await db.commit()
    await db.refresh(current_user)

    qr_url = f"{settings.APP_URL}/card/{new_qr_id}"

    return {
        "data": {
            "qr_unique_id": new_qr_id,
            "qr_url": qr_url
        },
        "message": "QR code regenerated successfully. Old QR sticker is now invalid."
    }
