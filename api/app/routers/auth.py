from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, Cookie, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from app.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse, UserMe
from app.services.auth_service import (
    verify_password, create_access_token, create_refresh_token, decode_refresh_token
)
from app.dependencies import get_current_user
from app.config import settings
from app.services.email_service import send_forgot_password_email
from app.models.system_setting import SystemSetting
from pydantic import BaseModel

class ForgotPasswordRequest(BaseModel):
    username: str  # username หรือ email

router = APIRouter()

COOKIE_NAME = "vs_refresh"


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, response: Response, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User).where(or_(User.username == body.username, User.email == body.username))
    )
    user = result.scalar_one_or_none()

    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Wrong username or password")
    if user.status != "active":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    # Update last active
    user.last_active_at = datetime.now(timezone.utc)
    await db.commit()

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id, remember=body.remember)
    days = settings.JWT_REFRESH_EXPIRE_DAYS if body.remember else 1

    response.set_cookie(
        key=COOKIE_NAME, value=refresh_token,
        httponly=True, samesite="lax",
        max_age=days * 86400,
    )
    return TokenResponse(access_token=access_token)


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE_NAME)
    return {"message": "ok"}


@router.post("/refresh", response_model=TokenResponse)
async def refresh(response: Response, db: AsyncSession = Depends(get_db),
                  refresh_token: str | None = Cookie(default=None, alias=COOKIE_NAME)):
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No refresh token")

    payload = decode_refresh_token(refresh_token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    result = await db.execute(select(User).where(User.id == payload["sub"]))
    user = result.scalar_one_or_none()
    if not user or user.status != "active":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    access_token = create_access_token(user.id)
    return TokenResponse(access_token=access_token)


@router.get("/me", response_model=UserMe)
async def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password")
async def forgot_password(
    body: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    # ค้นหา user จาก username หรือ email
    result = await db.execute(
        select(User).where(
            or_(User.username == body.username.strip(),
                User.email == body.username.strip())
        )
    )
    user = result.scalar_one_or_none()

    # ไม่บอกว่าหา user ไม่เจอ (security best practice)
    if not user or user.status != "active":
        return {"message": "หากบัญชีนี้มีอยู่ในระบบ admin จะได้รับอีเมลแจ้งเตือน"}

    if not settings.smtp_enabled:
        raise HTTPException(
            status_code=503,
            detail="ระบบอีเมลยังไม่ได้ตั้งค่า — กรุณาติดต่อ Admin โดยตรง"
        )

    # ดึง notification admin จาก DB ก่อน ถ้าไม่มีใช้ ADMIN_EMAIL จาก .env
    notify_email = settings.ADMIN_EMAIL
    setting_row = await db.execute(
        select(SystemSetting).where(SystemSetting.key == "notification_admin_id")
    )
    setting = setting_row.scalar_one_or_none()
    if setting and setting.value:
        admin_row = await db.execute(
            select(User).where(User.id == setting.value, User.role == "admin", User.status == "active")
        )
        admin_user = admin_row.scalar_one_or_none()
        if admin_user:
            notify_email = admin_user.email

    if not notify_email:
        raise HTTPException(status_code=503, detail="ยังไม่ได้กำหนด Admin ผู้รับแจ้งเตือน")

    try:
        await send_forgot_password_email(
            requester_name=user.name,
            requester_username=user.username,
            requester_email=user.email,
            admin_email=notify_email,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ส่งอีเมลไม่สำเร็จ: {str(e)}")

    return {"message": "ส่งอีเมลแจ้ง Admin แล้ว กรุณารอการติดต่อกลับ"}
