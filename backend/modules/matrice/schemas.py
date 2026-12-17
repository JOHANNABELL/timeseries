import uuid
from datetime import datetime

from pydantic import BaseModel


class VersionCourte(BaseModel):
    id: uuid.UUID
    number: int


class VarianteSortie(BaseModel):
    code: str
    label: str


class GroupeSortie(BaseModel):
    key: str
    variants: list[VarianteSortie]


class ModeleSortie(BaseModel):
    key: str
    family: str | None


class CatalogueSortie(BaseModel):
    matrix_version: VersionCourte
    data_characteristics: list[GroupeSortie]
    task_characteristics: list[GroupeSortie]
    models: list[ModeleSortie]


class VersionSortie(BaseModel):
    id: uuid.UUID
    number: int
    previous_id: uuid.UUID | None
    computed_at: datetime
    in_production: bool
    comment: str | None
    file: str
    fingerprint: str
    parameters: dict
    evaluation: dict | None
