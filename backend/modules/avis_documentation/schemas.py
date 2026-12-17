from typing import Literal

from pydantic import BaseModel, ConfigDict


class AvisDocEntree(BaseModel):
    model_config = ConfigDict(extra="forbid")

    helpful: bool
    level: Literal["general", "technical"]
