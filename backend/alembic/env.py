"""Migrations Alembic : l'adresse de la base vient des réglages, les tables des modèles."""

from sqlalchemy import engine_from_config, pool

from alembic import context
from config import reglages
from database import Base
from modules.analyses.model import Analyse  # noqa: F401  (enregistre la table)
from modules.avis_documentation.model import AvisDocumentation  # noqa: F401
from modules.journal.model import EntreeJournal  # noqa: F401
from modules.matrice.model import VersionMatrice  # noqa: F401
from modules.utilisateurs.model import Utilisateur  # noqa: F401

configuration = context.config
configuration.set_main_option("sqlalchemy.url", reglages().database_url.replace("%", "%%"))
cible = Base.metadata


def hors_ligne() -> None:
    context.configure(url=configuration.get_main_option("sqlalchemy.url"), target_metadata=cible, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def en_ligne() -> None:
    moteur = engine_from_config(
        configuration.get_section(configuration.config_ini_section, {}), prefix="sqlalchemy.", poolclass=pool.NullPool
    )
    with moteur.connect() as connexion:
        context.configure(connection=connexion, target_metadata=cible)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    hors_ligne()
else:
    en_ligne()
