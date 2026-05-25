from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserOut(BaseModel):
    id: str
    name: str
    name_th: str | None
    username: str
    email: str
    department: str | None
    role: str
    status: str
    last_active_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    data: list[UserOut]
    total: int


class UserCreate(BaseModel):
    name: str
    name_th: str | None = None
    email: str
    department: str
    role: str = "member"
    password: str


class UserPatchRole(BaseModel):
    role: str  # "admin" | "member"


class UserPatchStatus(BaseModel):
    status: str  # "active" | "inactive"


class UserUpdate(BaseModel):
    name: str | None = None
    name_th: str | None = None
    email: str | None = None
    department: str | None = None


class UserPatchPassword(BaseModel):
    password: str
