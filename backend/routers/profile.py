import httpx
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from pydantic import BaseModel
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from backend.config import settings
from backend.database import get_db
from backend.dependencies import get_current_user, HTTPBearer
from backend.models.user import User
from backend.models.contact import EmergencyContact
from backend.models.alert import Alert
from backend.models.auth import FCMToken

router = APIRouter(prefix="/profile", tags=["profile"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    blood_group: Optional[str] = None
    medical_notes: Optional[str] = None

class DeleteAccountRequest(BaseModel):
    confirmation: str

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.get("")
async def get_profile(
    current_user: User = Depends(get_current_user),
    auth_header: Optional[str] = Depends(HTTPBearer(auto_error=False))
):
    # Fetch email from Supabase Auth endpoint using current token
    email = "unknown@safepulse.app"
    if auth_header:
        token = auth_header.credentials
        url = f"{settings.SUPABASE_URL}/auth/v1/user"
        headers = {
            "Authorization": f"Bearer {token}",
            "apikey": settings.SUPABASE_ANON_KEY
        }
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(url, headers=headers)
                if response.status_code == 200:
                    email = response.json().get("email", email)
        except Exception as e:
            print(f"[WARNING] Could not fetch email from Supabase auth: {e}")

    return {
        "data": {
            "id": str(current_user.id),
            "auth_id": str(current_user.auth_id),
            "name": current_user.name,
            "blood_group": current_user.blood_group,
            "medical_notes": current_user.medical_notes,
            "profile_photo": current_user.profile_photo,
            "email": email
        },
        "message": "Profile details retrieved successfully"
    }

@router.put("")
async def update_profile(
    req: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    valid_blood_groups = {'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'}

    if req.name is not None:
        current_user.name = req.name
    if req.blood_group is not None:
        if req.blood_group in valid_blood_groups:
            current_user.blood_group = req.blood_group
    if req.medical_notes is not None:
        current_user.medical_notes = req.medical_notes

    await db.commit()
    await db.refresh(current_user)

    return {
        "data": {
            "id": str(current_user.id),
            "name": current_user.name,
            "blood_group": current_user.blood_group,
            "medical_notes": current_user.medical_notes,
            "profile_photo": current_user.profile_photo
        },
        "message": "Profile updated successfully"
    }

@router.post("/photo")
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Enforce image-only check
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "File must be an image", "code": "INVALID_FILE_TYPE"}
        )

    file_bytes = await file.read()
    file_name = f"profile.jpg"
    
    # Upload photo to Supabase storage bucket 'users' under path users/{user_id}/profile.jpg
    # Storage URL schema: {SUPABASE_URL}/storage/v1/object/users/{user_id}/profile.jpg
    storage_url = f"{settings.SUPABASE_URL}/storage/v1/object/users/{current_user.id}/{file_name}"
    
    # We use the Service Role key to bypass Storage RLS and ensure the upload succeeds
    headers = {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
        "apikey": settings.SUPABASE_SERVICE_KEY,
        "Content-Type": file.content_type
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # Try to upload file. If it already exists, overwrite using UPSERT/POST with headers or replace path
            # Supabase supports POST to upload a new file, and POST to update if it has Service Role access.
            upload_response = await client.post(storage_url, content=file_bytes, headers=headers)
            
            # If upload returns 400 with "Duplicate", try PUT to overwrite
            if upload_response.status_code == 400 and "Duplicate" in upload_response.text:
                upload_response = await client.put(storage_url, content=file_bytes, headers=headers)

            if upload_response.status_code not in (200, 201):
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail={"error": f"Storage upload failed: {upload_response.text}", "code": "STORAGE_UPLOAD_FAILED"}
                )
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": f"Failed to connect to storage: {str(e)}", "code": "STORAGE_CONNECT_FAILED"}
        )

    # Compute public URL
    # Public storage URL path: {SUPABASE_URL}/storage/v1/object/public/users/{user_id}/profile.jpg
    public_url = f"{settings.SUPABASE_URL}/storage/v1/object/public/users/{current_user.id}/{file_name}"

    # Update database user model
    current_user.profile_photo = public_url
    await db.commit()

    return {
        "data": {
            "photo_url": public_url
        },
        "message": "Profile photo uploaded successfully"
    }

@router.delete("/account")
async def delete_account(
    req: DeleteAccountRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if req.confirmation != "DELETE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": "Confirmation word must be 'DELETE'", "code": "INVALID_CONFIRMATION"}
        )

    auth_id = current_user.auth_id

    # 1. Delete DB tables linked to this user (cascading takes care of FKs but clean up manually just in case)
    try:
        # Delete fcm_tokens
        await db.execute(delete(FCMToken).where(FCMToken.user_id == current_user.id))
        # Delete alerts
        await db.execute(delete(Alert).where(Alert.user_id == current_user.id))
        # Delete contacts
        await db.execute(delete(EmergencyContact).where(EmergencyContact.user_id == current_user.id))
        # Delete users row
        await db.execute(delete(User).where(User.id == current_user.id))
        
        await db.flush()
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": f"Failed to delete database records: {str(e)}", "code": "DB_DELETE_FAILED"}
        )

    # 2. Delete Supabase Auth User profile
    # Supabase Admin API: DELETE /auth/v1/admin/users/{uuid}
    auth_admin_url = f"{settings.SUPABASE_URL}/auth/v1/admin/users/{auth_id}"
    headers = {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
        "apikey": settings.SUPABASE_SERVICE_KEY
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.delete(auth_admin_url, headers=headers)
            if response.status_code not in (200, 204):
                print(f"[WARNING] Failed to delete user from Supabase auth: {response.text}")
    except Exception as e:
        print(f"[WARNING] Error connecting to Supabase auth admin endpoint: {e}")

    # Commit db transaction
    await db.commit()

    return {
        "data": {
            "deleted": True
        },
        "message": "Account deleted successfully"
    }
