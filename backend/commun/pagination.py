"""Paramètres de pagination partagés (?page=1&page_size=20)."""

from typing import Annotated

from fastapi import Query

TAILLE_PAGE_DEFAUT = 20
TAILLE_PAGE_MAX = 100

Page = Annotated[int, Query(ge=1)]
TaillePage = Annotated[int, Query(ge=1, le=TAILLE_PAGE_MAX)]
