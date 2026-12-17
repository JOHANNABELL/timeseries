"""Corps des requêtes et réponses des analyses.

`ResultatAnalyse` décrit `resultat_json` (dictionnaire de données). Le contrôleur fait passer
chaque résultat du moteur par ce schéma avant de l'enregistrer : un JSON non conforme n'entre
jamais en base, et la même forme est publiée dans /openapi.json pour le front-end.
"""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from modules.matrice.schemas import VersionCourte

Profil = dict[str, str]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class VersionDuResultat(_Strict):
    numero: int
    empreinte: str = Field(pattern="^[0-9a-f]{64}$")


class LigneClassement(_Strict):
    rang: int = Field(ge=1)
    modele: str
    famille: str
    s_cap: float
    s_int: float


class Exclusion(_Strict):
    modele: str
    variante: str
    type: Literal["exclusion", "penalite"]
    note_fixee: float
    raison_fr: str | None
    raison_en: str | None


class Scenario(_Strict):
    groupe: str
    # PROVISOIRE (forme à fixer) : variante → modèles dans l'ordre du classement.
    si: dict[str, list[str]]


class ResultatAnalyse(_Strict):
    version_matrice: VersionDuResultat
    profil_connu: Profil
    groupes_manquants: list[str]
    classement: list[LigneClassement]
    exclus: list[Exclusion]
    scenarios: list[Scenario]
    avertissements: list[str]


class LancementEntree(_Strict):
    data_characteristics: Profil = Field(default_factory=dict)
    task_characteristics: Profil = Field(default_factory=dict)
    models: dict[str, bool]
    source_analysis_id: uuid.UUID | None = None


class AvisSortie(BaseModel):
    useful: bool | None
    chosen_model: str | None
    chosen_model_other: str | None


class AnalyseSortie(BaseModel):
    analysis_id: uuid.UUID
    created_at: datetime
    matrix_version: VersionCourte
    language: Literal["fr", "en"]
    data_characteristics: Profil
    task_characteristics: Profil
    models: dict[str, bool]
    result: ResultatAnalyse
    feedback: AvisSortie | None
    source_analysis_id: uuid.UUID | None


class ResumeSortie(BaseModel):
    analysis_id: uuid.UUID
    created_at: datetime
    matrix_version: VersionCourte
    first_model: str | None
    profile_summary: list[str]
    feedback: AvisSortie | None
    source_analysis_id: uuid.UUID | None


class PageSortie(BaseModel):
    items: list[ResumeSortie]
    page: int
    page_size: int
    total: int


class AvisEntree(_Strict):
    useful: bool | None = None
    chosen_model: str | None = None
    chosen_model_other: str | None = Field(default=None, max_length=100)


class AvisEnregistreSortie(AvisSortie):
    analysis_id: uuid.UUID
    updated_at: datetime
