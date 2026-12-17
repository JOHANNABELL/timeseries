import re

from sqlalchemy.orm import Session

from commun.erreurs import ErreurMetier
from modules.avis_documentation.model import FORMAT_SLUG, AvisDocumentation


def enregistrer(db: Session, slug: str, niveau: str, utile: bool) -> None:
    """Avis anonyme : aucun lien vers l'utilisateur, même connecté."""
    if not re.fullmatch(FORMAT_SLUG, slug):
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", {"slug": "invalid"})
    db.add(AvisDocumentation(slug=slug, niveau=niveau, utile=utile))
    db.flush()
