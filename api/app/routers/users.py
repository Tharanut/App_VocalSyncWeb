import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserOut, UserListResponse, UserCreate, UserPatchRole, UserPatchStatus, UserUpdate, UserPatchPassword
from app.services.auth_service import hash_password
from app.dependencies import get_current_user, require_admin

router = APIRouter()


@router.get("", response_model=UserListResponse)
async def list_users(
    q: str = Query(default=""),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    stmt = select(User).order_by(User.name)
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                User.name.ilike(like),
                User.name_th.ilike(like),
                User.email.ilike(like),
                User.department.ilike(like),
                User.username.ilike(like),
            )
        )
    result = await db.execute(stmt)
    users = result.scalars().all()
    return UserListResponse(data=list(users), total=len(users))


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    body: UserCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    # Check duplicate email / username
    dup = await db.execute(
        select(User).where(or_(User.email == body.email, User.username == body.email.split("@")[0]))
    )
    if dup.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already exists")

    if body.role not in ("admin", "member"):
        raise HTTPException(status_code=422, detail="Invalid role")

    user = User(
        id=str(uuid.uuid4()),
        name=body.name,
        name_th=body.name_th or body.name,
        username=body.email.split("@")[0],
        email=body.email,
        password_hash=hash_password(body.password),
        department=body.department,
        role=body.role,
        status="active",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/{user_id}/role", response_model=UserOut)
async def patch_role(
    user_id: str,
    body: UserPatchRole,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(require_admin),
):
    if user_id == current.id:
        raise HTTPException(status_code=403, detail="Cannot change your own role")
    if body.role not in ("admin", "member"):
        raise HTTPException(status_code=422, detail="Invalid role")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.role = body.role
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/{user_id}/status", response_model=UserOut)
async def patch_status(
    user_id: str,
    body: UserPatchStatus,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(require_admin),
):
    if user_id == current.id:
        raise HTTPException(status_code=403, detail="Cannot change your own status")
    if body.status not in ("active", "inactive"):
        raise HTTPException(status_code=422, detail="Invalid status")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.status = body.status
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: str,
    body: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(require_admin),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if body.name is not None:
        user.name = body.name
    if body.name_th is not None:
        user.name_th = body.name_th
    if body.department is not None:
        user.department = body.department
    if body.email is not None:
        new_email = body.email.strip().lower()
        if new_email != user.email:
            dup = await db.execute(
                select(User).where(User.email == new_email, User.id != user_id)
            )
            if dup.scalar_one_or_none():
                raise HTTPException(status_code=409, detail="Email นี้ถูกใช้งานแล้ว")
            user.email = new_email

    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/{user_id}/password", response_model=UserOut)
async def patch_password(
    user_id: str,
    body: UserPatchPassword,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    if not body.password or len(body.password.strip()) < 6:
        raise HTTPException(status_code=422, detail="รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.password_hash = hash_password(body.password.strip())
    await db.commit()
    await db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=204)
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(require_admin),
):
    if user_id == current.id:
        raise HTTPException(status_code=403, detail="Cannot delete yourself")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != "inactive":
        raise HTTPException(status_code=400, detail="ต้อง Deactivate ก่อนลบ")

    await db.delete(user)
    await db.commit()


@router.get("/{user_id}", response_model=UserOut)
async def get_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
