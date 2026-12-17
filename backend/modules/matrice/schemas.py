import uuid
from datetime import datetime

from pydantic import BaseModel


class VersionCourte(BaseModel):
    id: uuid.UUID
    number: int


class Libelles(BaseModel):
    fr: str | None
    en: str | None


class VarianteSortie(BaseModel):
    code: str
    label: Libelles
    help: Libelles


class GroupeSortie(BaseModel):
    key: str
    role: str  # capital, intermediaire ou filtre
    order: int | None
    label: Libelles
    variants: list[VarianteSortie]


class FamilleSortie(BaseModel):
    key: str
    recommendable: bool
    label: Libelles


class ModeleSortie(BaseModel):
    key: str
    family: str
    equivalence: str | None
    label: Libelles


class CatalogueSortie(BaseModel):
    matrix_version: VersionCourte
    data_characteristics: list[GroupeSortie]
    task_characteristics: list[GroupeSortie]
    families: list[FamilleSortie]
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
