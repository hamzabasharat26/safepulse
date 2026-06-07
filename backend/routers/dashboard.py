from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models.user import User
from backend.models.alert import Alert

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

# ── REQUEST MODELS ─────────────────────────────────────────────────────
class MarkReadRequest(BaseModel):
    alert_ids: Optional[List[str]] = None
    all: Optional[bool] = False

# ── ENDPOINTS ──────────────────────────────────────────────────────────
@router.get("/stats")
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch counts grouped by alert_type
    stmt = (
        select(Alert.alert_type, func.count(Alert.id))
        .where(Alert.user_id == current_user.id)
        .group_by(Alert.alert_type)
    )
    result = await db.execute(stmt)
    counts = {row[0]: row[1] for row in result.all()}

    # Fetch total unread count
    unread_stmt = (
        select(func.count(Alert.id))
        .where(Alert.user_id == current_user.id, Alert.is_read == False)
    )
    unread_result = await db.execute(unread_stmt)
    unread_count = unread_result.scalar() or 0

    return {
        "data": {
            "total_scans": counts.get("scan", 0),
            "total_messages": counts.get("message", 0),
            "total_callbacks": counts.get("callback", 0),
            "total_locations": counts.get("location", 0),
            "unread_count": unread_count
        },
        "message": "Stats retrieved successfully"
    }

@router.get("/alerts")
async def get_alerts_feed(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    type: str = Query(default="all"), # 'all', 'scan', 'message', 'callback', 'location'
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    offset = (page - 1) * limit

    # Build base select statement
    stmt = select(Alert).where(Alert.user_id == current_user.id)
    count_stmt = select(func.count(Alert.id)).where(Alert.user_id == current_user.id)

    if type != "all":
        stmt = stmt.where(Alert.alert_type == type)
        count_stmt = count_stmt.where(Alert.alert_type == type)

    # Order alerts descending
    stmt = stmt.order_by(Alert.created_at.desc()).offset(offset).limit(limit)

    # Execute both count and query
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    alerts_result = await db.execute(stmt)
    alerts = alerts_result.scalars().all()

    # Format alerts list
    alert_list = []
    for alert in alerts:
        maps_url = None
        if alert.alert_type == "location" and alert.location_lat is not None and alert.location_lng is not None:
            maps_url = f"https://www.google.com/maps?q={alert.location_lat},{alert.location_lng}"

        alert_list.append({
            "id": str(alert.id),
            "alert_type": alert.alert_type,
            "location_lat": alert.location_lat,
            "location_lng": alert.location_lng,
            "maps_url": maps_url,
            "stranger_note": alert.stranger_note,
            "stranger_phone": alert.stranger_phone,
            "stranger_ip": alert.stranger_ip,
            "is_read": alert.is_read,
            "created_at": alert.created_at.isoformat() if alert.created_at else None
        })

    has_more = total > (offset + len(alerts))

    return {
        "data": {
            "alerts": alert_list,
            "total": total,
            "page": page,
            "has_more": has_more
        },
        "message": "Alert feed retrieved successfully"
    }

@router.post("/alerts/mark-read")
async def mark_alerts_read(
    req: MarkReadRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if req.all:
        stmt = (
            update(Alert)
            .where(Alert.user_id == current_user.id, Alert.is_read == False)
            .values(is_read=True)
        )
        await db.execute(stmt)
    elif req.alert_ids:
        # Convert IDs to string/uuid types matching database
        stmt = (
            update(Alert)
            .where(
                Alert.user_id == current_user.id,
                Alert.id.in_(req.alert_ids),
                Alert.is_read == False
            )
            .values(is_read=True)
        )
        await db.execute(stmt)
    else:
        return {
            "data": None,
            "message": "No alert IDs specified"
        }

    await db.commit()

    return {
        "data": None,
        "message": "Alerts marked as read successfully"
    }
