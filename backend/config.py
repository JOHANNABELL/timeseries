"""Réglages de l'application, lus une seule fois dans .env et les variables d'environnement.

Une valeur manquante ou mal typée arrête le démarrage : mieux vaut un serveur qui refuse
de démarrer qu'un serveur qui tourne avec un réglage faux.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

DOSSIER_BACKEND = Path(__file__).resolve().parent


class Reglages(BaseSettings):
    model_config = SettingsConfigDict(env_file=DOSSIER_BACKEND / ".env", env_file_encoding="utf-8", extra="ignore")

    mode: Literal["developpement", "test", "production"] = "developpement"

    # Base de données (pilote psycopg 3), par exemple postgresql+psycopg://ts:motdepasse@localhost:5432/ts
    database_url: str

    # Jetons JWT
    jwt_secret: str = Field(min_length=32)
    jwt_algorithme: Literal["HS256"] = "HS256"
    duree_acces_minutes: int = Field(default=15, gt=0)
    duree_renouvellement_jours: int = Field(default=7, gt=0)
    duree_confirmation_heures: int = Field(default=24, gt=0)
    duree_reinitialisation_minutes: int = Field(default=60, gt=0)
    cookie_securise: bool = True

    # Front-end : origines autorisées (CORS) et adresse utilisée dans les liens des emails
    url_frontend: str = "http://localhost:5173"
    origines_cors: list[str] = ["http://localhost:5173"]

    # Matrice de production livrée avec le code (chemin relatif au dossier backend/)
    fichier_matrice: str = "donnees/matrice_production.xlsx"

    # Emails : « console » écrit le message dans le journal technique, « smtp » l'envoie
    expediteur: Literal["console", "smtp"] = "console"
    smtp_hote: str = ""
    smtp_port: int = 587
    smtp_utilisateur: str = ""
    smtp_mot_de_passe: str = ""
    email_expediteur: str = "no-reply@ts.local"

    @property
    def chemin_matrice(self) -> Path:
        chemin = Path(self.fichier_matrice)
        return chemin if chemin.is_absolute() else DOSSIER_BACKEND / chemin


@lru_cache
def reglages() -> Reglages:
    """Les réglages, lus une seule fois puis gardés en mémoire."""
    return Reglages()  # type: ignore[call-arg]  (les valeurs viennent de l'environnement)
