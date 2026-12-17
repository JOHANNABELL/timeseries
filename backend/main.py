"""Point d'entrée : `uvicorn main:app`.

Au démarrage, la matrice est chargée une seule fois, contrôlée, puis son empreinte SHA-256 est
comparée à celle de la version en production. Aucun problème de matrice n'empêche le démarrage :
le serveur démarre sans elle, écrit la raison dans le journal technique, et les routes qui ont
besoin de la matrice répondent 503 MATRIX_NOT_LOADED.
"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from commun.dependances import MatriceEnService
from commun.emails import Expediteur, creer_expediteur
from commun.erreurs import enregistrer_gestionnaires
from config import reglages
from database import nouvelle_session
from modules.matrice import chargeur, verifications
from modules.matrice.controller import EmpreinteRefusee, controler_empreinte
from modules.matrice.moteur import NOTATION_EN_ATTENTE, Notation
from routes import routeur_api

journal_technique = logging.getLogger("ts")


class DemarrageRefuse(RuntimeError):
    """Le fichier de la matrice n'est pas utilisable : le message liste toutes les raisons.
    Attrapée au démarrage : le serveur démarre quand même, sans matrice."""


def preparer_matrice(chemin: Path, notation: Notation) -> MatriceEnService:
    try:
        matrice = chargeur.charger(chemin)
    except chargeur.FichierMatriceIllisible as erreur:
        raise DemarrageRefuse(str(erreur)) from None
    erreurs = verifications.verifier(matrice)
    if erreurs:
        raise DemarrageRefuse("Matrice refusée :\n- " + "\n- ".join(erreurs))
    empreinte = chargeur.empreinte(chemin)
    with nouvelle_session() as db:
        try:
            version = controler_empreinte(db, empreinte)
        except EmpreinteRefusee as erreur:
            raise DemarrageRefuse(str(erreur)) from None
        return MatriceEnService(matrice, empreinte, version.id_version, version.numero, notation)


def create_app(notation: Notation = NOTATION_EN_ATTENTE, expediteur: Expediteur | None = None) -> FastAPI:
    r = reglages()

    @asynccontextmanager
    async def cycle_de_vie(application: FastAPI) -> AsyncIterator[None]:
        application.state.expediteur = expediteur or creer_expediteur(r)
        try:
            application.state.matrice = preparer_matrice(r.chemin_matrice, notation)
        except Exception as erreur:  # aucun problème de matrice n'empêche le démarrage
            application.state.matrice = None
            journal_technique.warning("Matrice non chargée, le serveur démarre sans elle : %s", erreur)
        else:
            journal_technique.info("Matrice v%s chargée (%s).", application.state.matrice.numero, r.chemin_matrice.name)
        yield

    application = FastAPI(
        title="TS – Time Series API",
        version="1.0.0",
        lifespan=cycle_de_vie,
        docs_url=None if r.mode == "production" else "/docs",
        redoc_url=None,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=r.origines_cors,
        allow_credentials=True,  # le cookie de renouvellement doit passer
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "Accept-Language"],
    )
    enregistrer_gestionnaires(application)
    application.include_router(routeur_api)
    return application


def __getattr__(nom: str) -> FastAPI:
    # `app` n'est construite qu'à la demande (par uvicorn) : importer main dans un test ne lit pas .env.
    if nom == "app":
        return create_app()
    raise AttributeError(nom)
