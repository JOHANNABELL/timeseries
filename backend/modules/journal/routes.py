from fastapi import APIRouter

from commun.dependances import Administrateur, SessionDb
from commun.pagination import TAILLE_PAGE_DEFAUT, Page, TaillePage
from modules.journal import controller
from modules.journal.schemas import EntreeSortie, PageJournal

routeur = APIRouter(prefix="/admin/journal", tags=["admin"])


@routeur.get("", response_model=PageJournal)
def lister(db: SessionDb, _: Administrateur, page: Page = 1, page_size: TaillePage = TAILLE_PAGE_DEFAUT) -> PageJournal:
    entrees, total = controller.lister(db, page, page_size)
    return PageJournal(
        items=[
            EntreeSortie(
                entry_id=e.id_journal,
                user_id=e.id_utilisateur,
                action=e.action,
                object=e.objet,
                details=e.details_json,
                created_at=e.date_action,
            )
            for e in entrees
        ],
        page=page,
        page_size=page_size,
        total=total,
    )
