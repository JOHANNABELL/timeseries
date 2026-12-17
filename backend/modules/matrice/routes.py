from fastapi import APIRouter

from commun.dependances import Administrateur, MatriceCourante, SessionDb
from modules.matrice import controller
from modules.matrice.schemas import CatalogueSortie, VersionCourte, VersionSortie

routeur = APIRouter(tags=["matrix"])


@routeur.get("/catalog", response_model=CatalogueSortie)
def catalogue(en_service: MatriceCourante) -> CatalogueSortie:
    return controller.catalogue(en_service.matrice, VersionCourte(id=en_service.id_version, number=en_service.numero))


@routeur.get("/admin/matrix/versions", response_model=list[VersionSortie], tags=["admin"])
def versions(db: SessionDb, _: Administrateur) -> list[VersionSortie]:
    return [
        VersionSortie(
            id=v.id_version,
            number=v.numero,
            previous_id=v.id_version_precedente,
            computed_at=v.date_calcul,
            in_production=v.en_production,
            comment=v.commentaire,
            file=v.fichier_matrice,
            fingerprint=v.empreinte_matrice,
            parameters=v.parametres_json,
            evaluation=v.evaluation_json,
        )
        for v in controller.lister_versions(db)
    ]
