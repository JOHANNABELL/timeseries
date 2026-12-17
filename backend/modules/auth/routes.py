from typing import Annotated

from fastapi import APIRouter, Cookie, Response, status

from commun.dependances import ExpediteurCourant, SessionDb, UtilisateurCourant
from config import reglages
from modules.auth import controller
from modules.auth.controller import SessionOuverte
from modules.auth.schemas import (
    ConfirmationSortie,
    ConnexionEntree,
    ConnexionSortie,
    EmailEntree,
    InscriptionEntree,
    InscriptionSortie,
    JetonEntree,
    JetonSortie,
    ReinitialisationEntree,
)
from modules.utilisateurs.routes import en_sortie

routeur = APIRouter(prefix="/auth", tags=["auth"])

COOKIE_RENOUVELLEMENT = "ts_refresh"
CHEMIN_COOKIE = "/api/v1/auth"


def _poser_cookie(reponse: Response, jeton: str) -> None:
    r = reglages()
    reponse.set_cookie(
        COOKIE_RENOUVELLEMENT,
        jeton,
        max_age=r.duree_renouvellement_jours * 24 * 3600,
        path=CHEMIN_COOKIE,
        secure=r.cookie_securise,
        httponly=True,
        samesite="strict",
    )


def _jeton_sortie(session: SessionOuverte) -> dict:
    return {
        "access_token": session.jeton_acces,
        "token_type": "bearer",
        "expires_in": reglages().duree_acces_minutes * 60,
    }


@routeur.post("/signup", response_model=InscriptionSortie, status_code=status.HTTP_201_CREATED)
def inscrire(entree: InscriptionEntree, db: SessionDb, expediteur: ExpediteurCourant) -> InscriptionSortie:
    u = controller.inscrire(
        db, expediteur, entree.email, entree.password, entree.password_confirmation, entree.consent, entree.language
    )
    return InscriptionSortie(user_id=u.id_utilisateur, email=u.email, email_confirmed=u.compte_confirme)


@routeur.post("/confirm-email", response_model=ConfirmationSortie)
def confirmer_email(entree: JetonEntree, db: SessionDb) -> ConfirmationSortie:
    controller.confirmer_email(db, entree.token)
    return ConfirmationSortie(email_confirmed=True)


@routeur.post("/resend-confirmation", status_code=status.HTTP_202_ACCEPTED)
def renvoyer_confirmation(entree: EmailEntree, db: SessionDb, expediteur: ExpediteurCourant) -> Response:
    controller.renvoyer_confirmation(db, expediteur, entree.email)
    return Response(status_code=status.HTTP_202_ACCEPTED)


@routeur.post("/signin", response_model=ConnexionSortie)
def connecter(entree: ConnexionEntree, db: SessionDb, reponse: Response) -> ConnexionSortie:
    session = controller.connecter(db, entree.email, entree.password)
    _poser_cookie(reponse, session.jeton_renouvellement)
    return ConnexionSortie(**_jeton_sortie(session), user=en_sortie(session.utilisateur))


@routeur.post("/refresh", response_model=JetonSortie)
def renouveler(db: SessionDb, reponse: Response, ts_refresh: Annotated[str | None, Cookie()] = None) -> JetonSortie:
    session = controller.renouveler(db, ts_refresh)
    _poser_cookie(reponse, session.jeton_renouvellement)
    return JetonSortie(**_jeton_sortie(session))


@routeur.post("/signout", status_code=status.HTTP_204_NO_CONTENT)
def deconnecter(db: SessionDb, utilisateur: UtilisateurCourant) -> Response:
    controller.deconnecter_partout(db, utilisateur)
    reponse = Response(status_code=status.HTTP_204_NO_CONTENT)
    reponse.delete_cookie(
        COOKIE_RENOUVELLEMENT, path=CHEMIN_COOKIE, secure=reglages().cookie_securise, httponly=True, samesite="strict"
    )
    return reponse


@routeur.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def oublier(entree: EmailEntree, db: SessionDb, expediteur: ExpediteurCourant) -> Response:
    controller.oublier_mot_de_passe(db, expediteur, entree.email)
    return Response(status_code=status.HTTP_202_ACCEPTED)


@routeur.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reinitialiser(entree: ReinitialisationEntree, db: SessionDb) -> Response:
    controller.reinitialiser(db, entree.token, entree.password, entree.password_confirmation)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
