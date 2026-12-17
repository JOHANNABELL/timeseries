from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from modules.avis_documentation.model import LONGUEUR_MAX_COMMENTAIRE, LONGUEUR_MAX_PAGE


class AvisDocEntree(BaseModel):
    model_config = ConfigDict(extra="forbid")

    page: str = Field(min_length=1, max_length=LONGUEUR_MAX_PAGE, examples=["/docs/tcn"])
    helpful: bool
    level: Literal["general", "technical"]
    comment: str | None = Field(default=None, max_length=LONGUEUR_MAX_COMMENTAIRE)
