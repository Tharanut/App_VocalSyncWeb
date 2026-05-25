from pydantic import BaseModel


class LoginRequest(BaseModel):
    username: str
    password: str
    remember: bool = False


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserMe(BaseModel):
    id: str
    name: str
    name_th: str | None
    username: str
    email: str
    department: str | None
    role: str
    status: str

    model_config = {"from_attributes": True}
