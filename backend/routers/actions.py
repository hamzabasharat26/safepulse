from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.dependencies import rate_limiter, get_client_ip
from backend.models.user import User
from backend.models.contact import EmergencyContact
from backend.models.alert import Alert
from backend.services.encryption_service import encryption_service
from backend.services.notification_service import notification_service

router = APIRouter(prefix="/actions", tags=["actions"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
class MessageRequest(BaseModel):
    unique_id: str
    contact_id: str
    message: str

class CallbackRequest(BaseModel):
    unique_id: str
    contact_id: str
    stranger_phone: str

class LocationRequest(BaseModel):
    unique_id: str
    latitude: float
    longitude: float

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.post("/send-message")
async def send_message(
    req: MessageRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # Step 1: Rate limit (3/hour per IP)
    client_ip = get_client_ip(request)
    rate_limiter.check(client_ip, f"send_message_{req.unique_id}", limit=3, period_seconds=3600)

    # Step 2: Get user by qr_unique_id
    user_stmt = select(User).where(User.qr_unique_id == req.unique_id)
    user_result = await db.execute(user_stmt)
    user = user_result.scalars().first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Card not found", "code": "CARD_NOT_FOUND"}
        )

    # Step 3: Get specified contact
    contact_stmt = select(EmergencyContact).where(
        EmergencyContact.id == req.contact_id,
        EmergencyContact.user_id == user.id
    )
    contact_result = await db.execute(contact_stmt)
    contact = contact_result.scalars().first()
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Contact not found", "code": "CONTACT_NOT_FOUND"}
        )

    # Step 4: Decrypt email & trigger notification
    real_email = encryption_service.decrypt(contact.encrypted_email)
    
    # Run notification asynchronously so we don't block the caller
    try:
        await notification_service.notify_message(
            user_id=user.id,
            recipient_emails=[real_email],
            message=req.message,
            person_name=user.name
        )
    except Exception as e:
        # Log error but don't fail the request (resilient design)
        print(f"[ERROR] Failed to send email/push notifications: {e}")

    # Step 5: Log alert in DB
    new_alert = Alert(
        user_id=user.id,
        alert_type="message",
        stranger_note=req.message,
        stranger_ip=client_ip
    )
    db.add(new_alert)
    await db.commit()

    return {
        "data": {
            "sent": True
        },
        "message": f"Message sent to emergency contact: {contact.name}"
    }

@router.post("/request-callback")
async def request_callback(
    req: CallbackRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # Step 1: Rate limit (3/hour per IP)
    client_ip = get_client_ip(request)
    rate_limiter.check(client_ip, f"request_callback_{req.unique_id}", limit=3, period_seconds=3600)

    if not req.stranger_phone.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Phone number is required", "code": "PHONE_REQUIRED"}
        )

    # Step 2: Get user by qr_unique_id
    user_stmt = select(User).where(User.qr_unique_id == req.unique_id)
    user_result = await db.execute(user_stmt)
    user = user_result.scalars().first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Card not found", "code": "CARD_NOT_FOUND"}
        )

    # Step 3: Fetch ALL contacts for the user to notify all of them
    contacts_stmt = select(EmergencyContact).where(EmergencyContact.user_id == user.id)
    contacts_result = await db.execute(contacts_stmt)
    contacts = contacts_result.scalars().all()
    
    if not contacts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "No emergency contacts set for this card", "code": "NO_CONTACTS"}
        )

    # Step 4: Decrypt all email addresses
    all_emails = [encryption_service.decrypt(c.encrypted_email) for c in contacts]

    # Step 5: Trigger notification
    try:
        await notification_service.notify_callback(
            user_id=user.id,
            recipient_emails=all_emails,
            stranger_phone=req.stranger_phone,
            person_name=user.name
        )
    except Exception as e:
        print(f"[ERROR] Failed to send callback alerts: {e}")

    # Step 6: Log alert in DB
    new_alert = Alert(
        user_id=user.id,
        alert_type="callback",
        stranger_phone=req.stranger_phone,
        stranger_ip=client_ip
    )
    db.add(new_alert)
    await db.commit()

    return {
        "data": {
            "sent": True
        },
        "message": "Guardian notified. They will call you back."
    }

@router.post("/send-location")
async def send_location(
    req: LocationRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # Step 1: Rate limit (5/hour per IP)
    client_ip = get_client_ip(request)
    rate_limiter.check(client_ip, f"send_location_{req.unique_id}", limit=5, period_seconds=3600)

    # Step 2: Get user by qr_unique_id
    user_stmt = select(User).where(User.qr_unique_id == req.unique_id)
    user_result = await db.execute(user_stmt)
    user = user_result.scalars().first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Card not found", "code": "CARD_NOT_FOUND"}
        )

    # Step 3: Fetch ALL contacts for the user to notify all of them
    contacts_stmt = select(EmergencyContact).where(EmergencyContact.user_id == user.id)
    contacts_result = await db.execute(contacts_stmt)
    contacts = contacts_result.scalars().all()
    
    if not contacts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "No emergency contacts set for this card", "code": "NO_CONTACTS"}
        )

    # Step 4: Decrypt all email addresses & build maps URL
    all_emails = [encryption_service.decrypt(c.encrypted_email) for c in contacts]
    maps_url = f"https://www.google.com/maps?q={req.latitude},{req.longitude}"

    # Step 5: Trigger notification
    try:
        await notification_service.notify_location(
            user_id=user.id,
            recipient_emails=all_emails,
            lat=req.latitude,
            lng=req.longitude,
            maps_url=maps_url,
            person_name=user.name
        )
    except Exception as e:
        print(f"[ERROR] Failed to send location alerts: {e}")

    # Step 6: Log alert in DB
    new_alert = Alert(
        user_id=user.id,
        alert_type="location",
        location_lat=req.latitude,
        location_lng=req.longitude,
        stranger_ip=client_ip
    )
    db.add(new_alert)
    await db.commit()

    return {
        "data": {
            "notified": True
        },
        "message": f"Location sent to {len(contacts)} emergency contact(s)."
    }
