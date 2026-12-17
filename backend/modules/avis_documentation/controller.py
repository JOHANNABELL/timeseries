from sqlalchemy.orm import Session

from commun.erreurs import ErreurMetier
from modules.avis_documentation.model import AvisDocumentation


def enregistrer(db: Session, page: str, niveau: str, utile: bool, commentaire: str | None = None) -> None:
    """Avis anonyme : aucun lien vers l'utilisateur, même connecté."""
    route = page.strip()
    if not route:
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", {"page": "required"})
    texte = (commentaire or "").strip() or None  # un commentaire vide ou fait d'espaces n'est pas gardé
    db.add(AvisDocumentation(page=route, niveau=niveau, utile=utile, commentaire=texte))
    db.flush()
