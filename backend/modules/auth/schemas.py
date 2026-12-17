"""Corps des requêtes et réponses d'authentification. Les règles fines (longueur du mot de passe,
consentement…) sont vérifiées par le contrôleur, qui renvoie les raisons attendues par le front-end."""

import uuid
from typing import Literal

from pydantic import BaseModel, Field

from modules.utilisateurs.schemas import UtilisateurSortie

LONGUEUR_MAX = 1024  # borne le travail d'Argon2 sur une entrée démesurée


class InscriptionEntree(BaseModel):
    email: str = Field(max_length=LONGUEUR_MAX)
    password: str = Field(max_length=LONGUEUR_MAX)
    password_confirmation: str = Field(max_length=LONGUEUR_MAX)
    consent: bool = False
    language: Literal["fr", "en"] = "en"


class InscriptionSortie(BaseModel):
    user_id: uuid.UUID
    email: str
    email_confirmed: bool


class JetonEntree(BaseModel):
    token: str = Field(max_length=4096)


class ConfirmationSortie(BaseModel):
    email_confirmed: bool


class EmailEntree(BaseModel):
    email: str = Field(max_length=LONGUEUR_MAX)


class ConnexionEntree(BaseModel):
    email: str = Field(max_length=LONGUEUR_MAX)
    password: str = Field(max_length=LONGUEUR_MAX)


class JetonSortie(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int


class ConnexionSortie(JetonSortie):
    user: UtilisateurSortie


class ReinitialisationEntree(BaseModel):
    token: str = Field(max_length=4096)
    password: str = Field(max_length=LONGUEUR_MAX)
    password_confirmation: str = Field(max_length=LONGUEUR_MAX)
