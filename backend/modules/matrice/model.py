"""Table `version_matrice` : une version de la matrice. Son contenu n'est pas en base :
il est dans le fichier de production livré avec le code, dont on garde le nom et l'empreinte."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, Text, func, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class VersionMatrice(Base):
    __tablename__ = "version_matrice"
    __table_args__ = (
        CheckConstraint("numero >= 1", name="numero"),
        CheckConstraint("empreinte_matrice ~ '^[0-9a-f]{64}$'", name="empreinte"),
        # Une seule version en production à la fois.
        Index(
            "uq_version_matrice_une_en_production",
            "en_production",
            unique=True,
            postgresql_where=text("en_production"),
        ),
    )

    id_version: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid()
    )
    # PRECEDER : la version dont celle-ci part.
    id_version_precedente: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("version_matrice.id_version", ondelete="RESTRICT")
    )
    numero: Mapped[int] = mapped_column(Integer, unique=True)
    date_calcul: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    parametres_json: Mapped[dict] = mapped_column(JSONB)
    evaluation_json: Mapped[dict | None] = mapped_column(JSONB)
    en_production: Mapped[bool] = mapped_column(Boolean, server_default="false")
    commentaire: Mapped[str | None] = mapped_column(Text)
    fichier_matrice: Mapped[str] = mapped_column(Text)
    empreinte_matrice: Mapped[str] = mapped_column(Text)
