"""Toutes les erreurs sortent au format du contrat d'API : {"error": {"code", "message", "fields"}}."""

import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

journal_technique = logging.getLogger("ts")

# Types d'erreur Pydantic traduits en raisons connues du front-end (errors.<raison> dans ses textes).
RAISONS_PYDANTIC = {
    "missing": "required",
    "value_error": "invalid",
    "string_too_short": "too_short",
    "string_too_long": "too_long",
    "literal_error": "invalid",
    "enum": "invalid",
    "bool_parsing": "invalid",
    "uuid_parsing": "invalid",
    "int_parsing": "invalid",
}


class ErreurMetier(Exception):
    """Une règle du métier refuse la demande. Levée par les contrôleurs, traduite en réponse HTTP ici."""

    def __init__(self, code: str, statut: int, message: str, champs: dict[str, str] | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.statut = statut
        self.message = message
        self.champs = champs or {}


def corps_erreur(code: str, message: str, champs: dict[str, str] | None = None) -> dict:
    return {"error": {"code": code, "message": message, "fields": champs or {}}}


def raison_du_champ(erreur: dict) -> str:
    """Raison d'une erreur de validation, en clé courte connue du front-end (required, invalid…)."""
    if erreur["type"] == "value_error" and "email" in str(erreur.get("msg", "")).lower():
        return "email_invalid"
    return RAISONS_PYDANTIC.get(erreur["type"], erreur["type"])


def enregistrer_gestionnaires(application: FastAPI) -> None:
    @application.exception_handler(ErreurMetier)
    def _metier(_: Request, erreur: ErreurMetier) -> JSONResponse:
        return JSONResponse(corps_erreur(erreur.code, erreur.message, erreur.champs), status_code=erreur.statut)

    @application.exception_handler(RequestValidationError)
    def _validation(_: Request, erreur: RequestValidationError) -> JSONResponse:
        champs = {}
        for detail in erreur.errors():
            nom = str(detail["loc"][-1]) if detail["loc"] else "body"
            champs.setdefault(nom, raison_du_champ(detail))
        return JSONResponse(
            corps_erreur("VALIDATION_ERROR", "Some fields are not valid.", champs),
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        )

    @application.exception_handler(Exception)
    def _imprevue(_: Request, erreur: Exception) -> JSONResponse:
        # Le détail reste dans le journal technique ; le client ne reçoit jamais de trace interne.
        journal_technique.exception("Erreur imprévue", exc_info=erreur)
        return JSONResponse(corps_erreur("INTERNAL_ERROR", "An unexpected error occurred."), status_code=500)


class DetailErreur(BaseModel):
    code: str
    message: str
    fields: dict[str, str]


class ErreurApi(BaseModel):
    """Forme de toutes les réponses d'erreur, publiée dans /openapi.json."""

    error: DetailErreur


# Déclarée sur chaque route : la description OpenAPI montre le vrai format d'erreur (et non celui de FastAPI).
REPONSES_ERREUR: dict[int | str, dict] = {"4XX": {"model": ErreurApi, "description": "Client error"}}
