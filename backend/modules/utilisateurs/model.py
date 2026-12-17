"""Table `utilisateur` : un compte, professionnel ou administrateur (voir le dictionnaire de données)."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Index, Integer, Text, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from database import Base

ROLES = ("professional", "admin")
LANGUES = ("fr", "en")


class Utilisateur(Base):
    __tablename__ = "utilisateur"
    __table_args__ = (
        CheckConstraint(f"role IN {ROLES}", name="role"),
        CheckConstraint(f"langue IN {LANGUES}", name="langue"),
        CheckConstraint("char_length(email) <= 254", name="email_longueur"),
        CheckConstraint("version_jetons >= 0", name="version_jetons"),
        # Un email ne sert qu'une fois, quelle que soit la casse.
        Index("uq_utilisateur_email_minuscule", func.lower(text("email")), unique=True),
    )

    id_utilisateur: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid()
    )
    email: Mapped[str] = mapped_column(Text)
    mot_de_passe_hache: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(Text, server_default="professional")
    langue: Mapped[str] = mapped_column(Text, server_default="en")
    compte_confirme: Mapped[bool] = mapped_column(Boolean, server_default="false")
    consentement: Mapped[bool] = mapped_column(Boolean, server_default="false")
    # Recopiée dans chaque JWT ; l'augmenter rend tous les jetons déjà émis invalides.
    version_jetons: Mapped[int] = mapped_column(Integer, server_default="0")
    date_creation: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
