from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from modules.avis_documentation.model import LONGUEUR_MAX_COMMENTAIRE


class AvisDocEntree(BaseModel):
    model_config = ConfigDict(extra="forbid")

    helpful: bool
    level: Literal["general", "technical"]
    comment: str | None = Field(default=None, max_length=LONGUEUR_MAX_COMMENTAIRE)
