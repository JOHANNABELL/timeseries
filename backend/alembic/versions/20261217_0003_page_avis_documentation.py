"""avis_documentation : la page est identifiée par sa route (colonne page) au lieu d'un slug.

La colonne slug est renommée en page (les avis existants gardent leur valeur) ; la règle de format
[a-z0-9_]{1,64} est remplacée par une simple limite de longueur (1 à 255 caractères).

Corrige aussi le nom de la contrainte créée par 0002 : la convention de nommage l'avait préfixée deux fois
(nom tronqué « …_b93d »). Les noms sont donnés ici avec op.f() pour être pris tels quels.

Revision ID: 0003
Revises: 0002
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


NOM_0002 = "ck_avis_documentation_ck_avis_documentation_commentaire_b93d"  # nom réel créé par 0002


def upgrade() -> None:
    op.drop_index("ix_avis_documentation_slug_niveau", table_name="avis_documentation")
    op.drop_constraint(op.f("ck_avis_documentation_slug"), "avis_documentation", type_="check")
    op.drop_constraint(op.f(NOM_0002), "avis_documentation", type_="check")
    op.alter_column("avis_documentation", "slug", new_column_name="page")
    op.create_check_constraint(
        op.f("ck_avis_documentation_page_longueur"), "avis_documentation", "char_length(page) BETWEEN 1 AND 255"
    )
    op.create_check_constraint(
        op.f("ck_avis_documentation_commentaire_longueur"), "avis_documentation", "char_length(commentaire) <= 1000"
    )
    op.create_index("ix_avis_documentation_page_niveau", "avis_documentation", ["page", "niveau"])


def downgrade() -> None:
    # Échoue si une route enregistrée ne respecte pas l'ancien format de slug : on refuse plutôt que de perdre des avis.
    op.drop_index("ix_avis_documentation_page_niveau", table_name="avis_documentation")
    op.drop_constraint(op.f("ck_avis_documentation_commentaire_longueur"), "avis_documentation", type_="check")
    op.drop_constraint(op.f("ck_avis_documentation_page_longueur"), "avis_documentation", type_="check")
    op.alter_column("avis_documentation", "page", new_column_name="slug")
    op.create_check_constraint(op.f(NOM_0002), "avis_documentation", "char_length(commentaire) <= 1000")
    op.create_check_constraint(op.f("ck_avis_documentation_slug"), "avis_documentation", "slug ~ '^[a-z0-9_]{1,64}$'")
    op.create_index("ix_avis_documentation_slug_niveau", "avis_documentation", ["slug", "niveau"])
