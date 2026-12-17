"""Table `avis_documentation` : un avis anonyme « page utile ou non »."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Index, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from database import Base

FORMAT_SLUG = "^[a-z0-9_]{1,64}$"


class AvisDocumentation(Base):
    __tablename__ = "avis_documentation"
    __table_args__ = (
        CheckConstraint(f"slug ~ '{FORMAT_SLUG}'", name="slug"),
        CheckConstraint("niveau IN ('general', 'technical')", name="niveau"),
        Index("ix_avis_documentation_slug_niveau", "slug", "niveau"),
    )

    id_avis_doc: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid()
    )
    slug: Mapped[str] = mapped_column(Text)
    niveau: Mapped[str] = mapped_column(Text)
    utile: Mapped[bool] = mapped_column(Boolean)
    date_avis: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
