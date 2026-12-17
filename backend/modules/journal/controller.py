"""Écriture et lecture du journal des actions d'administration."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from modules.journal.model import EntreeJournal


def tracer(db: Session, auteur: uuid.UUID, action: str, objet: str, details: dict | None = None) -> EntreeJournal:
    """Ajoute une entrée dans la transaction de l'appelant : l'action et sa trace sont validées ensemble."""
    entree = EntreeJournal(id_utilisateur=auteur, action=action, objet=objet, details_json=details)
    db.add(entree)
    db.flush()
    return entree


def lister(db: Session, page: int, taille: int) -> tuple[list[EntreeJournal], int]:
    total = db.scalar(select(func.count()).select_from(EntreeJournal)) or 0
    entrees = db.scalars(
        select(EntreeJournal).order_by(EntreeJournal.date_action.desc()).offset((page - 1) * taille).limit(taille)
    ).all()
    return list(entrees), total
