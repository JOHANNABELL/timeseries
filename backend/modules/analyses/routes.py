import uuid

from fastapi import APIRouter, status

from commun.dependances import MatriceCourante, SessionDb, UtilisateurCourant
from commun.pagination import TAILLE_PAGE_DEFAUT, Page, TaillePage
from modules.analyses import controller
from modules.analyses.model import Analyse
from modules.analyses.schemas import (
    AnalyseSortie,
    AvisEnregistreSortie,
    AvisEntree,
    AvisSortie,
    LancementEntree,
    PageSortie,
    ResultatAnalyse,
    ResumeSortie,
)
from modules.matrice.schemas import VersionCourte

routeur = APIRouter(prefix="/analyses", tags=["analyses"])


def _avis(a: Analyse) -> AvisSortie | None:
    if a.date_avis is None:
        return None
    return AvisSortie(useful=a.utile, chosen_model=a.modele_retenu, chosen_model_other=a.modele_retenu_autre)


def _version(a: Analyse) -> VersionCourte:
    return VersionCourte(id=a.id_version, number=a.resultat_json["version_matrice"]["numero"])


def _premiere_place(a: Analyse) -> list[str]:
    """Modèles de la première place du classement libre, par exemple [« LightGBM », « XGBoost »]."""
    classement = a.resultat_json["classement"]
    return list(classement[0]["modeles"]) if classement else []


def _complete(a: Analyse) -> AnalyseSortie:
    return AnalyseSortie(
        analysis_id=a.id_analyse,
        created_at=a.date_analyse,
        matrix_version=_version(a),
        language=a.langue,
        data_characteristics=a.donnees_json,
        task_characteristics=a.tache_json,
        models=a.modeles_choisis_json,
        result=ResultatAnalyse.model_validate(a.resultat_json),
        feedback=_avis(a),
        source_analysis_id=a.id_analyse_source,
    )


@routeur.post("", response_model=AnalyseSortie, status_code=status.HTTP_201_CREATED)
def lancer(
    entree: LancementEntree, db: SessionDb, utilisateur: UtilisateurCourant, en_service: MatriceCourante
) -> AnalyseSortie:
    analyse = controller.lancer(
        db,
        en_service.matrice,
        en_service.notation,
        en_service.id_version,
        en_service.numero,
        en_service.empreinte,
        utilisateur.id_utilisateur,
        utilisateur.langue,
        entree,
    )
    return _complete(analyse)


@routeur.get("", response_model=PageSortie)
def lister(
    db: SessionDb, utilisateur: UtilisateurCourant, page: Page = 1, page_size: TaillePage = TAILLE_PAGE_DEFAUT
) -> PageSortie:
    analyses, total = controller.lister(db, utilisateur.id_utilisateur, page, page_size)
    return PageSortie(
        items=[
            ResumeSortie(
                analysis_id=a.id_analyse,
                created_at=a.date_analyse,
                matrix_version=_version(a),
                first_place=_premiere_place(a),
                profile_summary=[*a.donnees_json.values(), *a.tache_json.values()],
                feedback=_avis(a),
                source_analysis_id=a.id_analyse_source,
            )
            for a in analyses
        ],
        page=page,
        page_size=page_size,
        total=total,
    )


@routeur.get("/{analysis_id}", response_model=AnalyseSortie)
def lire(analysis_id: uuid.UUID, db: SessionDb, utilisateur: UtilisateurCourant) -> AnalyseSortie:
    return _complete(controller.lire(db, analysis_id, utilisateur.id_utilisateur))


@routeur.patch("/{analysis_id}/feedback", response_model=AvisEnregistreSortie)
def donner_avis(
    analysis_id: uuid.UUID,
    entree: AvisEntree,
    db: SessionDb,
    utilisateur: UtilisateurCourant,
    en_service: MatriceCourante,
) -> AvisEnregistreSortie:
    a = controller.enregistrer_avis(db, en_service.matrice, analysis_id, utilisateur.id_utilisateur, entree)
    assert a.date_avis is not None
    return AvisEnregistreSortie(
        analysis_id=a.id_analyse,
        useful=a.utile,
        chosen_model=a.modele_retenu,
        chosen_model_other=a.modele_retenu_autre,
        updated_at=a.date_avis,
    )
