from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.database import get_db
from app.models.system_setting import SystemSetting
from app.models.user import User
from app.dependencies import require_admin

router = APIRouter()


class AdminUserOut(BaseModel):
    id: str
    name: str
    name_th: str | None
    email: str
    status: str
    model_config = {"from_attributes": True}


class SettingsOut(BaseModel):
    notification_admin_id: str | None
    notification_admin: AdminUserOut | None


class SettingsPatch(BaseModel):
    notification_admin_id: str | None


async def _get_setting(db: AsyncSession, key: str) -> str | None:
    result = await db.execute(select(SystemSetting).where(SystemSetting.key == key))
    row = result.scalar_one_or_none()
    return row.value if row else None


async def _set_setting(db: AsyncSession, key: str, value: str | None) -> None:
    result = await db.execute(select(SystemSetting).where(SystemSetting.key == key))
    row = result.scalar_one_or_none()
    if row:
        row.value = value
    else:
        db.add(SystemSetting(key=key, value=value))
    await db.commit()


@router.get("", response_model=SettingsOut)
async def get_settings(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    admin_id = await _get_setting(db, "notification_admin_id")
    admin_user = None
    if admin_id:
        r = await db.execute(select(User).where(User.id == admin_id, User.role == "admin"))
        u = r.scalar_one_or_none()
        if u:
            admin_user = AdminUserOut.model_validate(u)

    return SettingsOut(notification_admin_id=admin_id, notification_admin=admin_user)


@router.patch("", response_model=SettingsOut)
async def update_settings(
    body: SettingsPatch,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    if body.notification_admin_id:
        r = await db.execute(
            select(User).where(User.id == body.notification_admin_id, User.role == "admin", User.status == "active")
        )
        if not r.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Admin user not found or inactive")

    await _set_setting(db, "notification_admin_id", body.notification_admin_id)

    # Return updated settings
    admin_id = body.notification_admin_id
    admin_user = None
    if admin_id:
        r = await db.execute(select(User).where(User.id == admin_id))
        u = r.scalar_one_or_none()
        if u:
            admin_user = AdminUserOut.model_validate(u)

    return SettingsOut(notification_admin_id=admin_id, notification_admin=admin_user)


@router.get("/admins", response_model=list[AdminUserOut])
async def list_admins(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    result = await db.execute(
        select(User).where(User.role == "admin").order_by(User.name)
    )
    return [AdminUserOut.model_validate(u) for u in result.scalars().all()]
