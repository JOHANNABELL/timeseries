"""Lancement d'une analyse, historique de l'utilisateur et avis sur le résultat."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from commun.erreurs import ErreurMetier
from modules.analyses.model import AUTRE_MODELE, Analyse
from modules.analyses.schemas import AvisEntree, LancementEntree, ResultatAnalyse
from modules.matrice import moteur
from modules.matrice.chargeur import Matrice

INTROUVABLE = ErreurMetier("NOT_FOUND", 404, "Analysis not found.")
NATURE_DONNEES, NATURE_TACHE = "donnees", "tache"


def _controler_profil(matrice: Matrice, profil: dict[str, str], nature: str, champ: str) -> dict[str, str]:
    """Clés = groupes de la bonne nature ; valeurs = variantes de ce groupe. Une clé absente = inconnue."""
    champs = {}
    for groupe, variante in profil.items():
        connu = matrice.groupes.get(groupe)
        if connu is None or connu.nature != nature:
            champs[f"{champ}.{groupe}"] = "unknown_characteristic"
        elif variante not in matrice.variantes_du_groupe(groupe):
            champs[f"{champ}.{groupe}"] = "unknown_variant"
    return champs


def _controler_modeles(matrice: Matrice, modeles: dict[str, bool]) -> dict[str, str]:
    if set(modeles) != set(matrice.modeles):
        return {"models": "models_must_list_all"}
    if not any(modeles.values()):
        return {"models": "no_model_selected"}
    return {}


def _obtenir_a_soi(db: Session, id_analyse: uuid.UUID, id_utilisateur: uuid.UUID) -> Analyse:
    """L'analyse d'un autre utilisateur répond 404, comme une analyse inexistante (on ne révèle rien)."""
    analyse = db.get(Analyse, id_analyse)
    if analyse is None or analyse.id_utilisateur != id_utilisateur:
        raise INTROUVABLE
    return analyse


def lancer(
    db: Session,
    matrice: Matrice,
    notation: moteur.Notation,
    id_version: uuid.UUID,
    numero: int,
    empreinte: str,
    id_utilisateur: uuid.UUID,
    langue: str,
    entree: LancementEntree,
) -> Analyse:
    champs = {
        **_controler_profil(matrice, entree.data_characteristics, NATURE_DONNEES, "data_characteristics"),
        **_controler_profil(matrice, entree.task_characteristics, NATURE_TACHE, "task_characteristics"),
        **_controler_modeles(matrice, entree.models),
    }
    if champs:
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", champs)
    if entree.source_analysis_id is not None:
        _obtenir_a_soi(db, entree.source_analysis_id, id_utilisateur)

    profil = {**entree.data_characteristics, **entree.task_characteristics}
    choisis = [m for m, retenu in entree.models.items() if retenu]
    try:
        brut = moteur.recommander(matrice, notation, profil, choisis)
    except moteur.NotationPasPrete:
        raise ErreurMetier("ENGINE_NOT_READY", 503, "The recommendation engine is not available yet.") from None
    brut["version_matrice"] = {"numero": numero, "empreinte": empreinte}
    resultat = ResultatAnalyse.model_validate(brut)  # refuse tout JSON hors contrat

    analyse = Analyse(
        id_utilisateur=id_utilisateur,
        id_version=id_version,
        id_analyse_source=entree.source_analysis_id,
        donnees_json=entree.data_characteristics,
        tache_json=entree.task_characteristics,
        modeles_choisis_json=entree.models,
        resultat_json=resultat.model_dump(mode="json"),
        langue=langue,
    )
    db.add(analyse)
    db.flush()
    db.refresh(analyse)
    return analyse


def lister(db: Session, id_utilisateur: uuid.UUID, page: int, taille: int) -> tuple[list[Analyse], int]:
    filtre = Analyse.id_utilisateur == id_utilisateur
    total = db.scalar(select(func.count()).select_from(Analyse).where(filtre)) or 0
    analyses = db.scalars(
        select(Analyse).where(filtre).order_by(Analyse.date_analyse.desc()).offset((page - 1) * taille).limit(taille)
    ).all()
    return list(analyses), total


def lire(db: Session, id_analyse: uuid.UUID, id_utilisateur: uuid.UUID) -> Analyse:
    return _obtenir_a_soi(db, id_analyse, id_utilisateur)


def enregistrer_avis(
    db: Session, matrice: Matrice, id_analyse: uuid.UUID, id_utilisateur: uuid.UUID, avis: AvisEntree
) -> Analyse:
    analyse = _obtenir_a_soi(db, id_analyse, id_utilisateur)
    champs = {}
    if avis.chosen_model is not None and avis.chosen_model not in (*matrice.modeles, AUTRE_MODELE):
        champs["chosen_model"] = "unknown_model"
    autre = (avis.chosen_model_other or "").strip() or None
    if avis.chosen_model == AUTRE_MODELE and autre is None:
        champs["chosen_model_other"] = "required"
    if avis.chosen_model != AUTRE_MODELE and autre is not None:
        champs["chosen_model_other"] = "only_with_other"
    if champs:
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", champs)
    analyse.utile = avis.useful
    analyse.modele_retenu = avis.chosen_model
    analyse.modele_retenu_autre = autre
    analyse.date_avis = datetime.now(UTC)
    db.flush()
    return analyse
