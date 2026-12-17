import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

Role = Literal["professional", "admin"]
Langue = Literal["fr", "en"]


class UtilisateurSortie(BaseModel):
    user_id: uuid.UUID
    email: str
    role: Role
    language: Langue
    created_at: datetime


class SuppressionEntree(BaseModel):
    password: str = Field(min_length=1, max_length=1024)


class RoleEntree(BaseModel):
    role: Role


class PageUtilisateurs(BaseModel):
    items: list[UtilisateurSortie]
    page: int
    page_size: int
    total: int
