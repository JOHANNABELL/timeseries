"""Commentaire libre facultatif dans avis_documentation (1000 caractères au plus).

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("avis_documentation", sa.Column("commentaire", sa.Text(), nullable=True))
    op.create_check_constraint(
        "ck_avis_documentation_commentaire_longueur", "avis_documentation", "char_length(commentaire) <= 1000"
    )


def downgrade() -> None:
    op.drop_constraint("ck_avis_documentation_commentaire_longueur", "avis_documentation", type_="check")
    op.drop_column("avis_documentation", "commentaire")
