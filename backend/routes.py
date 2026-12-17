"""Toutes les routes de l'API, sous le préfixe /api/v1."""

from fastapi import APIRouter

from commun.erreurs import REPONSES_ERREUR
from modules.analyses.routes import routeur as analyses
from modules.auth.routes import routeur as auth
from modules.avis_documentation.routes import routeur as avis_documentation
from modules.journal.routes import routeur as journal
from modules.matrice.routes import routeur as matrice
from modules.utilisateurs.routes import routeur as utilisateurs

PREFIXE_API = "/api/v1"

routeur_api = APIRouter(prefix=PREFIXE_API, responses=REPONSES_ERREUR)
for routeur in (auth, utilisateurs, matrice, analyses, avis_documentation, journal):
    routeur_api.include_router(routeur)
