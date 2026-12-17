"""Connexion à PostgreSQL : moteur, sessions et classe de base des modèles."""

from collections.abc import Iterator

from sqlalchemy import MetaData, create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from config import reglages

# Noms stables pour les contraintes : Alembic peut ainsi les retrouver et les modifier.
CONVENTION_NOMS = {
    "ix": "ix_%(table_name)s_%(column_0_N_name)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Classe dont héritent tous les modèles."""

    metadata = MetaData(naming_convention=CONVENTION_NOMS)


_moteur: Engine | None = None
_fabrique: sessionmaker[Session] | None = None


def moteur() -> Engine:
    """Le moteur SQLAlchemy, créé au premier appel."""
    global _moteur, _fabrique
    if _moteur is None:
        _moteur = create_engine(reglages().database_url, pool_pre_ping=True)
        _fabrique = sessionmaker(bind=_moteur, expire_on_commit=False)
    return _moteur


def nouvelle_session() -> Session:
    moteur()
    assert _fabrique is not None
    return _fabrique()


def ouvrir_session() -> Iterator[Session]:
    """Une session par requête : validée si tout s'est bien passé, annulée sinon, toujours fermée."""
    session = nouvelle_session()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
