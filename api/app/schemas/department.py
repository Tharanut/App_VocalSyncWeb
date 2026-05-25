from datetime import datetime
from pydantic import BaseModel


class DepartmentOut(BaseModel):
    id: int
    name: str
    created_at: datetime
    member_count: int = 0

    model_config = {"from_attributes": True}


class DepartmentCreate(BaseModel):
    name: str
