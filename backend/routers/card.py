from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.dependencies import rate_limiter, get_client_ip
from backend.models.user import User
from backend.models.contact import EmergencyContact
from backend.models.alert import Alert
from backend.services.encryption_service import encryption_service
from backend.services.masking_service import mask_email, mask_phone

router = APIRouter(prefix="/card", tags=["card"])

@router.get("/{unique_id}")
async def get_emergency_card(
    unique_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # Step 1: Rate limit check (30/hour per IP)
    client_ip = get_client_ip(request)
    rate_limiter.check(client_ip, f"card_scan_{unique_id}", limit=30, period_seconds=3600)

    # Step 2: Lookup user by qr_unique_id
    user_stmt = select(User).where(User.qr_unique_id == unique_id)
    user_result = await db.execute(user_stmt)
    user = user_result.scalars().first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Card not found", "code": "CARD_NOT_FOUND"}
        )

    # Step 3: Fetch emergency contacts ordered by order_index
    contacts_stmt = select(EmergencyContact).where(
        EmergencyContact.user_id == user.id
    ).order_by(EmergencyContact.order_index.asc())
    
    contacts_result = await db.execute(contacts_stmt)
    contacts = contacts_result.scalars().all()

    # Step 4: Decrypt and mask PII
    masked_contacts = []
    for contact in contacts:
        # Decrypt values first
        real_email = encryption_service.decrypt(contact.encrypted_email)
        real_phone = encryption_service.decrypt(contact.encrypted_phone)
        
        # Mask them
        masked_email = mask_email(real_email)
        masked_phone = mask_phone(real_phone)
        
        masked_contacts.append({
            "id": str(contact.id),
            "name": contact.name,
            "relation": contact.relation,
            "masked_email": masked_email,
            "masked_phone": masked_phone,
            "order_index": contact.order_index
        })

    # Step 5: Log the scan alert (in background or directly, directly is safer for transactional integrity)
    scan_alert = Alert(
        user_id=user.id,
        alert_type="scan",
        stranger_ip=client_ip
    )
    db.add(scan_alert)
    await db.commit()

    return {
        "data": {
            "name": user.name,
            "blood_group": user.blood_group,
            "medical_notes": user.medical_notes,
            "profile_photo": user.profile_photo,
            "contacts": masked_contacts
        },
        "message": "Emergency card retrieved successfully"
    }
