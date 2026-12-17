"""Table `journal` : une action d'administration tracée. Ajouts seulement, jamais de modification."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class EntreeJournal(Base):
    __tablename__ = "journal"
    __table_args__ = (Index("ix_journal_date_action", "date_action"), Index("ix_journal_objet", "objet"))

    id_journal: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid()
    )
    # EFFECTUER : l'auteur ne peut pas être supprimé tant qu'il a des entrées (RESTRICT).
    id_utilisateur: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("utilisateur.id_utilisateur", ondelete="RESTRICT")
    )
    action: Mapped[str] = mapped_column(Text)
    objet: Mapped[str] = mapped_column(Text)
    details_json: Mapped[dict | None] = mapped_column(JSONB)
    date_action: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
