"""Dépendances FastAPI partagées : session, utilisateur connecté, rôle admin, matrice, expéditeur."""

import uuid
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from commun.emails import Expediteur
from commun.erreurs import ErreurMetier
from database import ouvrir_session
from modules.auth import jetons
from modules.matrice.chargeur import Matrice
from modules.matrice.moteur import Notation
from modules.utilisateurs.model import Utilisateur


@dataclass(frozen=True)
class MatriceEnService:
    """La matrice chargée au démarrage et la version de la base qui lui correspond."""

    matrice: Matrice
    empreinte: str
    id_version: uuid.UUID
    numero: int
    notation: Notation


def session() -> Iterator[Session]:
    yield from ouvrir_session()


SessionDb = Annotated[Session, Depends(session)]
_porteur = HTTPBearer(auto_error=False)

NON_CONNECTE = ErreurMetier("UNAUTHENTICATED", 401, "Authentication is required.")


def utilisateur_courant(
    db: SessionDb, identifiants: Annotated[HTTPAuthorizationCredentials | None, Depends(_porteur)]
) -> Utilisateur:
    if identifiants is None:
        raise NON_CONNECTE
    try:
        contenu = jetons.lire(identifiants.credentials, jetons.TypeJeton.ACCES)
    except jetons.JetonInvalide:
        raise NON_CONNECTE from None
    utilisateur = db.get(Utilisateur, contenu.id_utilisateur)
    if utilisateur is None or utilisateur.version_jetons != contenu.version_jetons:
        raise NON_CONNECTE
    return utilisateur


UtilisateurCourant = Annotated[Utilisateur, Depends(utilisateur_courant)]


def exiger_admin(utilisateur: UtilisateurCourant) -> Utilisateur:
    if utilisateur.role != "admin":
        raise ErreurMetier("FORBIDDEN", 403, "Administrator role is required.")
    return utilisateur


Administrateur = Annotated[Utilisateur, Depends(exiger_admin)]


def matrice(request: Request) -> MatriceEnService:
    en_service = request.app.state.matrice
    if en_service is None:
        raise ErreurMetier("MATRIX_NOT_LOADED", 503, "The matrix is not loaded.")
    return en_service


def expediteur(request: Request) -> Expediteur:
    return request.app.state.expediteur


MatriceCourante = Annotated[MatriceEnService, Depends(matrice)]
ExpediteurCourant = Annotated[Expediteur, Depends(expediteur)]
