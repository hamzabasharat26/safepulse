import random
import string
import httpx
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.config import settings
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models.user import User

router = APIRouter(prefix="/auth", tags=["auth"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    blood_group: Optional[str] = "Unknown"
    medical_notes: Optional[str] = ""

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ChangePasswordRequest(BaseModel):
    new_password: str

# ── HELPERS ────────────────────────────────────────────────────────────
def generate_unique_qr_id() -> str:
    """Generate a random 8-character alphanumeric string."""
    # Exclude confusing characters like I, O, 0, 1
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "".join(random.choices(chars, k=8))

async def is_qr_id_taken(qr_id: str, db: AsyncSession) -> bool:
    stmt = select(User).where(User.qr_unique_id == qr_id)
    result = await db.execute(stmt)
    return result.scalars().first() is not None

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.post("/signup")
async def signup(req: SignupRequest, db: AsyncSession = Depends(get_db)):
    from backend.database import IS_MOCK_MODE
    from sqlalchemy import text
    import hashlib
    import uuid

    # Validate blood group
    valid_blood_groups = {'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'}
    blood_group = req.blood_group if req.blood_group in valid_blood_groups else "Unknown"

    if IS_MOCK_MODE:
        # Mock registration using local SQLite mock_auth table
        password_hash = hashlib.sha256(req.password.encode()).hexdigest()
        
        # Check if email exists
        check_stmt = text("SELECT auth_id FROM mock_auth WHERE email = :email")
        existing = await db.execute(check_stmt, {"email": req.email})
        if existing.first() is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"error": "Email already registered", "code": "EMAIL_ALREADY_REGISTERED"}
            )
            
        # Create a mock auth_id
        auth_id = str(uuid.uuid4())
        
        # Insert credentials
        insert_stmt = text("INSERT INTO mock_auth (auth_id, email, password_hash) VALUES (:auth_id, :email, :password_hash)")
        await db.execute(insert_stmt, {"auth_id": auth_id, "email": req.email, "password_hash": password_hash})
        
        access_token = f"mock-token-{auth_id}"
    else:
        # Step 1: Sign up user in Supabase Auth
        supabase_signup_url = f"{settings.SUPABASE_URL}/auth/v1/signup"
        headers = {
            "apikey": settings.SUPABASE_ANON_KEY,
            "Content-Type": "application/json"
        }
        payload = {
            "email": req.email,
            "password": req.password
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(supabase_signup_url, json=payload, headers=headers)
                if response.status_code != 200:
                    error_detail = response.json().get("msg", "Signup failed")
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail={"error": error_detail, "code": "SUPABASE_SIGNUP_FAILED"}
                    )
                auth_data = response.json()
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={"error": f"Auth gateway error: {str(e)}", "code": "AUTH_GATEWAY_ERROR"}
            )

        # Extract Supabase auth user id and token
        auth_id = auth_data.get("user", {}).get("id")
        access_token = auth_data.get("access_token")

        if not auth_id or not access_token:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={"error": "Failed to retrieve auth credentials", "code": "AUTH_CREDENTIALS_MISSING"}
            )

    # Step 2: Generate unique QR ID with collision check
    qr_id = generate_unique_qr_id()
    attempts = 0
    while await is_qr_id_taken(qr_id, db) and attempts < 10:
        qr_id = generate_unique_qr_id()
        attempts += 1

    # Step 3: Insert user profile in DB
    new_user = User(
        auth_id=auth_id,
        name=req.name,
        blood_group=blood_group,
        medical_notes=req.medical_notes,
        qr_unique_id=qr_id
    )
    
    try:
        db.add(new_user)
        await db.flush() # Sync with database to populate fields
    except Exception as e:
        # If user creation fails in DB, we could delete Supabase auth user, 
        # but standard flow relies on DB constraints. We roll back and raise error.
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": f"Failed to create user profile: {str(e)}", "code": "PROFILE_CREATION_FAILED"}
        )

    return {
        "data": {
            "access_token": access_token,
            "user": {
                "id": str(new_user.id),
                "auth_id": str(new_user.auth_id),
                "name": new_user.name,
                "blood_group": new_user.blood_group,
                "qr_unique_id": new_user.qr_unique_id,
                "medical_notes": new_user.medical_notes,
                "profile_photo": new_user.profile_photo,
                "created_at": new_user.created_at.isoformat() if new_user.created_at else None
            }
        },
        "message": "User registered successfully"
    }

