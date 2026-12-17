"""Jetons JWT signés (HS256). Rien n'est stocké en base : chaque jeton porte la `version_jetons`
de l'utilisateur au moment de sa création ; s'il ne correspond plus, il est refusé."""

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from enum import StrEnum

import jwt

from config import reglages


class TypeJeton(StrEnum):
    ACCES = "acces"
    RENOUVELLEMENT = "renouvellement"
    CONFIRMATION = "confirmation"
    REINITIALISATION = "reinitialisation"


@dataclass(frozen=True)
class ContenuJeton:
    id_utilisateur: uuid.UUID
    version_jetons: int


class JetonInvalide(Exception):
    """Jeton absent, mal formé, expiré, mal signé ou d'un autre type."""


def creer(id_utilisateur: uuid.UUID, version_jetons: int, type_jeton: TypeJeton, duree: timedelta) -> str:
    maintenant = datetime.now(UTC)
    contenu = {
        "sub": str(id_utilisateur),
        "typ": type_jeton.value,
        "ver": version_jetons,
        "iat": maintenant,
        "exp": maintenant + duree,
        "jti": uuid.uuid4().hex,  # deux jetons créés à la même seconde restent différents
    }
    r = reglages()
    return jwt.encode(contenu, r.jwt_secret, algorithm=r.jwt_algorithme)


def lire(jeton: str, type_attendu: TypeJeton) -> ContenuJeton:
    r = reglages()
    try:
        contenu = jwt.decode(
            jeton,
            r.jwt_secret,
            algorithms=[r.jwt_algorithme],
            options={"require": ["sub", "typ", "ver", "exp"]},
        )
        if contenu["typ"] != type_attendu.value:
            raise JetonInvalide("type de jeton inattendu")
        return ContenuJeton(uuid.UUID(contenu["sub"]), int(contenu["ver"]))
    except (jwt.InvalidTokenError, ValueError, TypeError) as erreur:
        raise JetonInvalide(str(erreur)) from erreur


def duree(type_jeton: TypeJeton) -> timedelta:
    r = reglages()
    return {
        TypeJeton.ACCES: timedelta(minutes=r.duree_acces_minutes),
        TypeJeton.RENOUVELLEMENT: timedelta(days=r.duree_renouvellement_jours),
        TypeJeton.CONFIRMATION: timedelta(hours=r.duree_confirmation_heures),
        TypeJeton.REINITIALISATION: timedelta(minutes=r.duree_reinitialisation_minutes),
    }[type_jeton]
