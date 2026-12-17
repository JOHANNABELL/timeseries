"""Règles sur les comptes : lecture, suppression par l'utilisateur, changement de rôle par un admin."""

import uuid

from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session

from commun.erreurs import ErreurMetier
from modules.auth import motdepasse
from modules.journal.controller import tracer
from modules.journal.model import EntreeJournal
from modules.utilisateurs.model import Utilisateur

INTROUVABLE = ErreurMetier("NOT_FOUND", 404, "User not found.")


def obtenir(db: Session, id_utilisateur: uuid.UUID) -> Utilisateur:
    utilisateur = db.get(Utilisateur, id_utilisateur)
    if utilisateur is None:
        raise INTROUVABLE
    return utilisateur


def trouver_par_email(db: Session, email: str) -> Utilisateur | None:
    return db.scalar(select(Utilisateur).where(func.lower(Utilisateur.email) == email.strip().lower()))


def supprimer_compte(db: Session, utilisateur: Utilisateur, mot_de_passe: str) -> None:
    """Supprime le compte. Ses analyses restent, sans propriétaire (SET NULL)."""
    if not motdepasse.verifier(utilisateur.mot_de_passe_hache, mot_de_passe):
        raise ErreurMetier("INVALID_CREDENTIALS", 401, "The password is not correct.")
    # Le journal garde son auteur (RESTRICT) : un compte qui a des entrées ne peut pas disparaître.
    if db.scalar(select(exists().where(EntreeJournal.id_utilisateur == utilisateur.id_utilisateur))):
        raise ErreurMetier("ACCOUNT_IN_JOURNAL", 409, "This account is the author of journal entries.")
    db.delete(utilisateur)
    db.flush()


def lister(db: Session, page: int, taille: int) -> tuple[list[Utilisateur], int]:
    total = db.scalar(select(func.count()).select_from(Utilisateur)) or 0
    utilisateurs = db.scalars(
        select(Utilisateur).order_by(Utilisateur.date_creation.desc()).offset((page - 1) * taille).limit(taille)
    ).all()
    return list(utilisateurs), total


def changer_role(db: Session, admin: Utilisateur, id_cible: uuid.UUID, role: str) -> Utilisateur:
    if id_cible == admin.id_utilisateur and role != "admin":
        raise ErreurMetier("SELF_ROLE_CHANGE", 409, "An administrator cannot remove their own role.")
    cible = obtenir(db, id_cible)
    if cible.role == role:
        return cible
    avant = cible.role
    cible.role = role
    # Les jetons déjà émis portaient l'ancien rôle implicite : on les rend invalides.
    cible.version_jetons += 1
    tracer(
        db,
        admin.id_utilisateur,
        "utilisateur.changement_role",
        f"utilisateur:{cible.id_utilisateur}",
        {"avant": {"role": avant}, "apres": {"role": role}},
    )
    db.flush()
    return cible