@router.post("/login")
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    from backend.database import IS_MOCK_MODE
    from sqlalchemy import text
    import hashlib

    if IS_MOCK_MODE:
        password_hash = hashlib.sha256(req.password.encode()).hexdigest()
        
        # Check credentials in mock_auth
        stmt = text("SELECT auth_id, password_hash FROM mock_auth WHERE email = :email")
        result = await db.execute(stmt, {"email": req.email})
        row = result.first()
        
        if not row or row.password_hash != password_hash:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"error": "Invalid email or password", "code": "INVALID_CREDENTIALS"}
            )
            
        auth_id = row.auth_id
        access_token = f"mock-token-{auth_id}"
    else:
        # Sign in user with Supabase Auth
        supabase_login_url = f"{settings.SUPABASE_URL}/auth/v1/token?grant_type=password"
        headers = {
            "apikey": settings.SUPABASE_ANON_KEY,
            "Content-Type": "application/json"
        }
        payload = {
            "email": req.email,
            "password": req.password
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(supabase_login_url, json=payload, headers=headers)
                if response.status_code != 200:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail={"error": "Invalid email or password", "code": "INVALID_CREDENTIALS"}
                    )
                auth_data = response.json()
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={"error": f"Auth gateway error: {str(e)}", "code": "AUTH_GATEWAY_ERROR"}
            )

        auth_id = auth_data.get("user", {}).get("id")
        access_token = auth_data.get("access_token")

        if not auth_id or not access_token:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={"error": "Failed to retrieve token", "code": "TOKEN_RETRIEVAL_FAILED"}
            )

    # Fetch profile details
    stmt = select(User).where(User.auth_id == auth_id)
    result = await db.execute(stmt)
    user = result.scalars().first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "User profile not found", "code": "PROFILE_NOT_FOUND"}
        )

    return {
        "data": {
            "access_token": access_token,
            "user": {
                "id": str(user.id),
                "auth_id": str(user.auth_id),
                "name": user.name,
                "blood_group": user.blood_group,
                "qr_unique_id": user.qr_unique_id,
                "medical_notes": user.medical_notes,
                "profile_photo": user.profile_photo
            }
        },
        "message": "Login successful"
    }

@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    return {
        "data": {
            "id": str(current_user.id),
            "auth_id": str(current_user.auth_id),
            "name": current_user.name,
            "blood_group": current_user.blood_group,
            "qr_unique_id": current_user.qr_unique_id,
            "medical_notes": current_user.medical_notes,
            "profile_photo": current_user.profile_photo,
            "created_at": current_user.created_at.isoformat() if current_user.created_at else None
        },
        "message": "Profile details retrieved"
    }

@router.post("/change-password")
async def change_password(
    req: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    # We need the client's token to pass it to the Supabase User Update API
    auth_header: Optional[str] = Depends(HTTPBearer(auto_error=False))
):
    from backend.database import IS_MOCK_MODE
    from sqlalchemy import text
    import hashlib

    if IS_MOCK_MODE:
        password_hash = hashlib.sha256(req.new_password.encode()).hexdigest()
        stmt = text("UPDATE mock_auth SET password_hash = :password_hash WHERE auth_id = :auth_id")
        await db.execute(stmt, {"password_hash": password_hash, "auth_id": current_user.auth_id})
        return {
            "data": None,
            "message": "Password changed successfully"
        }

    if not auth_header:
         raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Missing authorization token", "code": "MISSING_TOKEN"}
        )

    token = auth_header.credentials
    supabase_update_user_url = f"{settings.SUPABASE_URL}/auth/v1/user"
    headers = {
        "Authorization": f"Bearer {token}",
        "apikey": settings.SUPABASE_ANON_KEY,
        "Content-Type": "application/json"
    }
    payload = {
        "password": req.new_password
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(supabase_update_user_url, json=payload, headers=headers)
            if response.status_code != 200:
                error_detail = response.json().get("msg", "Failed to change password")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"error": error_detail, "code": "PASSWORD_CHANGE_FAILED"}
                )
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": f"Auth gateway error: {str(e)}", "code": "AUTH_GATEWAY_ERROR"}
        )

    return {
        "data": None,
        "message": "Password changed successfully"
    }
