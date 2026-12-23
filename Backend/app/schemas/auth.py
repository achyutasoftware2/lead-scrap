
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):

    username: str = Field(
        min_length=3,
        max_length=100
    )

    password: str = Field(
        min_length=1,
        max_length=128
    )



class TokenResponse(BaseModel):

    access_token: str
    token_type: str = "bearer"
    id: int
    username: str
    email: str | None = None
    role: str = "admin"
    is_active: bool



class AdminResponse(BaseModel):

    id: int
    username: str
    email: str | None = None
    role: str = "admin"
    is_active: bool

    model_config = {
        "from_attributes": True
    }
