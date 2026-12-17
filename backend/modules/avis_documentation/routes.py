from fastapi import APIRouter, Response, status

from commun.dependances import SessionDb
from modules.avis_documentation import controller
from modules.avis_documentation.schemas import AvisDocEntree

routeur = APIRouter(prefix="/docs", tags=["docs"])


@routeur.post("/feedback", status_code=status.HTTP_204_NO_CONTENT)
def donner_avis(entree: AvisDocEntree, db: SessionDb) -> Response:
    controller.enregistrer(db, entree.page, entree.level, entree.helpful, entree.comment)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
