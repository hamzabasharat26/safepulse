from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models.user import User
from backend.models.contact import EmergencyContact
from backend.services.encryption_service import encryption_service
from backend.services.masking_service import mask_email, mask_phone

router = APIRouter(prefix="/contacts", tags=["contacts"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
VALID_RELATIONS = {'Mother', 'Father', 'Guardian', 'Sibling', 'Doctor', 'Friend', 'Other'}

class ContactCreate(BaseModel):
    name: str
    relation: str
    email: EmailStr
    phone: str

class ContactUpdate(BaseModel):
    name: Optional[str] = None
    relation: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None

class ReorderRequest(BaseModel):
    ordered_ids: List[str]

# ── HELPER ─────────────────────────────────────────────────────────────
def build_masked_response(contact: EmergencyContact) -> dict:
    real_email = encryption_service.decrypt(contact.encrypted_email)
    real_phone = encryption_service.decrypt(contact.encrypted_phone)
    return {
        "id": str(contact.id),
        "name": contact.name,
        "relation": contact.relation,
        "masked_email": mask_email(real_email),
        "masked_phone": mask_phone(real_phone),
        "order_index": contact.order_index
    }

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.get("")
async def get_contacts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(EmergencyContact).where(
        EmergencyContact.user_id == current_user.id
    ).order_by(EmergencyContact.order_index.asc())
    
    result = await db.execute(stmt)
    contacts = result.scalars().all()
    
    return {
        "data": [build_masked_response(c) for c in contacts],
        "message": "Contacts list retrieved successfully"
    }

@router.get("/{id}/reveal")
async def reveal_contact(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(EmergencyContact).where(
        EmergencyContact.id == id,
        EmergencyContact.user_id == current_user.id
    )
    result = await db.execute(stmt)
    contact = result.scalars().first()
    
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Contact not found", "code": "CONTACT_NOT_FOUND"}
        )
        
    return {
        "data": {
            "email": encryption_service.decrypt(contact.encrypted_email),
            "phone": encryption_service.decrypt(contact.encrypted_phone)
        },
        "message": "Contact real values decrypted successfully"
    }

@router.post("")
async def create_contact(
    req: ContactCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Validate relation type
    if req.relation not in VALID_RELATIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": f"Relation must be one of: {', '.join(VALID_RELATIONS)}", "code": "INVALID_RELATION"}
        )

    if not req.phone.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Phone number cannot be empty", "code": "PHONE_REQUIRED"}
        )

    # Validate count < 5
    count_stmt = select(func.count(EmergencyContact.id)).where(EmergencyContact.user_id == current_user.id)
    count_result = await db.execute(count_stmt)
    contact_count = count_result.scalar()
    
    if contact_count >= 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Maximum of 5 emergency contacts reached. Remove one to add another.", "code": "MAX_CONTACTS_REACHED"}
        )

    # Encrypt PII
    enc_email = encryption_service.encrypt(req.email)
    enc_phone = encryption_service.encrypt(req.phone)

    # Append at the end (order_index = contact_count)
    new_contact = EmergencyContact(
        user_id=current_user.id,
        name=req.name,
        relation=req.relation,
        encrypted_email=enc_email,
        encrypted_phone=enc_phone,
        order_index=contact_count
    )
    
    db.add(new_contact)
    await db.commit()
    await db.refresh(new_contact)
    
    return {
        "data": build_masked_response(new_contact),
        "message": "Emergency contact added successfully"
    }

@router.put("/{id}")
async def update_contact(
    id: str,
    req: ContactUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(EmergencyContact).where(
        EmergencyContact.id == id,
        EmergencyContact.user_id == current_user.id
    )
    result = await db.execute(stmt)
    contact = result.scalars().first()
    
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Contact not found", "code": "CONTACT_NOT_FOUND"}
        )

    # Update only provided fields
    if req.name is not None:
        contact.name = req.name
    if req.relation is not None:
        if req.relation not in VALID_RELATIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"error": f"Relation must be one of: {', '.join(VALID_RELATIONS)}", "code": "INVALID_RELATION"}
            )
        contact.relation = req.relation
    if req.email is not None:
        contact.encrypted_email = encryption_service.encrypt(req.email)
    if req.phone is not None:
        if not req.phone.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"error": "Phone number cannot be empty", "code": "PHONE_REQUIRED"}
            )
        contact.encrypted_phone = encryption_service.encrypt(req.phone)

    await db.commit()
    await db.refresh(contact)

    return {
        "data": build_masked_response(contact),
        "message": "Emergency contact updated successfully"
    }

@router.put("/reorder/bulk")
async def reorder_contacts(
    req: ReorderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch user contacts to verify ID ownership
    stmt = select(EmergencyContact).where(EmergencyContact.user_id == current_user.id)
    result = await db.execute(stmt)
    contacts_dict = {str(c.id): c for c in result.scalars().all()}
    
    # Update indices in a single transaction
    for index, cid in enumerate(req.ordered_ids):
        if cid in contacts_dict:
            contacts_dict[cid].order_index = index

    await db.commit()
    
    # Retrieve updated list
    stmt_updated = select(EmergencyContact).where(
        EmergencyContact.user_id == current_user.id
    ).order_by(EmergencyContact.order_index.asc())
    
    res_updated = await db.execute(stmt_updated)
    updated_contacts = res_updated.scalars().all()

    return {
        "data": [build_masked_response(c) for c in updated_contacts],
        "message": "Contacts reordered successfully"
    }

@router.delete("/{id}")
async def delete_contact(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(EmergencyContact).where(
        EmergencyContact.id == id,
        EmergencyContact.user_id == current_user.id
    )
    result = await db.execute(stmt)
    contact = result.scalars().first()
    
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Contact not found", "code": "CONTACT_NOT_FOUND"}
        )

    await db.delete(contact)
    await db.flush() # Commit delete operation locally first

    # Re-index remaining contacts to starting index 0 with no gaps
    stmt_remaining = select(EmergencyContact).where(
        EmergencyContact.user_id == current_user.id
    ).order_by(EmergencyContact.order_index.asc())
    
    res_remaining = await db.execute(stmt_remaining)
    remaining = res_remaining.scalars().all()
    
    for idx, c in enumerate(remaining):
        c.order_index = idx

    await db.commit()

    return {
        "data": None,
        "message": "Emergency contact deleted successfully"
    }
