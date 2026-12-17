import uuid
from datetime import datetime

from pydantic import BaseModel


class EntreeSortie(BaseModel):
    entry_id: uuid.UUID
    user_id: uuid.UUID
    action: str
    object: str
    details: dict | None
    created_at: datetime


class PageJournal(BaseModel):
    items: list[EntreeSortie]
    page: int
    page_size: int
    total: int
