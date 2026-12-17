"""Table `analyse` : un lancement de la matrice, son résultat tel qu'il a été montré, et l'avis de l'utilisateur."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Text, func, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from database import Base

AUTRE_MODELE = "other"


class Analyse(Base):
    __tablename__ = "analyse"
    __table_args__ = (
        CheckConstraint("langue IN ('fr', 'en')", name="langue"),
        CheckConstraint("id_analyse_source IS NULL OR id_analyse_source <> id_analyse", name="source_differente"),
        CheckConstraint("char_length(modele_retenu_autre) <= 100", name="autre_longueur"),
        CheckConstraint(f"modele_retenu_autre IS NULL OR modele_retenu = '{AUTRE_MODELE}'", name="autre_si_other"),
        Index("ix_analyse_utilisateur_date", "id_utilisateur", text("date_analyse DESC")),
        Index("ix_analyse_id_version", "id_version"),
        Index("ix_analyse_id_analyse_source", "id_analyse_source"),
    )

    id_analyse: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid()
    )
    # REALISER : vidée à la suppression du compte, l'analyse reste anonyme.
    id_utilisateur: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("utilisateur.id_utilisateur", ondelete="SET NULL")
    )
    # UTILISER : une version utilisée ne peut pas disparaître.
    id_version: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("version_matrice.id_version", ondelete="RESTRICT")
    )
    # RELANCER : l'analyse dont celle-ci est la relance.
    id_analyse_source: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("analyse.id_analyse", ondelete="SET NULL")
    )
    donnees_json: Mapped[dict] = mapped_column(JSONB)
    tache_json: Mapped[dict] = mapped_column(JSONB)
    modeles_choisis_json: Mapped[dict] = mapped_column(JSONB)
    resultat_json: Mapped[dict] = mapped_column(JSONB)
    langue: Mapped[str] = mapped_column(Text)
    utile: Mapped[bool | None] = mapped_column(Boolean)
    modele_retenu: Mapped[str | None] = mapped_column(Text)
    modele_retenu_autre: Mapped[str | None] = mapped_column(Text)
    date_analyse: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    date_avis: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
