import uuid

from fastapi import APIRouter, Response, status

from commun.dependances import Administrateur, SessionDb, UtilisateurCourant
from commun.pagination import TAILLE_PAGE_DEFAUT, Page, TaillePage
from modules.utilisateurs import controller
from modules.utilisateurs.model import Utilisateur
from modules.utilisateurs.schemas import PageUtilisateurs, RoleEntree, SuppressionEntree, UtilisateurSortie

routeur = APIRouter(tags=["users"])


def en_sortie(u: Utilisateur) -> UtilisateurSortie:
    return UtilisateurSortie(
        user_id=u.id_utilisateur, email=u.email, role=u.role, language=u.langue, created_at=u.date_creation
    )


@routeur.get("/users/me", response_model=UtilisateurSortie)
def moi(utilisateur: UtilisateurCourant) -> UtilisateurSortie:
    return en_sortie(utilisateur)


@routeur.delete("/users/me", status_code=status.HTTP_204_NO_CONTENT)
def supprimer_moi(entree: SuppressionEntree, db: SessionDb, utilisateur: UtilisateurCourant) -> Response:
    controller.supprimer_compte(db, utilisateur, entree.password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@routeur.get("/admin/users", response_model=PageUtilisateurs, tags=["admin"])
def lister(
    db: SessionDb, _: Administrateur, page: Page = 1, page_size: TaillePage = TAILLE_PAGE_DEFAUT
) -> PageUtilisateurs:
    utilisateurs, total = controller.lister(db, page, page_size)
    return PageUtilisateurs(items=[en_sortie(u) for u in utilisateurs], page=page, page_size=page_size, total=total)


@routeur.patch("/admin/users/{user_id}/role", response_model=UtilisateurSortie, tags=["admin"])
def changer_role(user_id: uuid.UUID, entree: RoleEntree, db: SessionDb, admin: Administrateur) -> UtilisateurSortie:
    return en_sortie(controller.changer_role(db, admin, user_id, entree.role))
