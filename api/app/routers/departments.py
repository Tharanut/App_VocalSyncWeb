from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.department import Department
from app.models.user import User
from app.schemas.department import DepartmentOut, DepartmentCreate
from app.dependencies import get_current_user, require_admin

router = APIRouter()


@router.get("", response_model=list[DepartmentOut])
async def list_departments(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Department).order_by(Department.name))
    depts = result.scalars().all()

    # นับจำนวน member ใน department นั้น
    count_result = await db.execute(
        select(User.department, func.count(User.id).label("cnt"))
        .where(User.department.isnot(None))
        .group_by(User.department)
    )
    count_map = {row.department: row.cnt for row in count_result}

    return [
        DepartmentOut(id=d.id, name=d.name, created_at=d.created_at, member_count=count_map.get(d.name, 0))
        for d in depts
    ]


@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
async def create_department(
    body: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Department name is required")

    dup = await db.execute(select(Department).where(Department.name == name))
    if dup.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Department already exists")

    dept = Department(name=name)
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    return DepartmentOut(id=dept.id, name=dept.name, created_at=dept.created_at, member_count=0)


@router.delete("/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_department(
    dept_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    # ตรวจว่ามี member ใช้อยู่ไหม
    member_check = await db.execute(
        select(func.count(User.id)).where(User.department == dept.name)
    )
    count = member_check.scalar_one()
    if count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"ไม่สามารถลบได้ มีสมาชิก {count} คนอยู่ใน {dept.name}"
        )

    await db.delete(dept)
    await db.commit()
